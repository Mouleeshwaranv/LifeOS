# 0006 — MVP-first delivery

- **Status:** Accepted
- **Date:** 2026-11-27

## Context

Twelve modules, AI, gamification and a 3D interface cannot be built to a high standard in one
pass. Shipping everything at once delays feedback and increases the chance of building the wrong
thing.

## Decision

Ship in two tiers:

**MVP (~10–12 weeks):** foundation, auth, onboarding, shell, tasks, habits, goals, calendar,
journal, basic analytics, XP/levels/streaks, AI chat (read tools + create task), hero 3D,
responsive, deployed.

**V1 (~+9–11 weeks):** study, finance, focus, achievements/quests, AI RAG and insights,
per-module scenes, PWA, full test suite.

**V2:** calendar sync, push notifications, shared goals, mobile wrapper, advanced reports.

Each phase has explicit exit criteria. A module is not "done" until its RLS tests, unit tests and
critical E2E journey pass.

## Consequences

- Earlier real usage and feedback.
- Some modules are visible as placeholders for longer.
- The module registry and shared data model must be designed for later additions, which is why
  they exist in Phase 0.
