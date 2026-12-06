-- Phase 2.4.2 — streak engine database tests.
--
-- Run with:
--   pnpm exec supabase start
--   pnpm db:reset
--   pnpm db:test
--
-- This suite expects a freshly reset local database. The backup table is a
-- migration-time snapshot, so the first assertion compares it with user_stats
-- before any test users are created.
--
-- pgTAP wraps this file in a transaction and rolls everything back.

begin;

create extension if not exists pgtap with schema extensions;

select plan(112);

-- 0. Backup integrity --------------------------------------------------------

select ok(
  to_regclass('private.user_stats_streak_backup_20261203') is not null,
  'streak backup table exists'
);

select is(
  (select count(*) from private.user_stats_streak_backup_20261203),
  (select count(*) from public.user_stats),
  'streak backup contains every user_stats row at test start'
);

-- Fixtures -------------------------------------------------------------------
-- Test users are created through auth.users so the handle_new_user() trigger
-- provisions profiles, settings and stats exactly as it does in production.

insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    '11111111-1111-1111-1111-111111111111',
    'authenticated',
    'authenticated',
    'main@example.com',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"main_user"}'::jsonb,
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '22222222-2222-2222-2222-222222222222',
    'authenticated',
    'authenticated',
    'tz-helper@example.com',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"tz_helper"}'::jsonb,
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '33333333-3333-3333-3333-333333333333',
    'authenticated',
    'authenticated',
    'backfill@example.com',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"backfill_user"}'::jsonb,
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '44444444-4444-4444-4444-444444444444',
    'authenticated',
    'authenticated',
    'gap@example.com',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"gap_user"}'::jsonb,
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '55555555-5555-5555-5555-555555555555',
    'authenticated',
    'authenticated',
    'noledger@example.com',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"noledger_user"}'::jsonb,
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '66666666-6666-6666-6666-666666666666',
    'authenticated',
    'authenticated',
    'tz-a@example.com',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"tz_a_user"}'::jsonb,
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '77777777-7777-7777-7777-777777777777',
    'authenticated',
    'authenticated',
    'tz-b@example.com',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"tz_b_user"}'::jsonb,
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '88888888-8888-8888-8888-888888888888',
    'authenticated',
    'authenticated',
    'nostats@example.com',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"nostats_user"}'::jsonb,
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '99999999-9999-9999-9999-999999999999',
    'authenticated',
    'authenticated',
    'rollback@example.com',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"rollback_user"}'::jsonb,
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'authenticated',
    'authenticated',
    'post@example.com',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"post_user"}'::jsonb,
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'authenticated',
    'authenticated',
    'rls@example.com',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"rls_user"}'::jsonb,
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    'authenticated',
    'authenticated',
    'rls-other@example.com',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"rls_other_user"}'::jsonb,
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    'authenticated',
    'authenticated',
    'level@example.com',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"level_user"}'::jsonb,
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
    'authenticated',
    'authenticated',
    'missing@example.com',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"missing_user"}'::jsonb,
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'abababab-abab-abab-abab-abababababab',
    'authenticated',
    'authenticated',
    'legacy@example.com',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"legacy_user"}'::jsonb,
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'f3333333-3333-3333-3333-333333333333',
    'authenticated',
    'authenticated',
    'marker-reset@example.com',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"marker_reset_user"}'::jsonb,
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'f4444444-4444-4444-4444-444444444444',
    'authenticated',
    'authenticated',
    'marker-normal@example.com',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"marker_normal_user"}'::jsonb,
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'f5555555-5555-5555-5555-555555555555',
    'authenticated',
    'authenticated',
    'ledger-consecutive@example.com',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"ledger_consecutive_user"}'::jsonb,
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'f6666666-6666-6666-6666-666666666666',
    'authenticated',
    'authenticated',
    'ledger-missed@example.com',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"username":"ledger_missed_user"}'::jsonb,
    now(),
    now()
  )
on conflict (id) do nothing;

update public.profiles
set timezone = 'Asia/Kolkata'
where id in (
  '11111111-1111-1111-1111-111111111111',
  '22222222-2222-2222-2222-222222222222',
  '33333333-3333-3333-3333-333333333333',
  '44444444-4444-4444-4444-444444444444',
  '66666666-6666-6666-6666-666666666666',
  'abababab-abab-abab-abab-abababababab',
  'f3333333-3333-3333-3333-333333333333',
  'f4444444-4444-4444-4444-444444444444',
  'f5555555-5555-5555-5555-555555555555',
  'f6666666-6666-6666-6666-666666666666'
);

update public.profiles
set timezone = 'America/Los_Angeles'
where id = '77777777-7777-7777-7777-777777777777';

-- 1. Timezone helper ---------------------------------------------------------
-- 2026-01-01 18:30 UTC is 2026-01-02 in Kolkata, 2026-01-01 in Los Angeles,
-- 2026-01-02 in Kiritimati and 2026-01-01 in Midway.

update public.profiles
set timezone = 'Asia/Kolkata'
where id = '22222222-2222-2222-2222-222222222222';

