# 0001 — Record architecture decisions

- **Status:** Accepted
- **Date:** 2026-11-27

## Context

LIFEOS has twelve modules, a 3D interface, an AI assistant and a Supabase backend. Decisions made
in Phase 0 will be expensive to reverse later. The team is small and the project must remain
maintainable.

## Decision

Record every significant architectural decision as a numbered ADR in `docs/adr/`. An ADR states
the context, the decision, alternatives considered and consequences. Superseded ADRs are kept and
marked as such rather than deleted.

## Consequences

- New contributors can understand _why_, not just _what_.
- Reversing a decision requires a new ADR, which keeps history honest.
- Small overhead per decision, paid once.

## Template

```
# NNNN — Title
Status: Proposed | Accepted | Superseded
Context
Decision
Alternatives
Consequences
```
