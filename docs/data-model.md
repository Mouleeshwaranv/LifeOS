# LIFEOS Data Model

## Conventions

- `snake_case`, plural table names.
- UUID primary keys; `bigint identity` for append-only logs.
- `timestamptz` in UTC; `date` for user-local day buckets (habits, journal, finance).
- `user_id` on every user-owned table for fast, simple RLS.
- `created_at` / `updated_at`; `updated_at` maintained by `public.set_updated_at()`.
- Soft delete only for user-authored content (`deleted_at`); financial rows use `voided_at`.
- Money as `numeric(14,2)` + ISO currency code.
- Composite foreign keys `(parent_id, user_id)` to prevent cross-user references.

## Phase 0 tables

### `profiles`

| Column                     | Type        | Notes                                                     |
| -------------------------- | ----------- | --------------------------------------------------------- |
| `id`                       | uuid PK     | FK → `auth.users(id)`, cascade delete                     |
| `username`                 | text        | 3–32 alphanumeric/underscore; unique on `lower(username)` |
| `display_name`             | text        | defaults to `''`                                          |
| `avatar_url`               | text        | nullable                                                  |
| `timezone`                 | text        | IANA, default `Asia/Kolkata`                              |
| `locale`                   | text        | default `en`                                              |
| `onboarded_at`             | timestamptz | null until onboarding completes                           |
| `ai_opt_in`                | boolean     | default `false`                                           |
| `created_at`, `updated_at` | timestamptz |                                                           |

### `user_settings`

| Column                     | Type        | Notes                   |
| -------------------------- | ----------- | ----------------------- |
| `user_id`                  | uuid PK     | FK → `profiles(id)`     |
| `week_starts_on`           | smallint    | 0–6, default 1 (Monday) |
| `day_start_time`           | time        | default `06:00`         |
| `focus_default_minutes`    | integer     | 5–180, default 25       |
| `currency`                 | char(3)     | default `INR`           |
| `notification_prefs`       | jsonb       | default `{}`            |
| `privacy_prefs`            | jsonb       | default `{}`            |
| `created_at`, `updated_at` | timestamptz |                         |

### `user_stats`

| Column           | Type        | Notes               |
| ---------------- | ----------- | ------------------- |
| `user_id`        | uuid PK     | FK → `profiles(id)` |
| `total_xp`       | integer     | ≥ 0                 |
| `level`          | integer     | ≥ 1                 |
| `coins`          | integer     | ≥ 0                 |
| `current_streak` | integer     | ≥ 0                 |
| `longest_streak` | integer     | ≥ 0                 |
| `last_active_on` | date        | nullable            |
| `updated_at`     | timestamptz |                     |

### `notifications`

| Column          | Type        | Notes                      |
| --------------- | ----------- | -------------------------- |
| `id`            | uuid PK     |                            |
| `user_id`       | uuid        | FK → `profiles(id)`        |
| `kind`          | text        | e.g. `reminder`, `insight` |
| `title`, `body` | text        |                            |
| `data`          | jsonb       | deep-link payload          |
| `read_at`       | timestamptz | null = unread              |
| `created_at`    | timestamptz |                            |

Indexes: `(user_id, created_at desc)`; partial `(user_id) where read_at is null`.

### `audit_log`

| Column                     | Type               | Notes                                  |
| -------------------------- | ------------------ | -------------------------------------- |
| `id`                       | bigint identity PK |                                        |
| `user_id`                  | uuid               | nullable, FK → `profiles(id)` set null |
| `action`                   | text               | e.g. `account.export`                  |
| `entity_type`, `entity_id` | text, uuid         | optional                               |
| `ip`, `user_agent`         | inet, text         | optional                               |
| `metadata`                 | jsonb              |                                        |
| `created_at`               | timestamptz        |                                        |

No client access. Service role only.

## Phase 2 tables

### `plans`

| Column                     | Type        | Notes                                              |
| -------------------------- | ----------- | -------------------------------------------------- |
| `id`                       | uuid PK     |                                                    |
| `user_id`                  | uuid        | FK → `profiles(id)`, cascade delete                |
| `title`                    | text        | 1–120 characters after trim                        |
| `description`              | text        | default `''`, ≤ 2000 characters                    |
| `cadence`                  | text        | `daily`, `weekly`, `monthly`                       |
| `status`                   | text        | `planned`, `in_progress`, `completed`, `cancelled` |
| `priority`                 | text        | `low`, `medium`, `high`                            |
| `starts_on`                | date        | user-local start day                               |
| `due_on`                   | date        | must be on or after `starts_on`                    |
| `created_at`, `updated_at` | timestamptz |                                                    |

Unique `(id, user_id)` so child rows can use a composite foreign key.

### `plan_items`

| Column                     | Type        | Notes                                        |
| -------------------------- | ----------- | -------------------------------------------- |
| `id`                       | uuid PK     |                                              |
| `plan_id`, `user_id`       | uuid        | composite FK → `plans(id, user_id)`, cascade |
| `title`                    | text        | 1–160 characters after trim                  |
| `description`              | text        | default `''`, ≤ 1000 characters              |
| `kind`                     | text        | `task`, `activity`                           |
| `status`                   | text        | same four statuses as `plans`                |
| `priority`                 | text        | `low`, `medium`, `high`                      |
| `due_on`                   | date        | nullable optional deadline                   |
| `position`                 | integer     | ≥ 0, display order                           |
| `created_at`, `updated_at` | timestamptz |                                              |

Planning is the first implemented domain module. Plans are a container for activities and do not
replace the future Tasks, Goals or Calendar modules; `plan_items` can later gain a nullable
`task_id`. Plans are hard-deleted with their items by design (no `deleted_at`).

## Relationships

| Parent → Child                             | Cardinality | Delete   |
| ------------------------------------------ | ----------- | -------- |
| `auth.users` → `profiles`                  | 1:1         | cascade  |
| `profiles` → `user_settings`, `user_stats` | 1:1         | cascade  |
| `profiles` → `notifications`               | 1:N         | cascade  |
| `profiles` → `audit_log`                   | 1:N         | set null |
| `profiles` → `plans`                       | 1:N         | cascade  |
| `plans` → `plan_items`                     | 1:N         | cascade  |

Future module tables (tasks, habits, goals, calendar, study, finance, focus, journal, analytics,
gamification, AI) follow the same pattern and are introduced with their phases. See the roadmap in
the README.

## RLS summary

| Table           | Select | Insert       | Update       | Delete       |
| --------------- | ------ | ------------ | ------------ | ------------ |
| `profiles`      | own    | trigger only | own          | cascade only |
| `user_settings` | own    | own          | own          | own          |
| `user_stats`    | own    | trigger only | server only  | cascade only |
| `notifications` | own    | server only  | own          | own          |
| `plans`         | own    | own          | own          | own          |
| `plan_items`    | own    | own          | own          | own          |
| `audit_log`     | none   | service role | service role | service role |

All policies use `user_id = (select auth.uid())` (or `id = auth.uid()` for `profiles`).

## New-user provisioning

`public.handle_new_user()` is a `security definer` trigger on `auth.users` that creates the
profile, settings and stats rows. If a requested username collides, it falls back to a generated
`user_<id-prefix>` name. The function pins `search_path = ''` and uses fully qualified names.

## Regenerating types

```bash
pnpm db:types
```

This writes `src/lib/supabase/types.gen.ts` from the local database. The checked-in file currently
mirrors the Phase 0 migrations; regenerate it once the local stack (Docker) or a linked project is
available.
