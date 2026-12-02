-- One-time, idempotent backfill for accounts that predate Phase 0.
-- on_auth_user_created only provisions users created after the identity
-- migration, so any existing auth user needs profiles, settings and stats
-- rows created explicitly. Every statement is safe to re-run.

do $$
declare
  r record;
  v_username text;
  v_display_name text;
begin
  for r in
    select
      u.id,
      u.email,
      coalesce(u.raw_user_meta_data, '{}'::jsonb) as meta
    from auth.users u
    where not exists (
      select 1 from public.profiles p where p.id = u.id
    )
  loop
    v_username := case
      when (r.meta ->> 'username') ~ '^[A-Za-z0-9_]{3,32}$'
        then r.meta ->> 'username'
      else 'user_' || substr(replace(r.id::text, '-', ''), 1, 12)
    end;

    v_display_name := coalesce(
      nullif(r.meta ->> 'full_name', ''),
      nullif(r.meta ->> 'name', ''),
      split_part(coalesce(r.email, 'Explorer'), '@', 1)
    );

    begin
      insert into public.profiles (id, username, display_name)
      values (r.id, v_username, v_display_name)
      on conflict (id) do nothing;
    exception
      when unique_violation then
        insert into public.profiles (id, username, display_name)
        values (
          r.id,
          'user_' || substr(replace(r.id::text, '-', ''), 1, 27),
          v_display_name
        )
        on conflict (id) do nothing;
    end;

    insert into public.user_settings (user_id) values (r.id)
    on conflict (user_id) do nothing;

    insert into public.user_stats (user_id) values (r.id)
    on conflict (user_id) do nothing;
  end loop;
end $$;
