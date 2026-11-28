# RFC-0011: Adaptive Mobile Touch Controls, Thumbstick Overlay & Offline PWA Shell

- **RFC Number:** `0011`
- **Status:** `Draft`
- **Target Version:** `v1.7.0`
- **Created Date:** `2026-11-28`
- **Primary Reference:** [`src/game/hudPlatformScale.ts`](../../src/game/hudPlatformScale.ts)

---

## 1. Summary & Motivation

Deliver console-grade mobile responsiveness on iOS/Android viewports alongside the existing HUD scaling rules.

---

## 2. Architect-First Design Specification

Pair `hudPlatformScale.ts` breakpoints with virtual dual-stick movement, safe-area inset layouts, and read-only codex caching.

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
