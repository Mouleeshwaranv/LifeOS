-- Tasks and gamification - database foundation.
-- Standalone, user-owned tasks (separate from plan_items). Completion is the
-- only event that awards XP, and it is awarded exactly once per task through a
-- security-definer command function backed by an immutable XP ledger.

-- Tables ---------------------------------------------------------------------

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text not null default '',
  priority text not null default 'medium',
  difficulty text not null default 'medium',
  status text not null default 'pending',
  due_at timestamptz,
  remind_at timestamptz,
  completed_at timestamptz,
  -- Snapshot of the original reward. Written once by complete_task() and kept
  -- across reopen/re-complete so it always matches the xp_events ledger row.
  xp_awarded integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_title_length check (char_length(btrim(title)) between 1 and 160),
  constraint tasks_description_length check (char_length(description) <= 2000),
  constraint tasks_priority check (priority in ('low', 'medium', 'high')),
  constraint tasks_difficulty check (difficulty in ('easy', 'medium', 'hard', 'very_hard')),
  constraint tasks_status check (status in ('pending', 'in_progress', 'completed')),
  constraint tasks_xp_non_negative check (xp_awarded >= 0),
  constraint tasks_reminder_order check (
    remind_at is null or due_at is null or remind_at <= due_at
  ),
  constraint tasks_completed_consistency check (
    (status = 'completed' and completed_at is not null)
    or (status <> 'completed' and completed_at is null)
  ),
  -- Supports composite ownership references and prevents duplicate ids per user.
  constraint tasks_id_user_id_key unique (id, user_id)
);

create index tasks_user_status_due_idx on public.tasks (user_id, status, due_at);
create index tasks_user_due_idx on public.tasks (user_id, due_at);
create index tasks_user_completed_idx on public.tasks (user_id, completed_at desc)
  where completed_at is not null;

-- Immutable XP ledger. Deliberately has no foreign key to tasks: deleting a
-- task must never delete the reward it already earned.
create table public.xp_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  source_type text not null,
  source_id uuid,
  amount integer not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint xp_events_source_type check (source_type in ('task')),
  constraint xp_events_task_source check (source_type <> 'task' or source_id is not null),
  constraint xp_events_amount_positive check (amount > 0),
  -- The hard duplicate-reward guarantee, including concurrent requests.
  constraint xp_events_once_per_source unique (user_id, source_type, source_id)
);

create index xp_events_user_created_idx on public.xp_events (user_id, created_at desc);

comment on table public.tasks is
  'Standalone user-owned tasks. Status, completion and XP are command-written.';
comment on table public.xp_events is
  'Append-only XP ledger. Survives task deletion; one row per task reward.';
comment on column public.tasks.xp_awarded is
  'Original XP snapshot. Set once by complete_task() and preserved on reopen.';

-- Triggers -------------------------------------------------------------------

create trigger tasks_set_updated_at
before update on public.tasks
for each row execute function public.set_updated_at();

-- xp_awarded is immutable once it has a positive value. This makes the
-- reopen/re-complete edge case impossible even if a future code path forgets
-- to preserve the snapshot.
create or replace function public.tasks_preserve_xp_awarded()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if old.xp_awarded > 0 and new.xp_awarded <> old.xp_awarded then
    raise exception 'xp_awarded is immutable once set';
  end if;

  return new;
end;
$$;

comment on function public.tasks_preserve_xp_awarded() is
  'Prevents a task reward snapshot from being overwritten after it is set.';

create trigger tasks_preserve_xp_awarded
before update on public.tasks
for each row execute function public.tasks_preserve_xp_awarded();

-- Row Level Security ---------------------------------------------------------

alter table public.tasks enable row level security;
alter table public.xp_events enable row level security;

create policy "tasks_select_own"
on public.tasks for select
to authenticated
using (user_id = (select auth.uid()));

create policy "tasks_insert_own"
on public.tasks for insert
to authenticated
with check (user_id = (select auth.uid()));

create policy "tasks_update_own"
on public.tasks for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "tasks_delete_own"
on public.tasks for delete
to authenticated
using (user_id = (select auth.uid()));

