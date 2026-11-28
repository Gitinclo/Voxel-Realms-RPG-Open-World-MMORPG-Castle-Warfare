# Guide: World Causality, Karma Ripples & Sovereign Decrees

- **Primary Implementation:** [`src/game/worldCausalityEngine.ts`](../../src/game/worldCausalityEngine.ts)
- **Companion File:** [`src/game/worldCausalityEngine.test.ts`](../../src/game/worldCausalityEngine.test.ts)
- **Last Updated:** `2026-11-28`

---

## Overview

Documents how righteous/demonic actions and imperial decrees shift world stability, faction alignment, and dynamic encounter weights.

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