select is(
  private.user_local_date(
    '22222222-2222-2222-2222-222222222222',
    '2026-01-01 18:30:00+00'::timestamptz
  ),
  '2026-01-02'::date,
  'Kolkata boundary resolves to the next local day'
);

update public.profiles
set timezone = 'America/Los_Angeles'
where id = '22222222-2222-2222-2222-222222222222';

select is(
  private.user_local_date(
    '22222222-2222-2222-2222-222222222222',
    '2026-01-01 18:30:00+00'::timestamptz
  ),
  '2026-01-01'::date,
  'Los Angeles boundary stays on the same local day'
);

update public.profiles
set timezone = 'Pacific/Kiritimati'
where id = '22222222-2222-2222-2222-222222222222';

select is(
  private.user_local_date(
    '22222222-2222-2222-2222-222222222222',
    '2026-01-01 18:30:00+00'::timestamptz
  ),
  '2026-01-02'::date,
  'Kiritimati boundary resolves to the next local day'
);

update public.profiles
set timezone = 'Pacific/Midway'
where id = '22222222-2222-2222-2222-222222222222';

select is(
  private.user_local_date(
    '22222222-2222-2222-2222-222222222222',
    '2026-01-01 18:30:00+00'::timestamptz
  ),
  '2026-01-01'::date,
  'Midway boundary stays on the same local day'
);

update public.profiles
set timezone = 'Not/AZone'
where id = '22222222-2222-2222-2222-222222222222';

select is(
  private.user_local_date(
    '22222222-2222-2222-2222-222222222222',
    '2026-01-01 18:30:00+00'::timestamptz
  ),
  '2026-01-01'::date,
  'invalid timezone falls back to UTC'
);

update public.profiles
set timezone = ''
where id = '22222222-2222-2222-2222-222222222222';

select is(
  private.user_local_date(
    '22222222-2222-2222-2222-222222222222',
    '2026-01-01 18:30:00+00'::timestamptz
  ),
  '2026-01-01'::date,
  'blank timezone falls back to UTC'
);

select is(
  private.user_local_date(null::uuid, '2026-01-01 18:30:00+00'::timestamptz),
  '2026-01-01'::date,
  'null user falls back to UTC'
);

select is(
  private.user_local_date(
    'ffffffff-ffff-ffff-ffff-ffffffffffff',
    '2026-01-01 18:30:00+00'::timestamptz
  ),
  '2026-01-01'::date,
  'missing profile falls back to UTC'
);

-- 2. First completion --------------------------------------------------------

insert into public.tasks (id, user_id, title, difficulty)
values
  (
    'a0000001-0000-0000-0000-000000000001',
    '11111111-1111-1111-1111-111111111111',
    'Main 1',
    'easy'
  ),
  (
    'a0000001-0000-0000-0000-000000000002',
    '11111111-1111-1111-1111-111111111111',
    'Main 2',
    'easy'
  ),
  (
    'a0000001-0000-0000-0000-000000000003',
    '11111111-1111-1111-1111-111111111111',
    'Main 3',
    'easy'
  ),
  (
    'a0000001-0000-0000-0000-000000000004',
    '11111111-1111-1111-1111-111111111111',
    'Main 4',
    'easy'
  ),
  (
    'a0000001-0000-0000-0000-000000000005',
    '11111111-1111-1111-1111-111111111111',
    'Main 5',
    'easy'
  ),
  (
    'a0000001-0000-0000-0000-000000000006',
    'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
    'Missing stats',
    'easy'
  ),
  (
    'a0000001-0000-0000-0000-000000000007',
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    'Level',
    'easy'
  ),
  (
    'b0000001-0000-0000-0000-000000000001',
    'f3333333-3333-3333-3333-333333333333',
    'Marker reset',
    'easy'
  ),
  (
    'b0000001-0000-0000-0000-000000000002',
    'f4444444-4444-4444-4444-444444444444',
    'Marker normal',
    'easy'
  ),
  (
    'b0000001-0000-0000-0000-000000000003',
    'f5555555-5555-5555-5555-555555555555',
    'Ledger consecutive',
    'easy'
  ),
  (
    'b0000001-0000-0000-0000-000000000004',
    'f6666666-6666-6666-6666-666666666666',
    'Ledger missed',
    'easy'
  );

select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);

create temporary table completion_1 as
select * from public.complete_task('a0000001-0000-0000-0000-000000000001');

select is((select awarded from completion_1), 10, 'first completion awards easy XP');

select is((select xp_total from completion_1), 10, 'first completion reports total XP');

select is((select xp_level from completion_1), 1, 'first completion reports level one');

select is((select snapshot_xp from completion_1), 10, 'first completion snapshots the award');

select is(
  (select current_streak from public.user_stats
   where user_id = '11111111-1111-1111-1111-111111111111'),
  1,
  'first completion starts the current streak at one'
);

select is(
  (select longest_streak from public.user_stats
   where user_id = '11111111-1111-1111-1111-111111111111'),
  1,
  'first completion starts the longest streak at one'
);

select is(
  (select last_active_on from public.user_stats
   where user_id = '11111111-1111-1111-1111-111111111111'),
  private.user_local_date('11111111-1111-1111-1111-111111111111', now()),
  'first completion records the user-local date'
);

-- 3. Same local day ----------------------------------------------------------

