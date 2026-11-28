# ADR 0009: Standardize Four-Layer MMORPG Protocol Stack (FlatBuffers, AsyncAPI, gRPC, OpenAPI)

- **Status:** `Accepted`
- **Date:** `2026-11-28`
- **Primary Source:** [`src/server/protocolStackContract.ts`](../../src/server/protocolStackContract.ts)
- **Related Source:** [`AGENTS.md`](../../AGENTS.md)

---

## Context

Real-time combat kinematics, persistent WebSockets, multi-shard backend RPCs, and web REST APIs have fundamentally different latency and serialization budgets.

---

## Decision

Separate wire contracts cleanly into Layer 1 FlatBuffers (`schemas/flatbuffers/`), Layer 2 AsyncAPI 3.0.0 (`docs/asyncapi.yaml`), Layer 3 gRPC Proto3 (`schemas/proto/`), and Layer 4 OpenAPI 3.2.0 (`docs/openapi.yaml`).

---

## Consequences

Clear evolution roadmap from single-node prototype to multi-shard GKE / C++20 combat servers with automated opcode parity checks.

---

## Verification

- Verified continuously via `npm run validate` (`tsc --noEmit`, ESLint rules, Prettier, unit/integration tests, and Vite production build).

---

[Back to ADR Index](./README.md) | [Documentation Root](../README.md)
