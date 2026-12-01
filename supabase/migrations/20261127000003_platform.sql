-- Phase 0 — platform: notifications and audit log.

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,
  title text not null,
  body text not null default '',
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_created_idx
  on public.notifications (user_id, created_at desc);

create index notifications_unread_idx
  on public.notifications (user_id)
  where read_at is null;

create table public.audit_log (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity_type text,
  entity_id uuid,
  ip inet,
  user_agent text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index audit_log_user_created_idx
  on public.audit_log (user_id, created_at desc);

alter table public.notifications enable row level security;
alter table public.audit_log enable row level security;

create policy "notifications_select_own"
on public.notifications for select
to authenticated
using (user_id = (select auth.uid()));

create policy "notifications_update_own"
on public.notifications for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "notifications_delete_own"
on public.notifications for delete
to authenticated
using (user_id = (select auth.uid()));

-- No client policies for audit_log: service role only.
grant select, update, delete on public.notifications to authenticated;
revoke all on public.audit_log from anon, authenticated;
