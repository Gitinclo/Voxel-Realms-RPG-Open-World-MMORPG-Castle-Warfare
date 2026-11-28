# Guide: Action Combat Combos, Stamina & Dodge I-Frames Guide

- **Primary Implementation:** [`src/game/actionCombat.ts`](../../src/game/actionCombat.ts)
- **Companion File:** [`src/components/ActionCombatOverlay.tsx`](../../src/components/ActionCombatOverlay.tsx)
- **Last Updated:** `2026-11-28`

---

## Overview

Explains light/heavy combo chains, parry/dodge invulnerability windows, stamina regeneration curves, and real-time HUD telemetry.

---

## Key Architecture & Invariants

1. **Deterministic Core:** All rules and calculations live in pure TypeScript modules under `src/game/` with zero DOM dependencies.
2. **Authoritative Boundaries:** Any progression, currency, or moderation mutation is validated server-side via `src/server/routes/*` and recorded with idempotency keys.
3. **Continuous Verification:** Covered by `npm run validate` (type-check, rules lint, formatting, unit/contract/integration tests, and production bundle build).

---

## Related References

- [Module Reference Hub](../modules/README.md)
- [HTTP API Operations Catalog](../api/operations/README.md)
- [Architecture Decision Records](../adr/README.md)
- [Documentation Root](../README.md)