create temporary table completion_2 as
select * from public.complete_task('a0000001-0000-0000-0000-000000000002');

select is(
  (select xp_total from completion_2),
  20,
  'second completion on the same day still awards XP'
);

select is(
  (select current_streak from public.user_stats
   where user_id = '11111111-1111-1111-1111-111111111111'),
  1,
  'second completion on the same day does not advance the streak'
);

select is(
  (select longest_streak from public.user_stats
   where user_id = '11111111-1111-1111-1111-111111111111'),
  1,
  'second completion on the same day does not raise the longest streak'
);

select is(
  (select count(*) from public.xp_events
   where user_id = '11111111-1111-1111-1111-111111111111')::integer,
  2,
  'each completion still writes one ledger row'
);

-- 4. Consecutive local day ---------------------------------------------------

update public.user_stats
set last_active_on = private.user_local_date(
      '11111111-1111-1111-1111-111111111111',
      now()
    ) - 1,
    current_streak = 1,
    longest_streak = 1
where user_id = '11111111-1111-1111-1111-111111111111';

create temporary table completion_3 as
select * from public.complete_task('a0000001-0000-0000-0000-000000000003');

select is(
  (select current_streak from public.user_stats
   where user_id = '11111111-1111-1111-1111-111111111111'),
  2,
  'activity on the next local day advances the streak'
);

select is(
  (select longest_streak from public.user_stats
   where user_id = '11111111-1111-1111-1111-111111111111'),
  2,
  'advancing the streak also raises the longest streak'
);

select is(
  (select last_active_on from public.user_stats
   where user_id = '11111111-1111-1111-1111-111111111111'),
  private.user_local_date('11111111-1111-1111-1111-111111111111', now()),
  'consecutive completion updates the local activity date'
);

-- 5. Missed full day ---------------------------------------------------------

update public.user_stats
set last_active_on = private.user_local_date(
      '11111111-1111-1111-1111-111111111111',
      now()
    ) - 3,
    current_streak = 4,
    longest_streak = 6
where user_id = '11111111-1111-1111-1111-111111111111';

create temporary table completion_4 as
select * from public.complete_task('a0000001-0000-0000-0000-000000000004');

select is(
  (select current_streak from public.user_stats
   where user_id = '11111111-1111-1111-1111-111111111111'),
  1,
  'a missed local day resets the current streak to one'
);

select is(
  (select longest_streak from public.user_stats
   where user_id = '11111111-1111-1111-1111-111111111111'),
  6,
  'resetting the current streak preserves the longest streak'
);

select is(
  (select last_active_on from public.user_stats
   where user_id = '11111111-1111-1111-1111-111111111111'),
  private.user_local_date('11111111-1111-1111-1111-111111111111', now()),
  'resuming activity records the new local date'
);

-- 6. Out-of-order / future date guard ---------------------------------------

update public.user_stats
set last_active_on = private.user_local_date(
      '11111111-1111-1111-1111-111111111111',
      now()
    ) + 2,
    current_streak = 3,
    longest_streak = 3
where user_id = '11111111-1111-1111-1111-111111111111';

create temporary table completion_5 as
select * from public.complete_task('a0000001-0000-0000-0000-000000000005');

select is(
  (select current_streak from public.user_stats
   where user_id = '11111111-1111-1111-1111-111111111111'),
  3,
  'a future last_active_on does not move the streak backwards'
);

select is(
  (select longest_streak from public.user_stats
   where user_id = '11111111-1111-1111-1111-111111111111'),
  3,
  'a future last_active_on does not lower the longest streak'
);

select is(
  (select last_active_on from public.user_stats
   where user_id = '11111111-1111-1111-1111-111111111111'),
  private.user_local_date('11111111-1111-1111-1111-111111111111', now()) + 2,
  'a future last_active_on is preserved'
);

-- 7. Reopen and re-complete --------------------------------------------------

update public.tasks
set status = 'pending',
    completed_at = null
where id = 'a0000001-0000-0000-0000-000000000001';

create temporary table completion_reopen as
select * from public.complete_task('a0000001-0000-0000-0000-000000000001');

select is(
  (select awarded from completion_reopen),
  0,
  're-completing a previously rewarded task awards no XP'
);

select is(
  (select xp_total from completion_reopen),
  50,
  're-completing a task leaves total XP unchanged'
);

select is(
  (select current_streak from public.user_stats
   where user_id = '11111111-1111-1111-1111-111111111111'),
  3,
  're-completing a task does not advance the streak'
);

select is(
  (select count(*) from public.xp_events
   where user_id = '11111111-1111-1111-1111-111111111111')::integer,
  5,
  're-completing a task does not add a ledger row'
);

-- 7b. Legacy write normalizer ------------------------------------------------
-- A complete_task() call that resolved the pre-migration body before this
-- migration can resume afterwards and replay its old stats update: award XP,
-- write last_active_on = current_date, and leave the counters untouched. The
-- normalizer must repair that write from the ledger.

select ok(
  to_regprocedure('private.user_streak_state(uuid)') is not null,
  'per-user streak state helper exists'
);

