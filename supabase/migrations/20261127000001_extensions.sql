-- Phase 0 — extensions and shared helpers.
-- Keep extensions in the dedicated schema, matching Supabase conventions.

create extension if not exists pgcrypto with schema extensions;

-- Reusable updated_at trigger.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

comment on function public.set_updated_at() is
  'Sets updated_at to now() on row update. Attached to user-owned tables.';
