# LIFEOS

An AI-powered Personal Life Operating System — tasks, habits, goals, calendar, study, finance,
focus, journal, analytics, gamification and an AI assistant in one premium 3D interface.

**Status: Phase 0 — Foundation complete.** Application modules are intentionally not implemented
yet. Their routes are registered and render a phase-aware placeholder.

---

## Stack

| Layer        | Choice                                                           |
| ------------ | ---------------------------------------------------------------- |
| UI           | React 19, TypeScript (strict), Vite 7                            |
| Styling      | Tailwind CSS v4 (CSS-first tokens), glassmorphism primitives     |
| Motion       | Framer Motion (UI), GSAP + React Three Fiber (Phase 1+)          |
| Routing      | React Router 7                                                   |
| Server state | TanStack Query 5                                                 |
| Client state | Zustand 5                                                        |
| Validation   | Zod 4                                                            |
| Backend      | Supabase: Postgres, Auth, RLS, Realtime, Storage, Edge Functions |
| Tests        | Vitest, Testing Library, Playwright                              |
| Quality      | ESLint 10, Prettier, GitHub Actions                              |

Architecture decisions live in [`docs/adr/`](docs/adr/). The system overview is in
[`docs/architecture.md`](docs/architecture.md) and the data model in
[`docs/data-model.md`](docs/data-model.md).

---

## Prerequisites

- Node.js **22+** (24 recommended; see `.nvmrc`)
- pnpm **10+** (`npm install -g pnpm` or Corepack)
- Docker Desktop — only for the local Supabase stack
- Supabase CLI — installed as a dev dependency, no global install required

---

## Quick start

```bash
pnpm install
```

Create your local environment file:

```powershell
Copy-Item .env.example .env.local
```

Then choose one backend path:

### A. Local Supabase (recommended, requires Docker)

```bash
pnpm db:start
```

The CLI prints an API URL (`http://127.0.0.1:54321`) and an anon key. Put both in `.env.local`:

```dotenv
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_ANON_KEY=<local anon key>
VITE_APP_ENV=development
VITE_ENABLE_GOOGLE_AUTH=false
```

Apply migrations and start the app:

```bash
pnpm db:reset
pnpm dev
```

### B. Hosted Supabase

Create a project, copy the Project URL and anon key into `.env.local`, then push the migrations:

```bash
pnpm exec supabase link --project-ref <your-ref>
pnpm exec supabase db push
pnpm dev
```

Open <http://127.0.0.1:5173>. If the environment is missing or invalid, the app renders a
configuration screen instead of a blank page.

---

## Scripts

| Script                      | Purpose                                    |
| --------------------------- | ------------------------------------------ |
| `pnpm dev`                  | Vite dev server                            |
| `pnpm build`                | Typecheck + production build               |
| `pnpm preview`              | Preview the production build               |
| `pnpm typecheck`            | TypeScript project build (no emit)         |
| `pnpm lint`                 | ESLint                                     |
| `pnpm lint:fix`             | ESLint with fixes                          |
| `pnpm format`               | Prettier write                             |
| `pnpm format:check`         | Prettier check (CI)                        |
| `pnpm test`                 | Vitest unit/component tests                |
| `pnpm test:watch`           | Vitest watch mode                          |
| `pnpm test:coverage`        | Coverage report                            |
| `pnpm test:e2e`             | All Playwright projects (smoke + auth)     |
| `pnpm test:e2e:smoke`       | Playwright smoke only (no Supabase needed) |
| `pnpm test:e2e:auth`        | Playwright authenticated auth suite        |
| `pnpm db:start` / `db:stop` | Local Supabase stack                       |
| `pnpm db:reset`             | Re-apply migrations + seed                 |
| `pnpm db:types`             | Regenerate `src/lib/supabase/types.gen.ts` |
| `pnpm db:lint`              | Supabase database lint                     |

---

## Project structure

```
src/
├─ app/                 # shell, router, providers, guards, module registry, pages
├─ modules/             # feature modules (Phase 2+), one folder per module
├─ components/
│  ├─ ui/               # Button, GlassPanel, Input, Badge, Spinner, StatCard...
│  ├─ layout/           # Sidebar, Topbar, MobileNav
│  └─ brand/            # Logo
├─ config/              # env validation, feature flags
├─ lib/
│  ├─ supabase/         # typed client + generated database types
│  └─ utils/            # cn(), helpers
├─ stores/              # Zustand stores
├─ styles/              # Tailwind v4 tokens, glass primitives, globals
└─ main.tsx             # env validation + lazy app bootstrap
supabase/
├─ config.jsonc
├─ migrations/          # forward-only SQL migrations
└─ seed.sql
e2e/                    # Playwright specs
docs/                   # architecture, data model, ADRs
```

---

## Phase 0 scope

- pnpm + Vite + React + TypeScript strict
- ESLint, Prettier, Vitest, Testing Library, Playwright
- Tailwind v4 design tokens and glass/neon primitives
- Supabase config, three initial migrations, RLS, new-user provisioning trigger
- Typed Supabase client and database types
- Auth/session provider, route guard, sign-in and sign-up screens
- React Router with lazy app bootstrap and error boundaries
- Typed module registry (13 modules) and responsive app shell
- Environment validation with a friendly failure screen
- CI workflow and seven ADRs

**Not included:** application modules, AI, 3D scenes, onboarding wizard, command palette.

---

## Authentication providers

