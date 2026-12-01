# 0003 — Vite SPA instead of a server-rendered framework

- **Status:** Accepted
- **Date:** 2026-11-27

## Context

LIFEOS is a private, authenticated application. Its value is behind a login; public SEO is not a
requirement. The interface is heavily interactive and includes a persistent Three.js canvas.

## Decision

Build a single-page application with Vite, React and TypeScript, deployed as static assets behind
a CDN. Use React Router in data mode for routing and lazy loading.

If a public marketing site is needed later, build it separately (Astro or static pages) rather
than forcing the app into a server-rendered framework.

## Alternatives

- **Next.js:** excellent for SEO and server components, but adds a server runtime, hydration
  constraints around WebGL and unnecessary complexity for a private dashboard.
- **Remix:** strong data loading, but the app's data layer is Supabase + TanStack Query.

## Consequences

- Simple, cheap static hosting with preview deployments.
- Route-level code splitting is explicit and predictable.
- Auth redirects and deep links need SPA rewrites on the host.
- Social previews for public pages require a separate marketing site.