-- The ledger is read-only to clients. Rows are written by complete_task().
create policy "xp_events_select_own"
on public.xp_events for select
to authenticated
using (user_id = (select auth.uid()));

-- Privileges -----------------------------------------------------------------
-- Narrow grants: clients may edit descriptive fields but can never write
-- status, completed_at or xp_awarded directly, and can never write the ledger.

revoke all on public.tasks from anon, authenticated;
grant select on public.tasks to authenticated;
grant insert (user_id, title, description, priority, difficulty, due_at, remind_at)
  on public.tasks to authenticated;
grant update (title, description, priority, difficulty, due_at, remind_at)
  on public.tasks to authenticated;
grant delete on public.tasks to authenticated;

revoke all on public.xp_events from anon, authenticated;
grant select on public.xp_events to authenticated;

-- Defence in depth: stats are only written by complete_task().
revoke insert, update, delete on public.user_stats from anon, authenticated;

-- XP helpers ----------------------------------------------------------------

-- Single source of truth for the reward table. The client mirrors these values
-- for previews only; the server always recomputes them here.
create or replace function public.task_xp(p_difficulty text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case p_difficulty
    when 'easy' then 10
    when 'medium' then 25
    when 'hard' then 50
    when 'very_hard' then 100
  end;
$$;

comment on function public.task_xp(text) is
  'Canonical XP reward for a task difficulty. Returns null for unknown values.';

-- Commands ------------------------------------------------------------------

-- Completes a task and awards XP exactly once. Reopening and re-completing
-- returns the original snapshot without touching total_xp.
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

-- Reopens a completed task. Deliberately leaves xp_awarded and xp_events alone.
create or replace function public.reopen_task(p_task_id uuid)
returns table (new_status text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_task public.tasks%rowtype;
begin
  if v_user is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  select t.* into v_task
  from public.tasks t
  where t.id = p_task_id and t.user_id = v_user
  for update;

  if not found then
    raise exception 'Task not found' using errcode = 'P0002';
  end if;

  if v_task.status <> 'completed' then
    return query select v_task.status;
    return;
  end if;

  update public.tasks t
  set status = 'pending',
      completed_at = null
  where t.id = p_task_id and t.user_id = v_user;

  return query select 'pending'::text;
end;
$$;

comment on function public.reopen_task(uuid) is
  'Reopens a completed task without deleting its XP ledger entry.';

-- Moves a pending task into progress. Completed tasks must be reopened first.
create or replace function public.start_task(p_task_id uuid)
returns table (new_status text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_task public.tasks%rowtype;
begin
  if v_user is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  select t.* into v_task
  from public.tasks t
  where t.id = p_task_id and t.user_id = v_user
  for update;

  if not found then
    raise exception 'Task not found' using errcode = 'P0002';
  end if;

  if v_task.status = 'completed' then
    raise exception 'Reopen the task before starting it' using errcode = '22023';
  end if;

  if v_task.status = 'in_progress' then
    return query select v_task.status;
    return;
  end if;

  update public.tasks t
  set status = 'in_progress'
  where t.id = p_task_id and t.user_id = v_user;

  return query select 'in_progress'::text;
end;
$$;

comment on function public.start_task(uuid) is
  'Marks a pending task as in progress.';

-- Function privileges: commands are callable by signed-in users only.
-- Trigger functions are intentionally left with the project's default
-- privileges: PostgreSQL only checks EXECUTE when the trigger is created, and
-- a trigger function cannot be invoked as a normal RPC.
revoke all on function public.task_xp(text) from public, anon, authenticated;
revoke all on function public.complete_task(uuid) from public, anon, authenticated;
revoke all on function public.reopen_task(uuid) from public, anon, authenticated;
revoke all on function public.start_task(uuid) from public, anon, authenticated;

grant execute on function public.complete_task(uuid) to authenticated;
grant execute on function public.reopen_task(uuid) to authenticated;
grant execute on function public.start_task(uuid) to authenticated;
