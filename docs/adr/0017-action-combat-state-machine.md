# ADR 0017: Model Action Combat Combos, Dodges, and Stamina as a Pure State Machine

- **Status:** `Accepted`
- **Date:** `2026-11-28`
- **Primary Source:** [`src/game/actionCombat.ts`](../../src/game/actionCombat.ts)
- **Related Source:** [`src/components/ActionCombatOverlay.tsx`](../../src/components/ActionCombatOverlay.tsx)

---

## Context

Responsive 3D melee/ranged combat requires deterministic cooldown windows, i-frames, combo chaining, and stamina recovery decoupled from React re-render cadence.

---

## Decision

Implement an immutable pure TypeScript combat engine in `src/game/actionCombat.ts` rendered via `src/components/ActionCombatOverlay.tsx`.

---

## Consequences

100% unit-testable hitboxes, combo timers, and dodge windows (`src/game/actionCombat.test.ts`) with predictable 60fps HUD feedback.

---

## Verification

- Verified continuously via `npm run validate` (`tsc --noEmit`, ESLint rules, Prettier, unit/integration tests, and Vite production build).

---

[Back to ADR Index](./README.md) | [Documentation Root](../README.md)
