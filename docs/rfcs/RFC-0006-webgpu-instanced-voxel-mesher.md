# RFC-0006: WebGPU Compute Greedy Meshing for 256x256 Voxel Chunks

- **RFC Number:** `0006`
- **Status:** `Draft`
- **Target Version:** `v2.2.0`
- **Created Date:** `2026-11-28`
- **Primary Reference:** [`src/game/openWorld3DEngine.ts`](../../src/game/openWorld3DEngine.ts)

---

## 1. Summary & Motivation

Offload greedy voxel face culling and ambient occlusion baking from the main JavaScript thread to achieve 120fps on high-density scenes.

---

## 2. Architect-First Design Specification

Provide a progressive WebGPU compute pipeline with automatic fallback to existing Three.js 0.187 + `three-mesh-bvh` worker geometry generation.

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
