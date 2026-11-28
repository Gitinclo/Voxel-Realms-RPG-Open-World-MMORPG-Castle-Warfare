# Guide: Hero Skins, Visual Loadouts & Cosmetic Entitlements

- **Primary Implementation:** [`src/game/heroSkins.ts`](../../src/game/heroSkins.ts)
- **Companion File:** [`src/components/HeroModal.tsx`](../../src/components/HeroModal.tsx)
- **Last Updated:** `2026-11-28`

---

## Overview

Details hero cosmetic tiers, unlock rules, rendering previews, and entitlement persistence without pay-to-win stat drift.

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
