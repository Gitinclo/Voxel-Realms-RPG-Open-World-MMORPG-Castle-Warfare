# RFC-0012: Zero-Downtime Blue/Green Shard Cutover with Live WebSocket Draining

- **RFC Number:** `0012`
- **Status:** `Draft`
- **Target Version:** `v2.0.0`
- **Created Date:** `2026-11-28`
- **Primary Reference:** [`k8s/README.md`](../../k8s/README.md)

---

## 1. Summary & Motivation

Upgrade live Express + `/ws/siege` deployments on GKE without interrupting active sieges or losing in-flight ledger writes.

---

## 2. Architect-First Design Specification

Drain `/readyz` before SIGTERM, broadcast graceful reconnect jitter frames over `/ws/siege`, and persist final sector checkpoints to `realm_snapshots`.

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