select ok(
  exists (
    select 1
    from pg_trigger
    where tgrelid = 'public.user_stats'::regclass
      and tgname = 'user_stats_normalize_legacy_streak'
      and not tgisinternal
  ),
  'legacy write normalizer trigger exists'
);

insert into public.xp_events (user_id, source_type, source_id, amount, created_at)
values
  (
    'abababab-abab-abab-abab-abababababab',
    'task',
    gen_random_uuid(),
    10,
    ((now() at time zone 'Asia/Kolkata')::date - 1)::timestamp
      at time zone 'Asia/Kolkata'
  ),
  (
    'abababab-abab-abab-abab-abababababab',
    'task',
    gen_random_uuid(),
    10,
    now()
  );

update public.user_stats
set total_xp = 10,
    level = 1,
    current_streak = 1,
    longest_streak = 1,
    last_active_on = (now() at time zone 'Asia/Kolkata')::date - 1
where user_id = 'abababab-abab-abab-abab-abababababab';

-- The exact shape of the old complete_task() stats update.
update public.user_stats
set total_xp = total_xp + 10,
    level = 1 + ((total_xp + 10) / 500),
    last_active_on = current_date
where user_id = 'abababab-abab-abab-abab-abababababab';

select is(
  (select current_streak from public.user_stats
   where user_id = 'abababab-abab-abab-abab-abababababab'),
  2,
  'a legacy write advances the current streak from the ledger'
);

select is(
  (select longest_streak from public.user_stats
   where user_id = 'abababab-abab-abab-abab-abababababab'),
  2,
  'a legacy write advances the longest streak from the ledger'
);

select is(
  (select last_active_on from public.user_stats
   where user_id = 'abababab-abab-abab-abab-abababababab'),
  (now() at time zone 'Asia/Kolkata')::date,
  'a legacy write is corrected to the user-local activity date'
);

select is(
  (select total_xp from public.user_stats
   where user_id = 'abababab-abab-abab-abab-abababababab'),
  20,
  'a legacy write still keeps the XP it awarded'
);

select is(
  (select level from public.user_stats
   where user_id = 'abababab-abab-abab-abab-abababababab'),
  1,
  'a legacy write still keeps the existing level formula'
);

-- The normalizer must not undo the future-date guard used by the new function.
-- First put the row into the guarded state, then replay the XP update that
-- preserves the existing future date.
update public.user_stats
set current_streak = 5,
    longest_streak = 5,
    last_active_on = (now() at time zone 'Asia/Kolkata')::date + 2
where user_id = 'abababab-abab-abab-abab-abababababab';

update public.user_stats
set total_xp = total_xp + 10,
    level = 1 + ((total_xp + 10) / 500),
    last_active_on = (now() at time zone 'Asia/Kolkata')::date + 2
where user_id = 'abababab-abab-abab-abab-abababababab';

select is(
  (select last_active_on from public.user_stats
   where user_id = 'abababab-abab-abab-abab-abababababab'),
  (now() at time zone 'Asia/Kolkata')::date + 2,
  'a preserved future activity date is not normalized'
);

select is(
  (select current_streak from public.user_stats
   where user_id = 'abababab-abab-abab-abab-abababababab'),
  5,
  'a preserved future activity date keeps the current streak'
);

-- 7c. Normalizer marker regression -------------------------------------------
-- A missed-day reset-to-one write has the same shape as a legacy write: XP
-- changes, both counters stay the same, and last_active_on changes. The ledger
-- below already contains three consecutive local days including today, so a
-- normalizer run would replace the reset-to-one result with 3. The
-- transaction-local marker must keep the function's own write.

insert into public.xp_events (user_id, source_type, source_id, amount, created_at)
values
  (
    'f3333333-3333-3333-3333-333333333333',
    'task',
    gen_random_uuid(),
    10,
    ((now() at time zone 'Asia/Kolkata')::date - 2)::timestamp
      at time zone 'Asia/Kolkata'
  ),
  (
    'f3333333-3333-3333-3333-333333333333',
    'task',
    gen_random_uuid(),
    10,
    ((now() at time zone 'Asia/Kolkata')::date - 1)::timestamp
      at time zone 'Asia/Kolkata'
  );

-- Deliberately stale counters: the ledger says three days including today, but
-- the stored state says the last activity was three days ago. This makes the
-- normalizer's effect observable if the marker is missing.
update public.user_stats
set current_streak = 1,
    longest_streak = 1,
    last_active_on = (now() at time zone 'Asia/Kolkata')::date - 3
where user_id = 'f3333333-3333-3333-3333-333333333333';

select set_config(
  'request.jwt.claims',
  '{"sub":"f3333333-3333-3333-3333-333333333333","role":"authenticated"}',
  true
);

create temporary table completion_reset_marker as
select * from public.complete_task('b0000001-0000-0000-0000-000000000001');

select is(
  (select current_streak from public.user_stats
   where user_id = 'f3333333-3333-3333-3333-333333333333'),
  1,
  'the reset-to-one branch is not overwritten by the legacy normalizer'
);

select is(
  (select longest_streak from public.user_stats
   where user_id = 'f3333333-3333-3333-3333-333333333333'),
  1,
  'the reset-to-one branch keeps the stored longest streak'
);

