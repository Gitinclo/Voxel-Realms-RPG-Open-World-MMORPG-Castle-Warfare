# ADR 0021: Maintain C++20 Guardrails and FlatBuffers Binary Schemas for High-CCU Shards

- **Status:** `Proposed`
- **Date:** `2026-11-28`
- **Primary Source:** [`cpp/VoxelRealmsGuardrails.hpp`](../../cpp/VoxelRealmsGuardrails.hpp)
- **Related Source:** [`schemas/flatbuffers/voxel_siege_protocol.fbs`](../../schemas/flatbuffers/voxel_siege_protocol.fbs)

---

## Context

Node.js handles prototype and mid-scale shards cleanly, but 10,000+ concurrent siege cohorts per shard will eventually require native SIMD/ECS tick loops.

---

## Decision

Maintain C++20 guardrail headers (`cpp/VoxelRealmsGuardrails.hpp`), CMake/vcpkg manifests, and FlatBuffers schemas synchronized with `SiegeNetOpcode` constants.

---

## Consequences

Keeps the binary wire contract ready for gradual native offload without blocking browser-first iteration.

---

## Verification

- Verified continuously via `npm run validate` (`tsc --noEmit`, ESLint rules, Prettier, unit/integration tests, and Vite production build).

---

[Back to ADR Index](./README.md) | [Documentation Root](../README.md)
