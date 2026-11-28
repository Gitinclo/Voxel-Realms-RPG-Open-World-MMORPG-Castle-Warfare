# RFC-0002: Zero-Copy FlatBuffers Kinematics over WebTransport / UDP

- **RFC Number:** `0002`
- **Status:** `Draft`
- **Target Version:** `v2.1.0`
- **Created Date:** `2026-11-28`
- **Primary Reference:** [`schemas/flatbuffers/voxel_siege_protocol.fbs`](../../schemas/flatbuffers/voxel_siege_protocol.fbs)

---

## 1. Summary & Motivation

Reduce per-tick serialization overhead and head-of-line blocking for 20Hz siege cohort position updates under packet loss.

---

## 2. Architect-First Design Specification

Adopt quantized `int16`/`uint16` coordinates and `CohortDirtyBit` bitmasks defined in `voxel_siege_protocol.fbs` over unreliable WebTransport datagrams with RFC 6455 WebSocket fallback.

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
