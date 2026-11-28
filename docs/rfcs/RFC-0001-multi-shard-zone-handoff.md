# RFC-0001: Multi-Shard Zone Handoff via gRPC ZoneHandoffService

- **RFC Number:** `0001`
- **Status:** `Draft`
- **Target Version:** `v2.0.0`
- **Created Date:** `2026-11-28`
- **Primary Reference:** [`schemas/proto/voxel_realm_internal.proto`](../../schemas/proto/voxel_realm_internal.proto)

---

## 1. Summary & Motivation

Enable seamless commander movement across 9 siege sectors (`A1`–`C3`) hosted on separate GKE pods without dropping active troop rallies or WebSocket sessions.

---

## 2. Architect-First Design Specification

Use the `ZoneHandoffService` gRPC contract to lock commander state, transfer authoritative ownership with monotonic sequence fencing, and emit a sector redirect frame on `/ws/siege`.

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
