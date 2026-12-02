-- Phase 2 — planning: user-owned plans and the activities inside them.
-- Plans group daily, weekly or monthly intentions. plan_items hold the
-- individual tasks/activities and deliberately do not replace the future
-- tasks, goals or calendar modules.

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text not null default '',
  cadence text not null,
  status text not null default 'planned',
  priority text not null default 'medium',
  starts_on date not null,
  due_on date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint plans_title_length check (char_length(btrim(title)) between 1 and 120),
  constraint plans_description_length check (char_length(description) <= 2000),
  constraint plans_cadence check (cadence in ('daily', 'weekly', 'monthly')),
  constraint plans_status check (status in ('planned', 'in_progress', 'completed', 'cancelled')),
  constraint plans_priority check (priority in ('low', 'medium', 'high')),
  constraint plans_date_range check (due_on >= starts_on),
  constraint plans_id_user_id_key unique (id, user_id)
);

create index plans_user_start_idx on public.plans (user_id, starts_on);
create index plans_user_status_due_idx on public.plans (user_id, status, due_on);

create table public.plan_items (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null,
  user_id uuid not null,
  title text not null,
  description text not null default '',
  kind text not null default 'task',
  status text not null default 'planned',
  priority text not null default 'medium',
  due_on date,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint plan_items_title_length check (char_length(btrim(title)) between 1 and 160),
  constraint plan_items_description_length check (char_length(description) <= 1000),
  constraint plan_items_kind check (kind in ('task', 'activity')),
  constraint plan_items_status check (status in ('planned', 'in_progress', 'completed', 'cancelled')),
  constraint plan_items_priority check (priority in ('low', 'medium', 'high')),
  constraint plan_items_position check (position >= 0),
  -- Composite key: an activity can only belong to a plan owned by the same user.
  constraint plan_items_plan_fk foreign key (plan_id, user_id)
    references public.plans (id, user_id) on delete cascade
);

create index plan_items_plan_position_idx on public.plan_items (plan_id, position);
create index plan_items_user_status_due_idx on public.plan_items (user_id, status, due_on);

create trigger plans_set_updated_at
before update on public.plans
for each row execute function public.set_updated_at();

create trigger plan_items_set_updated_at
before update on public.plan_items
for each row execute function public.set_updated_at();

comment on table public.plans is
  'User-authored daily, weekly or monthly plans. RLS scopes every row to its owner.';
comment on table public.plan_items is
  'Tasks and activities inside a plan. Cascades with the parent plan.';

-- Row Level Security ---------------------------------------------------------

alter table public.plans enable row level security;
alter table public.plan_items enable row level security;

create policy "plans_select_own"
on public.plans for select
to authenticated
using (user_id = (select auth.uid()));

create policy "plans_insert_own"
on public.plans for insert
to authenticated
with check (user_id = (select auth.uid()));

create policy "plans_update_own"
on public.plans for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "plans_delete_own"
on public.plans for delete
to authenticated
using (user_id = (select auth.uid()));

create policy "plan_items_select_own"
on public.plan_items for select
to authenticated
using (user_id = (select auth.uid()));

create policy "plan_items_insert_own"
on public.plan_items for insert
to authenticated
with check (user_id = (select auth.uid()));

create policy "plan_items_update_own"
on public.plan_items for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "plan_items_delete_own"
on public.plan_items for delete
to authenticated
using (user_id = (select auth.uid()));

-- Explicit grants (defence in depth; RLS still applies).
grant select, insert, update, delete on public.plans to authenticated;
grant select, insert, update, delete on public.plan_items to authenticated;
