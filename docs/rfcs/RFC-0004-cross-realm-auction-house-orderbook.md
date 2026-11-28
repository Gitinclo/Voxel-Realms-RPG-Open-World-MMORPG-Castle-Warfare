# RFC-0004: Cross-Realm Authoritative Auction House Orderbook

- **RFC Number:** `0004`
- **Status:** `Draft`
- **Target Version:** `v1.8.0`
- **Created Date:** `2026-11-28`
- **Primary Reference:** [`src/server/routes/economyRoutes.ts`](../../src/server/routes/economyRoutes.ts)

---

## 1. Summary & Motivation

Expand the single-commodity marketplace (`POST /api/online/economy/market-trade`) into a full limit-order book supporting player-forged artifacts and pills.

---

## 2. Architect-First Design Specification

Introduce escrowed bid holds in PostgreSQL, deterministic price-time matching ticks, and hash-chained settlement receipts.

### Constraints & Invariants

- Preserve strict separation between pure domain logic (`src/game/`) and React presentation (`src/components/`).
- All economy or progression mutations must remain server-authoritative with idempotency keys and SHA-256 ledger chaining.
- Maintain 100% compatibility with OpenAPI 3.2.0 (`docs/openapi.yaml`) and AsyncAPI 3.0.0 (`docs/asyncapi.yaml`).

---

## 3. Verification & Rollback Plan

- Add unit tests under `src/game/*.test.ts` and integration tests under `src/server/serverIntegration.test.ts`.
- Validate through `npm run validate` and staging soak suites (`loadtest/k6-soak.js`).
- Rollback via feature flags (`FEATURE_FLAGS.md`) and standard Kustomize revision rollback (`rollback_procedures.md`).

---

[Back to RFC Index](./README.md) | [RFC Template](./TEMPLATE.md) | [Documentation Root](../README.md)
