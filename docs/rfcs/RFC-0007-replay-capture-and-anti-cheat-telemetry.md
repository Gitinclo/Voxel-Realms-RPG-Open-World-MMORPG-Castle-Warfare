# RFC-0007: Deterministic Siege Replay Capture & Anti-Cheat Telemetry Pipeline

- **RFC Number:** `0007`
- **Status:** `Draft`
- **Target Version:** `v1.9.0`
- **Created Date:** `2026-11-28`
- **Primary Reference:** [`src/game/antiCheat.ts`](../../src/game/antiCheat.ts)

---

## 1. Summary & Motivation

Give moderation teams verifiable replay evidence when `AuthoritativeAntiCheatEngine` flags speed hacks or anomalous resource mint bursts.

---

## 2. Architect-First Design Specification

Stream compact opcode journals and signed tick hashes to `AntiCheatTelemetryService` for deterministic headless playback.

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
