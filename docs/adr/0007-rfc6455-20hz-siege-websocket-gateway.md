# ADR 0007: Implement Zero-Dependency RFC 6455 20Hz /ws/siege WebSocket Gateway

- **Status:** `Accepted`
- **Date:** `2026-11-28`
- **Primary Source:** [`src/server/wsGateway.ts`](../../src/server/wsGateway.ts)
- **Related Source:** [`src/game/siegeNetProtocol.ts`](../../src/game/siegeNetProtocol.ts)

---

## Context

Real-time troop marches, rallies, and world boss broadcasts need deterministic 50ms tick cadence with strict frame validation and rate limiting.

---

## Decision

Implement an authoritative RFC 6455 WebSocket upgrade handler (`wsFrames.ts` + `wsGateway.ts`) synchronized with `docs/asyncapi.yaml` opcodes across 9 siege sectors (`A1`–`C3`).

---

## Consequences

Full protocol transparency and deterministic anti-cheat throttling; future horizontal scaling will bridge sectors via gRPC (`schemas/proto/voxel_realm_internal.proto`).

---

## Verification

- Verified continuously via `npm run validate` (`tsc --noEmit`, ESLint rules, Prettier, unit/integration tests, and Vite production build).

---

[Back to ADR Index](./README.md) | [Documentation Root](../README.md)
