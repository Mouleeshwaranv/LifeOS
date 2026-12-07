-- Phase 2.4.2 — Streak engine.
-- Completing a task records at most one active day per user-local calendar day.
-- The database remains authoritative for XP, level, streak values and dates.
--
-- This migration is intentionally split into:
--   1. private helpers (not exposed through the Data API),
--   2. a locked, one-time reconciliation from the XP ledger,
--   3. a legacy-write normalizer for complete_task() bodies that were already
--      in flight before the replacement was committed,
--   4. the complete_task() replacement.
--
-- The whole file runs in one explicit transaction. Supabase CLI 3.x applies a
-- migration file as a pipelined extended-protocol batch without BEGIN, and
-- PostgreSQL only permits LOCK TABLE inside a real transaction block (SQLSTATE
-- 25P01). The explicit BEGIN/COMMIT below makes the batch a transaction block
-- and keeps the entire migration atomic. Do not add intermediate COMMITs.
begin;

-- Never reuse a backup. If a previous attempt left one behind, stop and let an
-- operator inspect it before deciding how to proceed. This check runs before
-- any schema or table change so an aborted attempt has no side effects.
do $$
begin
  if to_regclass('private.user_stats_streak_backup_20261203') is not null then
    raise exception
      'Backup table private.user_stats_streak_backup_20261203 already exists; refusing to reuse it';
  end if;
end $$;

create schema if not exists private;

-- The private schema is internal only. The API exposes public/graphql_public.
revoke all on schema private from public, anon, authenticated;

-- Timezone helper ------------------------------------------------------------

-- Resolve an instant to the user's local calendar date. Invalid, blank or
-- missing timezones fall back to UTC. The function is private and callable only
-- by the migration/command owner.
create or replace function private.user_local_date(
  p_user uuid,
  p_at timestamptz default now()
)
returns date
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_tz text;
begin
  if p_user is null then
    return (coalesce(p_at, now()) at time zone 'UTC')::date;
  end if;

  select btrim(coalesce(p.timezone, '')) into v_tz
  from public.profiles p
  where p.id = p_user;

  v_tz := coalesce(v_tz, '');

  if v_tz = '' then
    return (coalesce(p_at, now()) at time zone 'UTC')::date;
  end if;

  begin
    return (coalesce(p_at, now()) at time zone v_tz)::date;
  exception
    when invalid_parameter_value then
      return (coalesce(p_at, now()) at time zone 'UTC')::date;
  end;
end;
$$;

comment on function private.user_local_date(uuid, timestamptz) is
  'Resolves an instant to a user-local calendar date; invalid timezones fall back to UTC.';

revoke all on function private.user_local_date(uuid, timestamptz)
  from public, anon, authenticated;

-- Per-user streak state ------------------------------------------------------

-- Recomputes one user's streak fields from the XP ledger. Used by the legacy
-- write normalizer below so that a complete_task() call that resolved the old
-- function body before this migration can never leave a server-date activity
-- day or a stale streak counter behind.
create or replace function private.user_streak_state(p_user uuid)
returns table (
  current_streak integer,
  longest_streak integer,
  last_active_on date
)
language sql
stable
security definer
set search_path = ''
as $$
  with activity as (
    select private.user_local_date(e.user_id, e.created_at) as active_on
    from public.xp_events e
    where e.user_id = p_user
      and e.source_type = 'task'
      and e.created_at <= now()
    group by 1
  ),
  runs as (
    select
      active_on,
      active_on - (row_number() over (order by active_on))::integer as run_key
    from activity
  ),
  run_lengths as (
    select
      run_key,
      count(*)::integer as run_length,
      max(active_on) as run_end
    from runs
    group by run_key
  )
  select
    (select rl.run_length from run_lengths rl order by rl.run_end desc limit 1),
    (select max(rl.run_length) from run_lengths rl),
    (select max(rl.run_end) from run_lengths rl);
$$;

comment on function private.user_streak_state(uuid) is
  'Derives current/longest streak and last active local date for one user from the XP ledger.';

revoke all on function private.user_streak_state(uuid)
  from public, anon, authenticated;

-- Legacy write normalizer ----------------------------------------------------

