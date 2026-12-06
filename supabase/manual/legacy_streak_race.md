# Manual concurrency check: legacy `complete_task()` write

This check verifies the legacy-write normalizer when a pre-migration
`complete_task()` body resumes after the streak migration has committed. It
cannot be automated in pgTAP because pgTAP wraps each file in a single
transaction, and the race needs two independent sessions.

Run it against a disposable local database only. Never run it against a remote
project.

## Preconditions

- Docker/Podman is available and `pnpm exec supabase start` succeeded.
- `pnpm db:reset` has applied `20261204000001_streaks.sql`.
- `psql` is available. The local connection string is
  `postgresql://postgres:postgres@127.0.0.1:54322/postgres`.

## Setup

Run this once in a third psql session.

```sql
insert into auth.users (
  instance_id, id, aud, role, email, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values (
  '00000000-0000-0000-0000-000000000000',
  'f0000000-0000-0000-0000-000000000001',
  'authenticated', 'authenticated', 'race@example.com', now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"username":"race_user"}'::jsonb, now(), now()
)
on conflict (id) do nothing;

update public.profiles
set timezone = 'Asia/Kolkata'
where id = 'f0000000-0000-0000-0000-000000000001';

insert into public.tasks (id, user_id, title, difficulty)
values (
  'f0000000-0000-0000-0000-000000000002',
  'f0000000-0000-0000-0000-000000000001',
  'Race task',
  'easy'
)
on conflict (id) do nothing;

-- Prior local day in the ledger, so the new activity should extend the streak.
insert into public.xp_events (user_id, source_type, source_id, amount, created_at)
values (
  'f0000000-0000-0000-0000-000000000001',
  'task',
  gen_random_uuid(),
  10,
  ((now() at time zone 'Asia/Kolkata')::date - 1)::timestamp
    at time zone 'Asia/Kolkata'
);

update public.user_stats
set total_xp = 10,
    level = 1,
    current_streak = 1,
    longest_streak = 1,
    last_active_on = (now() at time zone 'Asia/Kolkata')::date - 1
where user_id = 'f0000000-0000-0000-0000-000000000001';
```

## Session B: hold the stats row lock

```sql
begin;
select user_id
from public.user_stats
where user_id = 'f0000000-0000-0000-0000-000000000001'
for update;
```

Leave this transaction open.

## Session A: replay the legacy write

This is the exact stats update shape of the pre-migration function. The ledger
insert happens first, then the update blocks on session B.

```sql
begin;

insert into public.xp_events (user_id, source_type, source_id, amount, created_at)
values (
  'f0000000-0000-0000-0000-000000000001',
  'task',
  gen_random_uuid(),
  10,
  now()
);

update public.user_stats
set total_xp = total_xp + 10,
    level = 1 + ((total_xp + 10) / 500),
    last_active_on = current_date
where user_id = 'f0000000-0000-0000-0000-000000000001';

commit;
```

Session A now waits on session B.

## Release and verify

Commit session B:

```sql
commit;
```

Session A resumes and commits. Then check:

```sql
select total_xp,
       level,
       current_streak,
       longest_streak,
       last_active_on,
       private.user_local_date(
         'f0000000-0000-0000-0000-000000000001',
         now()
       ) as expected_local_date
from public.user_stats
where user_id = 'f0000000-0000-0000-0000-000000000001';
```

Expected:

- `total_xp = 20`
- `level = 1`
- `current_streak = 2`
- `longest_streak = 2`
- `last_active_on = expected_local_date`

If `current_streak` stayed `1`, the normalizer did not run. If `last_active_on`
is the server date instead of the user-local date, the normalizer did not
replace the legacy date.

## Cleanup

```sql
delete from public.tasks
where id = 'f0000000-0000-0000-0000-000000000002';

delete from auth.users
where id = 'f0000000-0000-0000-0000-000000000001';
```

The `on delete cascade` removes the profile and stats row. Ledger rows are
append-only by design and are removed only by deleting the user, which the
schema intentionally blocks for production users. Use a disposable database.

## Deadlock note

The check deliberately holds a `user_stats` row lock. It does not create a
deadlock because the legacy path inserts `xp_events` before updating
`user_stats`, and the normalizer only reads `xp_events` and `profiles`. The
migration and the rollback take locks in the order
`profiles -> xp_events -> user_stats`.
