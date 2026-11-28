# ADR 0018: Decouple World Causality, Karma Events, and Dynamic Weather Simulation

- **Status:** `Accepted`
- **Date:** `2026-11-28`
- **Primary Source:** [`src/game/worldCausalityEngine.ts`](../../src/game/worldCausalityEngine.ts)
- **Related Source:** [`src/game/weather.ts`](../../src/game/weather.ts)

---

## Context

Global decrees, righteous/demonic karma shifts, and realm-wide storms affect combat modifiers, audio cues, and NPC AI simultaneously.

---

## Decision

Isolate causal ripple propagation in `worldCausalityEngine.ts` and atmospheric hazards in `weather.ts`, emitting deterministic modifiers consumed by both HUD and 3D canvas.

---

## Consequences

Predictable cross-system synergies without circular imports between UI modals and 3D lighting.

---

## Verification

- Verified continuously via `npm run validate` (`tsc --noEmit`, ESLint rules, Prettier, unit/integration tests, and Vite production build).

---

[Back to ADR Index](./README.md) | [Documentation Root](../README.md)
