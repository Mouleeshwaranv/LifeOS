# 0007 — Pin the stable toolchain

- **Status:** Accepted
- **Date:** 2026-11-27

## Context

The initial install resolved TypeScript 7, Vite 8 and jsdom 31. TypeScript 7 is outside the peer
range of `typescript-eslint` 8, and Vite 8's Rolldown native binding was blocked by an Application
Control policy on the development machine. Both prevented linting and builds.

## Decision

Pin a known-compatible toolchain in `package.json` and the lockfile:

- TypeScript **5.9.x** (supported by typescript-eslint).
- Vite **7.x** with `@vitejs/plugin-react` 5.x (esbuild/Rollup pipeline).
- jsdom **30.x** for the current Node 24.13 runtime.

Upgrade only after the replacement passes typecheck, lint, unit tests, build and E2E on the target
machines.

## Consequences

- Reproducible installs and CI.
- Slightly older tooling than the absolute latest.
- Upgrades become deliberate, tested changes rather than automatic drift.
