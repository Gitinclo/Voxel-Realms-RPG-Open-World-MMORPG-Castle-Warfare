# RFC-0009: Instanced Player Pocket Realms & Cultivation Grottoes

- **RFC Number:** `0009`
- **Status:** `Draft`
- **Target Version:** `v2.0.0`
- **Created Date:** `2026-11-28`
- **Primary Reference:** [`POCKET_REALMS_AND_GROTTOES.md`](../../POCKET_REALMS_AND_GROTTOES.md)

---

## 1. Summary & Motivation

Allow Ascendant-tier commanders to cultivate private instanced grottoes with custom formation arrays and spirit vein density.

---

## 2. Architect-First Design Specification

Store compact procedural seed + structure deltas in `realm_saves` and enforce strict resource-generation caps server-side.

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
