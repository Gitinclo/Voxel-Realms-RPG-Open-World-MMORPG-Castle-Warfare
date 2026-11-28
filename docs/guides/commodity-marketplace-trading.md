# Guide: Commodity Marketplace, Taxes & Sparkline Analytics

- **Primary Implementation:** [`src/game/marketplaceSparklineD3.ts`](../../src/game/marketplaceSparklineD3.ts)
- **Companion File:** [`src/components/MarketplaceModal.tsx`](../../src/components/MarketplaceModal.tsx)
- **Last Updated:** `2026-11-28`

---

## Overview

Covers resource exchange rates, tax collection wire accounting, D3 price sparklines, and idempotent `POST /api/online/economy/market-trade` settlement.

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
