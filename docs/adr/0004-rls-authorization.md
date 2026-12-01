# 0004 — Row Level Security is the authorization boundary

- **Status:** Accepted
- **Date:** 2026-11-27

## Context

The browser holds a Supabase anon key and a user JWT. Any client-side check can be bypassed by
calling the API directly. Authorization must therefore live where the data lives.

## Decision

- Enable RLS on every table in `public`.
- Default deny; add explicit policies per operation.
- Every user-owned table carries `user_id` (denormalized for simple, fast policies).
- Policies use `user_id = (select auth.uid())`.
- Child tables use composite foreign keys `(parent_id, user_id)` so a row can never reference
  another user's parent.
- Global reference tables (`achievements`, `quests` later) are readable by authenticated users and
  writable only by the service role.
- Edge Functions use the caller's JWT for data access; the service role is reserved for cron and
  admin tasks.
- Every table gets a pgTAP test proving user A cannot read or write user B's rows.

## Consequences

- Security is enforced even if the UI is compromised.
- Policies become production code and need review and tests.
- Denormalizing `user_id` costs a column per table but keeps policies fast and simple.
- Cross-user features (sharing, accountability partners) require new, explicit policies.
