# 0002 — Supabase-only backend with Edge Functions

- **Status:** Accepted
- **Date:** 2026-11-27

## Context

LIFEOS needs authentication, a relational database, realtime updates, file storage, scheduled jobs
and a secure server boundary for Gemini. A solo/small team should not operate a separate API
service unless it buys something concrete.

## Decision

Use Supabase as the backend:

- Postgres for all persistent data.
- Supabase Auth for identity and sessions.
- PostgREST for typed CRUD, protected by Row Level Security.
- Realtime for cross-device updates.
- Storage for avatars, journal media and study files.
- Deno Edge Functions for the Gemini proxy, embeddings, insights, exports and reminders.
- `pg_cron` + `pg_net` for scheduled work.

Complex or cross-cutting writes use Postgres command functions (RPC) so the entity update,
activity event and XP award happen atomically.

## Alternatives

- **Separate Node/Hono API + Prisma:** more control, but duplicates auth, adds hosting, secrets and
  latency, and creates two sources of truth for authorization.
- **Firebase:** weaker relational modelling for goals, budgets and analytics.
- **Custom Postgres + Express:** maximum control, highest operational burden.

## Consequences

- One platform, one bill, one deployment model.
- RLS must be treated as production code and tested per table.
- Vendor lock-in is mitigated by standard Postgres, migrations and a repository layer.
- A separate API can be added later if payments, heavy reports or long-running workers demand it.