select is(
  (select last_active_on from public.user_stats
   where user_id = 'f3333333-3333-3333-3333-333333333333'),
  (now() at time zone 'Asia/Kolkata')::date,
  'the reset-to-one branch records the current local date'
);

select is(
  current_setting('lifeos.streak_engine_write', true),
  'off',
  'the streak marker is turned off after the stats update'
);

-- A normal consecutive new-function write still advances, and a later
-- legacy-shaped write is still normalized, proving the marker does not leak.
insert into public.xp_events (user_id, source_type, source_id, amount, created_at)
values (
  'f4444444-4444-4444-4444-444444444444',
  'task',
  gen_random_uuid(),
  10,
  ((now() at time zone 'Asia/Kolkata')::date - 1)::timestamp
    at time zone 'Asia/Kolkata'
);

select private.reconcile_user_streaks('f4444444-4444-4444-4444-444444444444');

select set_config(
  'request.jwt.claims',
  '{"sub":"f4444444-4444-4444-4444-444444444444","role":"authenticated"}',
  true
);

create temporary table completion_normal_marker as
select * from public.complete_task('b0000001-0000-0000-0000-000000000002');

select is(
  (select current_streak from public.user_stats
   where user_id = 'f4444444-4444-4444-4444-444444444444'),
  2,
  'a normal new-function write advances the current streak'
);

select is(
  (select longest_streak from public.user_stats
   where user_id = 'f4444444-4444-4444-4444-444444444444'),
  2,
  'a normal new-function write raises the longest streak'
);

update public.user_stats
set total_xp = total_xp + 10,
    last_active_on = (now() at time zone 'Asia/Kolkata')::date - 3
where user_id = 'f4444444-4444-4444-4444-444444444444';

select is(
  (select current_streak from public.user_stats
   where user_id = 'f4444444-4444-4444-4444-444444444444'),
  2,
  'legacy normalization still runs after a new-function write'
);

select is(
  (select last_active_on from public.user_stats
   where user_id = 'f4444444-4444-4444-4444-444444444444'),
  (now() at time zone 'Asia/Kolkata')::date,
  'legacy normalization restores the latest ledger date after a new write'
);

-- 8. Missing user_stats row --------------------------------------------------

delete from public.user_stats
where user_id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee';

select set_config(
  'request.jwt.claims',
  '{"sub":"eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}',
  true
);

create temporary table completion_missing as
select * from public.complete_task('a0000001-0000-0000-0000-000000000006');