Email and password is the default provider and needs no extra setup: the app calls
`supabase.auth.signInWithPassword` and `supabase.auth.signUp`, and `supabase/config.jsonc`
keeps `auth.email.enabled` on.

Google is optional and **off by default**. The login screen only renders the Google button when
`VITE_ENABLE_GOOGLE_AUTH=true`, and `signInWithGoogle()` refuses to call Supabase while the flag
is off. That prevents the raw `400 Unsupported provider: provider is not enabled` error on
projects that have not configured Google.

To enable Google:

1. **Supabase → Authentication → Providers → Google**: enable it and paste your OAuth client
   ID and secret.
2. **Google Cloud Console**: create an OAuth client. Authorized redirect URI:
   `https://<project-ref>.supabase.co/auth/v1/callback`.
3. **Supabase → Authentication → URL Configuration**: set **Site URL** to your app origin
   (for example `http://127.0.0.1:5173`) and add these to _Redirect URLs_:
   - `http://127.0.0.1:5173/auth/callback`
   - `http://127.0.0.1:5173/reset-password`
   - `http://127.0.0.1:5173/**` (covers nested routes)

   The CLI config already allow-lists the local URLs.

4. Set `VITE_ENABLE_GOOGLE_AUTH=true` in `.env.local` and reload.

If the flag is on but the provider is still disabled, the login screen shows an actionable
message instead of the raw Supabase error. Credentials never live in the repo: the app only
reads the public anon/publishable key, and OAuth secrets stay in Supabase.

### Email links and redirects

All auth emails return through `/auth/callback`, which exchanges the credentials and then
redirects to a safe internal `next` path (default `/dashboard`):

| Flow                | Request                 | `redirectTo`                          |
| ------------------- | ----------------------- | ------------------------------------- |
| Signup              | `signUp`                | `/auth/callback?next=/dashboard`      |
| Resend confirmation | `resend`                | `/auth/callback?next=/dashboard`      |
| Password recovery   | `resetPasswordForEmail` | `/auth/callback?next=/reset-password` |
| Google OAuth        | `signInWithOAuth`       | `/auth/callback?next=/dashboard`      |

The URL is built from `window.location.origin`, so dev, preview and production work without a
hard-coded host. The callback accepts three Supabase response shapes:

- `token_hash` + `type` → `verifyOtp` (recommended; works across browsers)
- `?code=` → `exchangeCodeForSession` (PKCE)
- `#access_token=…` → `setSession` (implicit)

To make confirmation links work when the email is opened on another device, point the email
templates at the token hash instead of the default confirmation URL:

```html
{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email&next=/dashboard
```

For recovery, use `type=recovery&next=/reset-password`. The default `{{ .ConfirmationURL }}`
still works when the link is opened in the browser that requested it.

`next` is validated by `getSafeNextPath`, so only internal paths are accepted; external URLs
fall back to `/dashboard`.

## Database notes

- Every table has RLS enabled. `user_id` is denormalized for simple, fast policies.
- `handle_new_user` provisions `profiles`, `user_settings` and `user_stats` on signup.
- Migrations are forward-only. Never edit an applied migration.
- `src/lib/supabase/types.gen.ts` mirrors the Phase 0 schema. Docker was unavailable in the
  initial environment, so the file was authored to match the migrations. Regenerate it with
  `pnpm db:types` once Docker or a linked project is available; CI should eventually fail on drift.

## Planning module

`/planning` is the first implemented domain module. Plans live in `plans` and their tasks or
activities live in `plan_items`, both protected by row level security. Apply
`supabase/migrations/20261201000001_planning.sql` before using the feature against a real project,
then regenerate the database types.

---

## Testing

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

Playwright uses `.env.test` (public local demo values) and starts the Vite dev server on port 4173. Unit tests cover the design primitives, environment validation and the module registry.

### Authenticated E2E

```bash
pnpm db:start
pnpm db:reset
pnpm test:e2e:auth
```

The authenticated suite targets the dedicated local server on `http://127.0.0.1:4173` and a disposable local Supabase stack. It creates one user per worker through the public anon API, signs in through the real UI, and stores the resulting browser session under `e2e/.auth/`.

- `e2e/.auth/` holds real session tokens. It is git-ignored and must never be committed, uploaded as a CI artifact, or copied out of the machine.
- `pnpm test:e2e:smoke` runs without Docker or Supabase and is the local baseline where the database cannot run.
- Authenticated runs are destructive only to the disposable local stack; `pnpm db:reset` clears generated users.
- `chromium-auth` runs with a single worker and disables trace, video, and screenshots so tokens cannot leak into reports.

CI runs the same suite from `.github/workflows/e2e-auth.yml`; that workflow is the authenticated acceptance path.

---

## Roadmap

| Phase | Scope                                                  |
| ----- | ------------------------------------------------------ |
| 0     | Foundation (this phase)                                |
| 1     | Auth polish, onboarding, settings, command palette     |
| 2     | Tasks, habits, real dashboard, command RPCs, XP events |
| 3     | Goals, calendar, journal                               |
| 4     | Analytics, gamification, AI chat — **MVP launch**      |
| 5     | Study center, focus mode                               |
| 6     | Finance manager                                        |
| 7     | Achievements, quests, AI RAG and insights              |
| 8     | 3D scenes, motion and responsive polish                |
| 9     | Hardening, performance, security, launch               |

See [`docs/adr/0006-mvp-first-delivery.md`](docs/adr/0006-mvp-first-delivery.md) for the scope
rationale.

---

## License

Private project. All rights reserved.