-- The pre-migration complete_task() awarded XP, wrote last_active_on =
-- current_date (server date), and never touched the streak counters. A
-- transaction that resolved that old body before this migration can resume
-- after the commit and replay the same write. Detect that fingerprint -- XP
-- changed and neither counter changed -- and replace the three streak fields
-- with the values derived from the ledger.
--
-- The date test has two parts:
--   * the written date changed, which covers the common legacy new-day write;
--   * or the written date is the server date and the latest ledger event is on
--     a later local day, which covers the case where the server date happens
--     to equal the previous local date.
-- The second part reads one indexed ledger row, not the whole history, so
-- routine same-day completions do not pay for a full recomputation.
--
-- Reconciliation does not change total_xp, so it never matches. New writes set
-- the counters themselves and are marked with a transaction-local setting, so
-- the normalizer skips them entirely; an old in-flight body cannot set that
-- marker. A preserved future date never matches.
create or replace function private.normalize_legacy_streak_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_state record;
begin
  -- The streak-aware complete_task() marks its own stats update with a
  -- transaction-local setting. Never re-process that write: the marker is the
  -- reliable way to distinguish a new-function update from an old function
  -- body that resolved before this migration and resumed afterwards. The old
  -- body cannot set this marker, and the new function turns it off immediately
  -- after the update so it cannot affect later statements.
  if coalesce(current_setting('lifeos.streak_engine_write', true), '') = 'on' then
    return new;
  end if;

  if new.total_xp is distinct from old.total_xp
     and new.current_streak is not distinct from old.current_streak
     and new.longest_streak is not distinct from old.longest_streak
     and (
       new.last_active_on is distinct from old.last_active_on
       or (
         new.last_active_on = current_date
         and private.user_local_date(
               new.user_id,
               coalesce(
                 (
                   select max(e.created_at)
                   from public.xp_events e
                   where e.user_id = new.user_id
                     and e.source_type = 'task'
                     and e.created_at <= now()
                 ),
                 now()
               )
             ) > new.last_active_on
       )
     ) then
    select * into v_state
    from private.user_streak_state(new.user_id);

    if v_state.current_streak is not null then
      new.current_streak := v_state.current_streak;
      new.longest_streak := greatest(
        old.longest_streak,
        new.longest_streak,
        v_state.longest_streak
      );
      new.last_active_on := v_state.last_active_on;
    end if;
  end if;

  return new;
end;
$$;

comment on function private.normalize_legacy_streak_write() is
  'Repairs a legacy complete_task() XP write that set the server date without updating the streak counters.';

revoke all on function private.normalize_legacy_streak_write()
  from public, anon, authenticated;

-- Reconciliation -------------------------------------------------------------

