# Guide: Troop Classes, Tiers & Barracks Training Guide

- **Primary Implementation:** [`src/game/troopTraining.ts`](../../src/game/troopTraining.ts)
- **Companion File:** [`src/components/TroopBarracksModal.tsx`](../../src/components/TroopBarracksModal.tsx)
- **Last Updated:** `2026-11-28`

---

## Overview

Covers infantry, cavalry, ranged, and siege unit tiers, BigInt upkeep/training formulas, and authoritative `POST /api/online/economy/purchase-troops` validation.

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
