# ADR 0015: Use Deterministic Seeded Procedural Generation for 256x256 Voxel Chunks

- **Status:** `Accepted`
- **Date:** `2026-11-28`
- **Primary Source:** [`src/game/proceduralWorld.ts`](../../src/game/proceduralWorld.ts)
- **Related Source:** [`src/components/ChunkGridDebugOverlay.tsx`](../../src/components/ChunkGridDebugOverlay.tsx)

---

## Context

Transmitting raw voxel block arrays over the network would saturate server bandwidth for open-world traversal.

---

## Decision

Generate terrain heightfields, biomes, castles, and resource nodes deterministically from world coordinates and seed hashes, streaming only compact delta state while tracking cached sectors in `streamedChunkKeysRef`.

---

## Consequences

Constant-size terrain generation across all clients plus live visual verification via the Admin Console Chunk Grid Debug Overlay.

---

## Verification

- Verified continuously via `npm run validate` (`tsc --noEmit`, ESLint rules, Prettier, unit/integration tests, and Vite production build).

---

[Back to ADR Index](./README.md) | [Documentation Root](../README.md)
