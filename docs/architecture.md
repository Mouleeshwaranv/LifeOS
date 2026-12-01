# LIFEOS Architecture

## System shape

LIFEOS is a private SPA/PWA backed by Supabase. The browser holds only the public anon key and the
signed-in user's JWT. Gemini is never called from the browser; an Edge Function proxies it.

```
Browser (React 19 + Vite)
├─ DOM UI (Tailwind v4, Framer Motion)
├─ Persistent R3F canvas (Phase 1+)
├─ TanStack Query (server cache, optimistic updates)
└─ Zustand (UI, shell, scene state)
        │ HTTPS + JWT
        ▼
Supabase
├─ Auth (sessions, OAuth, MFA)
├─ PostgREST + Row Level Security
├─ Realtime
├─ Storage
├─ Edge Functions (AI proxy, embeddings, insights, exports)
├─ pg_cron + pg_net
└─ PostgreSQL + pgvector
```

## Frontend

### Layers

1. **App shell** — providers, router, guards, responsive navigation.
2. **Route module** — a lazy page composed from module components.
3. **Module API** — typed query/mutation functions; the only place that calls Supabase.
4. **Shared UI** — design primitives and layout components.
5. **Library** — env, Supabase client, validation, dates, money, motion.

Components never call Supabase directly. Each module owns its query keys, optimistic mutations
and error mapping.

### Module registry

`src/app/module-registry.ts` is the single source of truth for:

- navigation groups and order
- routes and icons
- delivery phase and status
- mobile primary items
- future dashboard widgets, command-palette actions and AI tool metadata

Adding a module means adding one registry entry and one module folder. The router, sidebar, mobile
sheet and dashboard roadmap all derive from the registry.

### State

- **Server state:** TanStack Query. Stale times: 30s for lists, longer for reference data.
- **Client state:** Zustand for shell/scene UI; React state for local form state.
- **Forms:** React Hook Form + Zod (Phase 1+), with the same schemas reused server-side.
- **Realtime:** one user-scoped channel with debounced invalidation.

### Bootstrap and failure modes

`src/main.tsx` validates public environment variables before importing the app. On failure it
renders `ConfigErrorPage` with exact remediation steps. On success it lazily imports `App`, which
keeps the initial chunk small and puts all provider/router code behind one dynamic import.

Route errors are caught by `RouteErrorPage`; unknown routes render `NotFoundPage`.

## Backend

### Access patterns

1. **Simple CRUD** → PostgREST with RLS.
2. **Cross-cutting writes** → Postgres command RPCs that update the entity, emit an activity
   event and award XP atomically (Phase 2+).

### Edge Functions (Phase 4+)

| Function                            | Purpose                                         |
| ----------------------------------- | ----------------------------------------------- |
| `ai-chat`                           | Streaming Gemini chat with validated tool calls |
| `ai-embed`                          | Chunk and embed journal/goal content            |
| `ai-insights`                       | Daily brief and weekly review                   |
| `send-reminders`                    | Email/push reminders                            |
| `export-account` / `delete-account` | Privacy operations                              |

Edge Functions verify the caller with `auth.getUser()` and use the caller's JWT for data access so
RLS applies. The service role is reserved for cron and admin work.

### Scheduled jobs (Phase 2+)

Daily metrics rollup, streak evaluation, quest generation, achievement scan, weekly insight,
reminder dispatch and cleanup.

## Security

- RLS is the authorization boundary; UI checks are cosmetic.
- Composite foreign keys prevent cross-user parent references.
- `audit_log` is service-role only.
- The Gemini key lives in Supabase secrets, never in `VITE_*`.
- AI write tools require user confirmation; no raw SQL execution.
- Strict CSP, sanitized rich text and short-lived tokens are enforced as features land.

## 3D and motion (Phase 1+)

One persistent canvas, five full scenes plus a shared ambient scene, quality tiers, lazy loading,
static fallback and reduced-motion support. GSAP owns scene timelines; Framer Motion owns DOM
transitions. See ADR 0005.

## Related documents

- [Data model](data-model.md)
- [ADR 0002 — Supabase-only backend](adr/0002-supabase-only-backend.md)
- [ADR 0003 — Vite SPA](adr/0003-vite-spa.md)
- [ADR 0004 — RLS authorization](adr/0004-rls-authorization.md)
- [ADR 0005 — 3D strategy](adr/0005-3d-scene-strategy.md)
- [ADR 0006 — MVP-first delivery](adr/0006-mvp-first-delivery.md)
