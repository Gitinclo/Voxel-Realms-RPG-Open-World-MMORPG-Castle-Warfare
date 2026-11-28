# Module Reference: `openWorld3DEngine.ts`

- **Source File:** [`src/game/openWorld3DEngine.ts`](../../../src/game/openWorld3DEngine.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `1776`
- **Exported Symbols:** `50`
- **Last Updated:** `2026-11-28`

---

## Overview

Builds Bounding Volume Hierarchy (`MeshBVH`) acceleration trees across a Three.js scene subtree so open-world pointer picking and terrain queries run in O(log N) time.

---

## Exported API Surface

| Symbol                                          | Kind        | Defined At |
| :---------------------------------------------- | :---------- | :--------- |
| `enableOpenWorldMeshBVH`                        | `function`  | Line 15    |
| `buildSceneBVHTrees`                            | `function`  | Line 38    |
| `disposeSceneBVHTrees`                          | `function`  | Line 59    |
| `OpenWorldBiomeId`                              | `type`      | Line 84    |
| `OpenWorldTerrainSample`                        | `interface` | Line 92    |
| `createSeededRng`                               | `function`  | Line 105   |
| `OpenWorldSimplexGenerator`                     | `class`     | Line 115   |
| `SiegeTrajectoryPoint`                          | `interface` | Line 187   |
| `SiegeTrajectoryResult`                         | `interface` | Line 195   |
| `simulateSiegeArtilleryTrajectory`              | `function`  | Line 208   |
| `resolvePlayerCitadelCollisionCannon`           | `function`  | Line 291   |
| `OpenWorldCameraTweenController`                | `class`     | Line 350   |
| `CollisionRegime`                               | `type`      | Line 389   |
| `CollisionBodyState`                            | `interface` | Line 391   |
| `CollisionResolutionResult`                     | `interface` | Line 400   |
| `resolveThreeDimensionalObjectCollision`        | `function`  | Line 431   |
| `MmorpgBenchmarkRow`                            | `interface` | Line 629   |
| `InternationalMmorpgPillarSpec`                 | `interface` | Line 636   |
| `INTERNATIONAL_MMORPG_BENCHMARK_TABLE`          | `const`     | Line 642   |
| `INTERNATIONAL_MMORPG_PILLARS`                  | `const`     | Line 669   |
| `InternationalMmorpgComplianceReport`           | `interface` | Line 723   |
| `evaluateInternationalMmorpgStandardCompliance` | `function`  | Line 735   |
| `ContinentalExpansionBenchmarkRow`              | `interface` | Line 785   |
| `HIGH_END_PC_MAC_CONTINENTAL_EXPANSION_TABLE`   | `const`     | Line 797   |
| `LwcCameraRelativeResult`                       | `interface` | Line 831   |
| `computeCameraRelativeGpuTransform64`           | `function`  | Line 846   |
| `FloatingOriginCanonicalCoord`                  | `interface` | Line 896   |
| `rebaseFloatingOriginCoord`                     | `function`  | Line 911   |
| `AuthoredPoiStamp`                              | `interface` | Line 939   |
| `ChunkLodLevel`                                 | `type`      | Line 949   |
| `StreamedTerrainChunkRecord`                    | `interface` | Line 951   |
| `ChunkStreamingStepSummary`                     | `interface` | Line 965   |
| `OpenWorldChunkStreamingManager`                | `class`     | Line 984   |
| `ReplicationTierId`                             | `type`      | Line 1212  |
| `ReplicationGraphEvaluation`                    | `interface` | Line 1215  |
| `ServerZoneBoundaryEvaluation`                  | `interface` | Line 1221  |
| `ServerMeshSpatialGridAuthority`                | `class`     | Line 1241  |
| `ChunkEdgeDirection`                            | `type`      | Line 1340  |
| `ChunkBoundaryProximityEvaluation`              | `interface` | Line 1342  |
| `evaluateChunkBoundaryProximity`                | `function`  | Line 1362  |
| `DEFAULT_EXPECTED_WORLD_CHUNKS`                 | `const`     | Line 1492  |
| `WorldMapStreamingProgress`                     | `interface` | Line 1494  |
| `evaluateWorldMapStreamingProgress`             | `function`  | Line 1510  |
| `DEFAULT_VOXEL_CHUNK_SIZE_METERS`               | `const`     | Line 1556  |
| `ParsedStreamedChunkKey`                        | `interface` | Line 1558  |
| `VoxelChunkCacheSource`                         | `type`      | Line 1567  |
| `VoxelChunkDebugCell`                           | `interface` | Line 1569  |
| `VoxelChunkDebugGridSnapshot`                   | `interface` | Line 1586  |
| `parseStreamedChunkKey`                         | `function`  | Line 1612  |
| `buildVoxelChunkDebugGridSnapshot`              | `function`  | Line 1650  |

---

## Dependency Profile

### External Packages

- `three`
- `simplex-noise`
- `three-mesh-bvh`
- `cannon-es`
- `@tweenjs/tween.js`

### Internal Relative Imports

- _(None — leaf module with zero internal relative imports)_

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/openWorld3DEngine.test.ts`](../../../src/game/openWorld3DEngine.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/openWorld3DEngine.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
