# RFC-0005: Dynamic World Boss Raid Scaling & Contribution Loot Ledger

- **RFC Number:** `0005`
- **Status:** `Draft`
- **Target Version:** `v1.7.0`
- **Created Date:** `2026-11-28`
- **Primary Reference:** [`src/components/WorldBossRallyModal.tsx`](../../src/components/WorldBossRallyModal.tsx)

---

## 1. Summary & Motivation

Ensure world boss HP pools, enrage timers, and reward tiers scale fairly from 5-player skirmishes to 200-player alliance rallies.

---

## 2. Architect-First Design Specification

Compute smoothed active-attacker curves on the 20Hz authoritative server loop and distribute loot through idempotent economy claim events.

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
