# Guide: Omniverse Realms & Dimensional Atlas

- **Primary Implementation:** [`src/game/omniverse.ts`](../../src/game/omniverse.ts)
- **Companion File:** [`src/game/omniverse.test.ts`](../../src/game/omniverse.test.ts)
- **Last Updated:** `2026-11-28`

---

## Overview

Maps higher-plane realms, ascension prerequisites, dimensional scaling multipliers, and lore continuity across the Voxel Realms multiverse.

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
