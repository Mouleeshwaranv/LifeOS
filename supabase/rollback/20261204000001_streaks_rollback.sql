-- Phase 2.4.2 — safe rollback for the streak engine.
--
-- Restores ONLY current_streak, longest_streak and last_active_on from the
-- pre-migration snapshot. It never touches total_xp, level or coins, and it
-- never deletes user_stats rows created after the migration.
--
-- Run manually against the target database, for example:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 \
--     -f supabase/rollback/20261204000001_streaks_rollback.sql
--
-- The script is a single transaction. It refuses to run when the backup table
-- is missing. It removes the legacy-write normalizer so the restored function
-- behaves exactly as it did before the streak engine. It does not drop the
-- backup table or the remaining private helper functions; keep them for audit
-- and drop them in a separate reviewed migration after the rollback has been
-- verified.
--
-- MANDATORY MAINTENANCE WINDOW
-- Run this rollback only while task completions are quiesced. The xp_events
-- SHARE lock below waits for transactions that have already inserted a ledger
-- row, but a complete_task() transaction that resolved the streak-aware body
-- and has not yet inserted its ledger row can resume after this transaction
-- commits and still execute the streak-aware logic. To eliminate that window,
-- stop accepting task completions before running this script and wait for
-- active complete_task() calls to finish.
--
-- Preflight (run before this script; expect no rows):
--   select pid, usename, state, query
--   from pg_stat_activity
--   where state = 'active'
--     and query ilike '%complete_task%';
--
-- Do not terminate sessions automatically from this script. If a completion is
-- still active, wait for it or stop the application first.
--
-- Residual risk: a transaction that has not yet reached its ledger insert can
-- still run the streak-aware body after this rollback commits. Re-running the
-- rollback restores the three streak fields from the retained backup.

begin;

set local lock_timeout = '30s';
set local statement_timeout = '10min';

do $$
begin
  if to_regclass('private.user_stats_streak_backup_20261203') is null then
    raise exception
      'Rollback backup table private.user_stats_streak_backup_20261203 is missing; refusing to roll back';
  end if;
end $$;

-- Lock order matches the migration: profiles -> xp_events -> user_stats.
-- This blocks new ledger rows and stats writes while the streak fields are
-- restored, without locking tasks. user_stats is taken ACCESS EXCLUSIVE
-- because this script drops a trigger on it.
lock table public.profiles in share mode;
lock table public.xp_events in share mode;
lock table public.user_stats in access exclusive mode;

-- Remove the normalizer first: it belongs to the streak engine and would
-- otherwise rewrite the restored counters on any later legacy write.
drop trigger if exists user_stats_normalize_legacy_streak on public.user_stats;
drop function if exists private.normalize_legacy_streak_write();

-- Restore only the three streak columns. XP, level and coins are deliberately
-- excluded so rewards earned after the migration are never lost.
update public.user_stats s
set current_streak = b.current_streak,
    longest_streak = b.longest_streak,
    last_active_on = b.last_active_on
from private.user_stats_streak_backup_20261203 b
where s.user_id = b.user_id;

-- Restore the pre-streak complete_task() so future completions no longer write
-- user-local streak values. This changes future behavior only; it does not
-- modify existing XP, levels, coins or stats rows.
create or replace function public.complete_task(p_task_id uuid)
returns table (awarded integer, xp_total integer, xp_level integer, snapshot_xp integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_task public.tasks%rowtype;
  v_existing integer;
  v_award integer := 0;
  v_snapshot integer := 0;
  v_total integer;
  v_level integer;
  v_inserted boolean := false;
begin
  if v_user is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  -- Lock the row so concurrent completion requests are serialised.
  select t.* into v_task
  from public.tasks t
  where t.id = p_task_id and t.user_id = v_user
  for update;

  if not found then
    raise exception 'Task not found' using errcode = 'P0002';
  end if;

  select e.amount into v_existing
  from public.xp_events e
  where e.user_id = v_user
    and e.source_type = 'task'
    and e.source_id = p_task_id;

  -- Idempotent no-op when the task is already completed.
  if v_task.status = 'completed' then
    insert into public.user_stats (user_id) values (v_user)
    on conflict (user_id) do nothing;

    select s.total_xp, s.level into v_total, v_level
    from public.user_stats s
    where s.user_id = v_user;

    return query
      select 0, coalesce(v_total, 0), coalesce(v_level, 1), v_task.xp_awarded;
    return;
  end if;

  -- A prior ledger row or a positive snapshot means this task was rewarded in
  -- an earlier lifecycle. Preserve that original amount instead of the value
  -- implied by the (possibly edited) difficulty.
  if v_existing is not null or v_task.xp_awarded > 0 then
    v_award := 0;
    v_snapshot := coalesce(v_existing, v_task.xp_awarded);
  else
    v_award := public.task_xp(v_task.difficulty);

    if v_award is null then
      raise exception 'Unsupported task difficulty: %', v_task.difficulty
        using errcode = '22023';
    end if;

    -- Insert the ledger row before the task snapshot. If a row already exists
    -- (for example a concurrent or legacy award), adopt its amount so the task
    -- snapshot always matches the ledger.
    insert into public.xp_events (user_id, source_type, source_id, amount, metadata)
    values (
      v_user,
      'task',
      p_task_id,
      v_award,
      jsonb_build_object('title', v_task.title, 'difficulty', v_task.difficulty)
    )
    on conflict (user_id, source_type, source_id) do nothing;

    v_inserted := found;

    if v_inserted then
      v_snapshot := v_award;
    else
      select e.amount into v_snapshot
      from public.xp_events e
      where e.user_id = v_user
        and e.source_type = 'task'
        and e.source_id = p_task_id;

      if v_snapshot is null then
        raise exception 'XP ledger conflict without an existing reward'
          using errcode = 'P0001';
      end if;

      v_award := 0;
    end if;
  end if;

  update public.tasks t
  set status = 'completed',
      completed_at = now(),
      xp_awarded = v_snapshot
  where t.id = p_task_id and t.user_id = v_user;

  insert into public.user_stats (user_id) values (v_user)
  on conflict (user_id) do nothing;

  if v_inserted then
    update public.user_stats s
    set total_xp = s.total_xp + v_award,
        level = 1 + ((s.total_xp + v_award) / 500),
        last_active_on = current_date
    where s.user_id = v_user
    returning s.total_xp, s.level into v_total, v_level;
  else
    select s.total_xp, s.level into v_total, v_level
    from public.user_stats s
    where s.user_id = v_user;
  end if;

  return query
    select v_award, coalesce(v_total, 0), coalesce(v_level, 1), v_snapshot;
end;
$$;

comment on function public.complete_task(uuid) is
  'Atomically completes a task and awards its XP once. Never removes XP.';

-- Restate the pre-migration command surface explicitly.
revoke all on function public.complete_task(uuid)
  from public, anon, authenticated;
grant execute on function public.complete_task(uuid) to authenticated;

-- The streak-engine column comments no longer describe the restored behavior.
comment on column public.user_stats.current_streak is null;
comment on column public.user_stats.longest_streak is null;
comment on column public.user_stats.last_active_on is null;

commit;
