# 0005 — 3D scene strategy: hero plus five key scenes

- **Status:** Accepted
- **Date:** 2026-11-27

## Context

A premium futuristic interface is a core product requirement, but twelve unique 3D scenes create a
large asset budget, long load times and poor performance on mid-range phones. The 3D layer must
never block the functional UI.

## Decision

- One persistent React Three Fiber canvas behind the DOM UI.
- Full scenes for **Dashboard, Focus, Assistant, Goals and Journal**.
- A shared **Ambient** scene with route-specific colour grading for the remaining modules.
- DOM glass panels carry most of the interface; 3D is atmosphere plus a few interactions.
- Quality tiers (`low`, `medium`, `high`) derived from device capability.
- Lazy-load scenes, preload the next one on idle, pause rendering when the tab is hidden.
- Provide a static CSS/SVG fallback for no WebGL, reduced motion and low-power devices.

## Alternatives

- **Twelve bespoke scenes:** highest visual impact, highest cost and risk.
- **CSS-only:** cheapest, but loses the signature 3D identity.

## Consequences

- The visual identity is consistent without an unsustainable asset pipeline.
- Additional scenes can be added in V2 if performance budgets allow.
- Every 3D interaction needs a DOM equivalent for accessibility.
