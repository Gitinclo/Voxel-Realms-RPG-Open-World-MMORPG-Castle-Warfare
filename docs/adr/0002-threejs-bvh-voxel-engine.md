# ADR 0002: Use Three.js 0.187 with three-mesh-bvh 0.10.0 for Open-World Voxel Terrain

- **Status:** `Accepted`
- **Date:** `2026-11-28`
- **Primary Source:** [`src/game/openWorld3DEngine.ts`](../../src/game/openWorld3DEngine.ts)
- **Related Source:** [`src/components/GameCanvas.tsx`](../../src/components/GameCanvas.tsx)

---

## Context

Browser 3D MMORPGs require fast raycasting and chunk collision checks across large streamed voxel worlds without blocking the 60fps render thread.

---

## Decision

Adopt `three@0.187.0` paired with `three-mesh-bvh@0.10.0` bounding volume hierarchies and deterministic chunk streaming across a 256x256 sector grid.

---

## Consequences

Sub-millisecond terrain raycasts and smooth chunk eviction; requires careful disposal of GPU geometries/materials on chunk unload.

---

## Verification

- Verified continuously via `npm run validate` (`tsc --noEmit`, ESLint rules, Prettier, unit/integration tests, and Vite production build).

---

[Back to ADR Index](./README.md) | [Documentation Root](../README.md)
