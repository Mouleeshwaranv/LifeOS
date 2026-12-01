-- Phase 0 — identity: profiles, settings, gamification stats.
-- Every row is owned by exactly one auth user. RLS is the authorization boundary.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  display_name text not null default '',
  avatar_url text,
  timezone text not null default 'Asia/Kolkata',
  locale text not null default 'en',
  onboarded_at timestamptz,
  ai_opt_in boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[A-Za-z0-9_]{3,32}$')
);

create unique index profiles_username_lower_idx on public.profiles (lower(username));

create table public.user_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  week_starts_on smallint not null default 1 check (week_starts_on between 0 and 6),
  day_start_time time not null default '06:00',
  focus_default_minutes integer not null default 25
    check (focus_default_minutes between 5 and 180),
  currency char(3) not null default 'INR',
  notification_prefs jsonb not null default '{}'::jsonb,
  privacy_prefs jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_stats (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  total_xp integer not null default 0 check (total_xp >= 0),
  level integer not null default 1 check (level >= 1),
  coins integer not null default 0 check (coins >= 0),
  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  last_active_on date,
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger user_settings_set_updated_at
before update on public.user_settings
for each row execute function public.set_updated_at();

create trigger user_stats_set_updated_at
before update on public.user_stats
for each row execute function public.set_updated_at();

-- Provision a profile, settings and stats row for every new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_username text;
  v_display_name text;
begin
  v_username := coalesce(
    nullif(v_meta ->> 'username', ''),
    'user_' || substr(replace(new.id::text, '-', ''), 1, 8)
  );

  v_display_name := coalesce(
    nullif(v_meta ->> 'full_name', ''),
    nullif(v_meta ->> 'name', ''),
    split_part(coalesce(new.email, 'Explorer'), '@', 1)
  );

  begin
    insert into public.profiles (id, username, display_name)
    values (new.id, v_username, v_display_name)
    on conflict (id) do nothing;
  exception
    when unique_violation then
      insert into public.profiles (id, username, display_name)
      values (
        new.id,
        'user_' || substr(replace(new.id::text, '-', ''), 1, 12),
        v_display_name
      )
      on conflict (id) do nothing;
  end;

  insert into public.user_settings (user_id) values (new.id)
  on conflict (user_id) do nothing;

  insert into public.user_stats (user_id) values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

comment on function public.handle_new_user() is
  'Creates the profile, settings and stats rows for a new auth user.';

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Row Level Security ---------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.user_settings enable row level security;
alter table public.user_stats enable row level security;

create policy "profiles_select_own"
on public.profiles for select
to authenticated
using (id = (select auth.uid()));

create policy "profiles_update_own"
on public.profiles for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create policy "user_settings_select_own"
on public.user_settings for select
to authenticated
using (user_id = (select auth.uid()));

create policy "user_settings_insert_own"
on public.user_settings for insert
to authenticated
with check (user_id = (select auth.uid()));

create policy "user_settings_update_own"
on public.user_settings for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy "user_settings_delete_own"
on public.user_settings for delete
to authenticated
using (user_id = (select auth.uid()));

-- Stats are written by server-side command functions only.
create policy "user_stats_select_own"
on public.user_stats for select
to authenticated
using (user_id = (select auth.uid()));

-- Explicit grants (defence in depth; RLS still applies).
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.user_settings to authenticated;
grant select on public.user_stats to authenticated;