-- Rebuild streak fields from the append-only XP ledger. Users with no ledger
-- rows are not in the activity CTE and are therefore left untouched. This
-- function is idempotent and is also used by pgTAP tests.
--
-- This function is intentionally streak-only. It never rebuilds total_xp,
-- level or coins from the ledger; those columns keep their existing values.
create or replace function private.reconcile_user_streaks(
  p_user uuid default null
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.user_stats (user_id)
  select distinct e.user_id
  from public.xp_events e
  where e.source_type = 'task'
    and e.created_at <= now()
    and (p_user is null or e.user_id = p_user)
  on conflict (user_id) do nothing;

  with activity as (
    select
      e.user_id,
      private.user_local_date(e.user_id, e.created_at) as active_on
    from public.xp_events e
    where e.source_type = 'task'
      and e.created_at <= now()
      and (p_user is null or e.user_id = p_user)
    group by e.user_id, 2
  ),
  runs as (
    select
      a.user_id,
      a.active_on,
      a.active_on
        - (row_number() over (
            partition by a.user_id
            order by a.active_on
          ))::integer as run_key
    from activity a
  ),
  run_lengths as (
    select
      r.user_id,
      r.run_key,
      count(*)::integer as run_length,
      max(r.active_on) as run_end
    from runs r
    group by r.user_id, r.run_key
  ),
  latest_run as (
    select distinct on (rl.user_id)
      rl.user_id,
      rl.run_length as current_streak,
      rl.run_end as last_active_on
    from run_lengths rl
    order by rl.user_id, rl.run_end desc
  ),
  longest_run as (
    select
      rl.user_id,
      max(rl.run_length)::integer as longest_streak
    from run_lengths rl
    group by rl.user_id
  )
  update public.user_stats s
  set current_streak = lr.current_streak,
      longest_streak = greatest(s.longest_streak, lo.longest_streak),
      last_active_on = lr.last_active_on
  from latest_run lr
  join longest_run lo on lo.user_id = lr.user_id
  where s.user_id = lr.user_id;
$$;

comment on function private.reconcile_user_streaks(uuid) is
  'Rebuilds user_stats streak fields from xp_events for one or all users; never changes total_xp, level or coins; users without ledger rows are untouched.';

revoke all on function private.reconcile_user_streaks(uuid)
  from public, anon, authenticated;

-- Locking and snapshot -------------------------------------------------------
-- Lock order: profiles -> xp_events -> user_stats. This is compatible with
-- complete_task()'s read/write order and avoids locking tasks.

set local lock_timeout = '30s';
set local statement_timeout = '10min';

lock table public.profiles in share mode;
lock table public.xp_events in share mode;
lock table public.user_stats in share row exclusive mode;

-- Complete backup of every user_stats row, taken under the user_stats lock.
-- The table must not already exist; the check above aborts the migration.
create table private.user_stats_streak_backup_20261203 as
select
  s.user_id,
  s.total_xp,
  s.level,
  s.coins,
  s.current_streak,
  s.longest_streak,
  s.last_active_on,
  s.updated_at,
  now() as backed_up_at
from public.user_stats s;

alter table private.user_stats_streak_backup_20261203
  add constraint user_stats_streak_backup_20261203_pkey primary key (user_id);

revoke all on table private.user_stats_streak_backup_20261203
  from public, anon, authenticated;

comment on table private.user_stats_streak_backup_20261203 is
  'Pre-streak-engine snapshot for rollback. Do not reuse; drop only after verification.';

do $$
declare
  v_expected bigint;
  v_actual bigint;
begin
  select count(*) into v_expected from public.user_stats;
  select count(*) into v_actual
  from private.user_stats_streak_backup_20261203;

  if v_expected <> v_actual then
    raise exception
      'Streak backup incomplete: expected %, got %',
      v_expected, v_actual;
  end if;
end $$;

select private.reconcile_user_streaks();

-- Created after reconciliation so the repair only runs for writes that happen
-- after this migration commits, including an old complete_task() body that was
-- already in flight.
create trigger user_stats_normalize_legacy_streak
before update on public.user_stats
for each row execute function private.normalize_legacy_streak_write();

-- Complete task --------------------------------------------------------------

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
  v_local_date date;
  v_last_active_on date;
  v_current_streak integer;
  v_longest_streak integer;
  v_new_current_streak integer;
  v_new_longest_streak integer;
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
    v_local_date := private.user_local_date(v_user, now());

    -- Serialize streak transitions for this user across different tasks.
    select s.current_streak, s.longest_streak, s.last_active_on
      into v_current_streak, v_longest_streak, v_last_active_on
    from public.user_stats s
    where s.user_id = v_user
    for update;

    if v_last_active_on is not null and v_local_date < v_last_active_on then
      -- Never move the activity date backwards (timezone changes, clock skew,
      -- or transactions that commit out of order).
      v_new_current_streak := v_current_streak;
      v_new_longest_streak := v_longest_streak;
      v_local_date := v_last_active_on;
    elsif v_last_active_on is null then
      v_new_current_streak := 1;
      v_new_longest_streak := greatest(v_longest_streak, 1);
    elsif v_local_date = v_last_active_on then
      -- Same local day: XP is awarded, but the streak advances only once.
      v_new_current_streak := greatest(v_current_streak, 1);
      v_new_longest_streak := greatest(v_longest_streak, v_new_current_streak);
    elsif v_local_date = v_last_active_on + 1 then
      -- Consecutive local day.
      v_new_current_streak := v_current_streak + 1;
      v_new_longest_streak := greatest(v_longest_streak, v_new_current_streak);
    else
      -- A full local day was missed; activity resumes at one.
      v_new_current_streak := 1;
      v_new_longest_streak := greatest(v_longest_streak, 1);
    end if;

    -- Mark this write as originating from the streak-aware function so the
    -- legacy-write normalizer does not re-process it. The setting is
    -- transaction-local and is turned off immediately after the update; an old
    -- complete_task() body cannot set it.
    perform set_config('lifeos.streak_engine_write', 'on', true);

    update public.user_stats s
    set total_xp = s.total_xp + v_award,
        level = 1 + ((s.total_xp + v_award) / 500),
        current_streak = v_new_current_streak,
        longest_streak = v_new_longest_streak,
        last_active_on = v_local_date
    where s.user_id = v_user
    returning s.total_xp, s.level into v_total, v_level;

    perform set_config('lifeos.streak_engine_write', 'off', true);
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
  'Atomically completes a task, awards XP once, and advances the user-local streak once per active day.';

-- CREATE OR REPLACE preserves the existing grants, but restate them so the
-- command surface is explicit and cannot drift.
revoke all on function public.complete_task(uuid)
  from public, anon, authenticated;
grant execute on function public.complete_task(uuid) to authenticated;

comment on column public.user_stats.current_streak is
  'Consecutive local active days, updated only when a new task-completion XP award is recorded.';

comment on column public.user_stats.longest_streak is
  'Maximum current_streak ever observed. Never reduced by the streak engine.';

comment on column public.user_stats.last_active_on is
  'Local calendar date (profiles.timezone) of the last XP-earning task completion.';

commit;