select is(
  (select count(*) from public.user_stats
   where user_id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee')::integer,
  1,
  'completion recreates a missing user_stats row'
);

select is(
  (select current_streak from public.user_stats
   where user_id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'),
  1,
  'a recreated stats row starts the streak at one'
);

-- 9. XP table and level formula ---------------------------------------------

select is(public.task_xp('easy'), 10, 'easy tasks are worth ten XP');

select is(public.task_xp('medium'), 25, 'medium tasks are worth twenty-five XP');

select is(public.task_xp('hard'), 50, 'hard tasks are worth fifty XP');

select is(public.task_xp('very_hard'), 100, 'very hard tasks are worth one hundred XP');

update public.user_stats
set total_xp = 490,
    level = 1,
    current_streak = 0,
    longest_streak = 0,
    last_active_on = null
where user_id = 'dddddddd-dddd-dddd-dddd-dddddddddddd';

select set_config(
  'request.jwt.claims',
  '{"sub":"dddddddd-dddd-dddd-dddd-dddddddddddd","role":"authenticated"}',
  true
);

create temporary table completion_level as
select * from public.complete_task('a0000001-0000-0000-0000-000000000007');

select is(
  (select total_xp from public.user_stats
   where user_id = 'dddddddd-dddd-dddd-dddd-dddddddddddd'),
  500,
  'completion adds the XP award to the existing total'
);

select is(
  (select level from public.user_stats
   where user_id = 'dddddddd-dddd-dddd-dddd-dddddddddddd'),
  2,
  'the existing level formula is unchanged'
);

-- 10. RLS and privilege boundaries ------------------------------------------

set local role authenticated;

select set_config(
  'request.jwt.claims',
  '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}',
  true
);

select is(
  (select count(*) from public.user_stats
   where user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')::integer,
  1,
  'a user can read their own stats'
);

select is(
  (select count(*) from public.user_stats
   where user_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc')::integer,
  0,
  'a user cannot read another user''s stats'
);

select throws_ok(
  $$update public.user_stats
    set current_streak = 99
    where user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'$$,
  '42501',
  null,
  'direct stats updates are denied to clients'
);

select throws_ok(
  $$insert into public.user_stats (user_id)
    values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  '42501',
  null,
  'direct stats inserts are denied to clients'
);

select throws_ok(
  $$select private.user_local_date(
      'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::uuid,
      now()
    )$$,
  '42501',
  null,
  'clients cannot execute the private timezone helper'
);

select throws_ok(
  $$select private.user_streak_state(
      'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::uuid
    )$$,
  '42501',
  null,
  'clients cannot execute the per-user streak helper'
);

select throws_ok(
  $$select private.normalize_legacy_streak_write()$$,
  '42501',
  null,
  'clients cannot execute the legacy write normalizer'
);

select throws_ok(
  $$select * from private.user_stats_streak_backup_20261203$$,
  '42501',
  null,
  'clients cannot read the streak backup'
);

reset role;

-- Anonymous clients have no write or command access and cannot reach the
-- private schema. Read access to public.user_stats remains governed by RLS;
-- these checks assert the write and command boundary. Use privilege catalog
-- checks so the assertions do not depend on pgTAP being executable by anon.
select is(
  has_function_privilege(
    'anon',
    'public.complete_task(uuid)',
    'execute'
  ),
  false,
  'anonymous clients cannot execute complete_task'
);

select is(
  has_table_privilege(
    'anon',
    'public.user_stats',
    'insert,update,delete'
  ),
  false,
  'anonymous clients cannot write user_stats'
);

select is(
  has_function_privilege(
    'anon',
    'private.user_streak_state(uuid)',
    'execute'
  ),
  false,
  'anonymous clients cannot execute private streak helpers'
);

select is(
  has_table_privilege(
    'anon',
    'private.user_stats_streak_backup_20261203',
    'select'
  ),
  false,
  'anonymous clients cannot read the streak backup'
);

-- 11. Historical backfill ----------------------------------------------------

with base as (
  select (now() at time zone 'Asia/Kolkata')::date as today
),
events as (
  select '33333333-3333-3333-3333-333333333333'::uuid as user_id,
         today - 10 as local_date
  from base
  union all
  select '33333333-3333-3333-3333-333333333333'::uuid, today - 9
  from base
  union all
  select '33333333-3333-3333-3333-333333333333'::uuid, today - 8
  from base
  union all
  select '33333333-3333-3333-3333-333333333333'::uuid, today - 8
  from base
  union all
  select '44444444-4444-4444-4444-444444444444'::uuid, today - 10
  from base
  union all
  select '44444444-4444-4444-4444-444444444444'::uuid, today - 9
  from base
  union all
  select '44444444-4444-4444-4444-444444444444'::uuid, today - 7
  from base
  union all
  select '88888888-8888-8888-8888-888888888888'::uuid, today - 1
  from base
)
insert into public.xp_events (user_id, source_type, source_id, amount, created_at)
select
  e.user_id,
  'task',
  gen_random_uuid(),
  10,
  e.local_date::timestamp at time zone 'Asia/Kolkata'
from events e;

update public.user_stats
set current_streak = 7,
    longest_streak = 9,
    last_active_on = '2020-01-01'
where user_id = '55555555-5555-5555-5555-555555555555';

delete from public.user_stats
where user_id = '88888888-8888-8888-8888-888888888888';

select private.reconcile_user_streaks('33333333-3333-3333-3333-333333333333');
select private.reconcile_user_streaks('44444444-4444-4444-4444-444444444444');
select private.reconcile_user_streaks('55555555-5555-5555-5555-555555555555');
select private.reconcile_user_streaks('88888888-8888-8888-8888-888888888888');

select is(
  (select current_streak from public.user_stats
   where user_id = '33333333-3333-3333-3333-333333333333'),
  3,
  'backfill counts consecutive local days once each'
);

select is(
  (select longest_streak from public.user_stats
   where user_id = '33333333-3333-3333-3333-333333333333'),
  3,
  'backfill records the longest run'
);

select is(
  (select last_active_on from public.user_stats
   where user_id = '33333333-3333-3333-3333-333333333333'),
  (now() at time zone 'Asia/Kolkata')::date - 8,
  'backfill records the latest local activity date'
);

select is(
  (select current_streak from public.user_stats
   where user_id = '44444444-4444-4444-4444-444444444444'),
  1,
  'backfill resets the current streak after a gap'
);

select is(
  (select longest_streak from public.user_stats
   where user_id = '44444444-4444-4444-4444-444444444444'),
  2,
  'backfill keeps the longest run across a gap'
);

select is(
  (select last_active_on from public.user_stats
   where user_id = '44444444-4444-4444-4444-444444444444'),
  (now() at time zone 'Asia/Kolkata')::date - 7,
  'backfill records the latest date after a gap'
);

select is(
  (select current_streak from public.user_stats
   where user_id = '55555555-5555-5555-5555-555555555555'),
  7,
  'users without ledger rows keep their current streak'
);

select is(
  (select longest_streak from public.user_stats
   where user_id = '55555555-5555-5555-5555-555555555555'),
  9,
  'users without ledger rows keep their longest streak'
);

select is(
  (select last_active_on from public.user_stats
   where user_id = '55555555-5555-5555-5555-555555555555'),
  '2020-01-01'::date,
  'users without ledger rows keep their activity date'
);

select is(
  (select current_streak from public.user_stats
   where user_id = '88888888-8888-8888-8888-888888888888'),
  1,
  'backfill recreates a missing stats row from the ledger'
);

select is(
  (select longest_streak from public.user_stats
   where user_id = '88888888-8888-8888-8888-888888888888'),
  1,
  'backfill records the longest run for a recreated row'
);

select is(
  (select last_active_on from public.user_stats
   where user_id = '88888888-8888-8888-8888-888888888888'),
  (now() at time zone 'Asia/Kolkata')::date - 1,
  'backfill records the latest local date for a recreated row'
);

-- Reconciliation is streak-only. A recreated row keeps the user_stats defaults
-- for total_xp, level and coins; it does not rebuild them from the ledger.

with base as (
  select (((now() at time zone 'UTC')::date - 10)::timestamp at time zone 'UTC') as d10
),
events as (
  select '66666666-6666-6666-6666-666666666666'::uuid as user_id,
         d10 + interval '18 hours 30 minutes' as ts
  from base
  union all
  select '66666666-6666-6666-6666-666666666666'::uuid,
         d10 + interval '34 hours'
  from base
  union all
  select '77777777-7777-7777-7777-777777777777'::uuid,
         d10 + interval '18 hours 30 minutes'
  from base
  union all
  select '77777777-7777-7777-7777-777777777777'::uuid,
         d10 + interval '34 hours'
  from base
)
insert into public.xp_events (user_id, source_type, source_id, amount, created_at)
select user_id, 'task', gen_random_uuid(), 10, ts
from events;

select private.reconcile_user_streaks('66666666-6666-6666-6666-666666666666');
select private.reconcile_user_streaks('77777777-7777-7777-7777-777777777777');

select is(
  (select current_streak from public.user_stats
   where user_id = '66666666-6666-6666-6666-666666666666'),
  1,
  'backfill groups both instants into one Kolkata local day'
);

select is(
  (select current_streak from public.user_stats
   where user_id = '77777777-7777-7777-7777-777777777777'),
  2,
  'backfill sees two consecutive Los Angeles local days'
);

select is(
  (select count(*) from public.user_stats
   where user_id = '88888888-8888-8888-8888-888888888888')::integer,
  1,
  'backfill leaves the recreated stats row in place'
);

-- 11b. Ledger-consistent completion transitions ------------------------------
-- These users have genuine historical ledger rows with controlled timestamps.
-- Reconciliation seeds user_stats from the ledger, complete_task() advances the
-- streak, and the ledger-derived state must agree before and after a second
-- reconciliation.

insert into public.xp_events (user_id, source_type, source_id, amount, created_at)
values
  (
    'f5555555-5555-5555-5555-555555555555',
    'task',
    gen_random_uuid(),
    10,
    ((now() at time zone 'Asia/Kolkata')::date - 2)::timestamp
      at time zone 'Asia/Kolkata'
  ),
  (
    'f5555555-5555-5555-5555-555555555555',
    'task',
    gen_random_uuid(),
    10,
    ((now() at time zone 'Asia/Kolkata')::date - 1)::timestamp
      at time zone 'Asia/Kolkata'
  ),
  (
    'f6666666-6666-6666-6666-666666666666',
    'task',
    gen_random_uuid(),
    10,
    ((now() at time zone 'Asia/Kolkata')::date - 6)::timestamp
      at time zone 'Asia/Kolkata'
  ),
  (
    'f6666666-6666-6666-6666-666666666666',
    'task',
    gen_random_uuid(),
    10,
    ((now() at time zone 'Asia/Kolkata')::date - 5)::timestamp
      at time zone 'Asia/Kolkata'
  ),
  (
    'f6666666-6666-6666-6666-666666666666',
    'task',
    gen_random_uuid(),
    10,
    ((now() at time zone 'Asia/Kolkata')::date - 4)::timestamp
      at time zone 'Asia/Kolkata'
  );

select private.reconcile_user_streaks('f5555555-5555-5555-5555-555555555555');
select private.reconcile_user_streaks('f6666666-6666-6666-6666-666666666666');

select is(
  (select current_streak from public.user_stats
   where user_id = 'f5555555-5555-5555-5555-555555555555'),
  2,
  'ledger seed gives the consecutive user a two-day current streak'
);

select is(
  (select longest_streak from public.user_stats
   where user_id = 'f5555555-5555-5555-5555-555555555555'),
  2,
  'ledger seed gives the consecutive user a two-day longest streak'
);

select is(
  (select last_active_on from public.user_stats
   where user_id = 'f5555555-5555-5555-5555-555555555555'),
  (now() at time zone 'Asia/Kolkata')::date - 1,
  'ledger seed records yesterday as the consecutive user activity date'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"f5555555-5555-5555-5555-555555555555","role":"authenticated"}',
  true
);

create temporary table completion_ledger_consecutive as
select * from public.complete_task('b0000001-0000-0000-0000-000000000003');

select is(
  (select current_streak from public.user_stats
   where user_id = 'f5555555-5555-5555-5555-555555555555'),
  3,
  'complete_task advances a ledger-backed consecutive streak'
);

select is(
  (select longest_streak from public.user_stats
   where user_id = 'f5555555-5555-5555-5555-555555555555'),
  3,
  'complete_task raises a ledger-backed longest streak'
);

select is(
  (select current_streak
   from private.user_streak_state('f5555555-5555-5555-5555-555555555555')),
  3,
  'the ledger state agrees with the consecutive current streak'
);

select is(
  (select longest_streak
   from private.user_streak_state('f5555555-5555-5555-5555-555555555555')),
  3,
  'the ledger state agrees with the consecutive longest streak'
);

select private.reconcile_user_streaks('f5555555-5555-5555-5555-555555555555');

select is(
  (select current_streak from public.user_stats
   where user_id = 'f5555555-5555-5555-5555-555555555555'),
  3,
  'reconciliation is idempotent for the consecutive streak'
);

select is(
  (select longest_streak from public.user_stats
   where user_id = 'f5555555-5555-5555-5555-555555555555'),
  3,
  'reconciliation keeps the consecutive longest streak'
);

select is(
  (select current_streak from public.user_stats
   where user_id = 'f6666666-6666-6666-6666-666666666666'),
  3,
  'ledger seed gives the missed-day user a three-day current streak'
);

select is(
  (select longest_streak from public.user_stats
   where user_id = 'f6666666-6666-6666-6666-666666666666'),
  3,
  'ledger seed gives the missed-day user a three-day longest streak'
);

select is(
  (select last_active_on from public.user_stats
   where user_id = 'f6666666-6666-6666-6666-666666666666'),
  (now() at time zone 'Asia/Kolkata')::date - 4,
  'ledger seed records the missed-day user activity date'
);

select set_config(
  'request.jwt.claims',
  '{"sub":"f6666666-6666-6666-6666-666666666666","role":"authenticated"}',
  true
);

create temporary table completion_ledger_missed as
select * from public.complete_task('b0000001-0000-0000-0000-000000000004');

select is(
  (select current_streak from public.user_stats
   where user_id = 'f6666666-6666-6666-6666-666666666666'),
  1,
  'complete_task resets a ledger-backed streak after a missed day'
);

select is(
  (select longest_streak from public.user_stats
   where user_id = 'f6666666-6666-6666-6666-666666666666'),
  3,
  'complete_task preserves the ledger-backed longest streak on reset'
);

select is(
  (select current_streak
   from private.user_streak_state('f6666666-6666-6666-6666-666666666666')),
  1,
  'the ledger state agrees with the reset current streak'
);

select is(
  (select longest_streak
   from private.user_streak_state('f6666666-6666-6666-6666-666666666666')),
  3,
  'the ledger state agrees with the preserved longest streak'
);

select private.reconcile_user_streaks('f6666666-6666-6666-6666-666666666666');

select is(
  (select current_streak from public.user_stats
   where user_id = 'f6666666-6666-6666-6666-666666666666'),
  1,
  'reconciliation is idempotent for the reset current streak'
);

select is(
  (select longest_streak from public.user_stats
   where user_id = 'f6666666-6666-6666-6666-666666666666'),
  3,
  'reconciliation keeps the preserved longest streak'
);

-- 12. Rollback safety --------------------------------------------------------
-- Simulate a pre-migration backup row, then verify that the rollback restores
-- only streak fields and leaves XP, level, coins and newer rows untouched.

insert into private.user_stats_streak_backup_20261203 (
  user_id,
  total_xp,
  level,
  coins,
  current_streak,
  longest_streak,
  last_active_on,
  updated_at,
  backed_up_at
)
values (
  '99999999-9999-9999-9999-999999999999',
  0,
  1,
  0,
  3,
  5,
  '2026-01-01',
  now(),
  now()
)
on conflict (user_id) do nothing;

update public.user_stats
set total_xp = 250,
    level = 1,
    coins = 7,
    current_streak = 99,
    longest_streak = 99,
    last_active_on = '2026-06-01'
where user_id = '99999999-9999-9999-9999-999999999999';

update public.user_stats
set total_xp = 100,
    level = 1,
    coins = 2,
    current_streak = 4,
    longest_streak = 4,
    last_active_on = '2026-05-01'
where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

update public.user_stats s
set current_streak = b.current_streak,
    longest_streak = b.longest_streak,
    last_active_on = b.last_active_on
from private.user_stats_streak_backup_20261203 b
where s.user_id = b.user_id;

select is(
  (select current_streak from public.user_stats
   where user_id = '99999999-9999-9999-9999-999999999999'),
  3,
  'rollback restores current_streak'
);

select is(
  (select longest_streak from public.user_stats
   where user_id = '99999999-9999-9999-9999-999999999999'),
  5,
  'rollback restores longest_streak'
);

select is(
  (select last_active_on from public.user_stats
   where user_id = '99999999-9999-9999-9999-999999999999'),
  '2026-01-01'::date,
  'rollback restores last_active_on'
);

select is(
  (select total_xp from public.user_stats
   where user_id = '99999999-9999-9999-9999-999999999999'),
  250,
  'rollback never overwrites total_xp'
);

select is(
  (select level from public.user_stats
   where user_id = '99999999-9999-9999-9999-999999999999'),
  1,
  'rollback never overwrites level'
);

select is(
  (select coins from public.user_stats
   where user_id = '99999999-9999-9999-9999-999999999999'),
  7,
  'rollback never overwrites coins'
);

select is(
  (select count(*) from public.user_stats
   where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')::integer,
  1,
  'rollback never deletes rows created after the migration'
);

select is(
  (select current_streak from public.user_stats
   where user_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  4,
  'rollback leaves rows created after the migration untouched'
);

select * from finish();

rollback;
