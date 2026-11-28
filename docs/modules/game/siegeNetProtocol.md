# Module Reference: `siegeNetProtocol.ts`

- **Source File:** [`src/game/siegeNetProtocol.ts`](../../../src/game/siegeNetProtocol.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `1343`
- **Exported Symbols:** `50`
- **Last Updated:** `2026-11-28`

---

## Overview

Authoritative 20Hz (50ms tick) WebSocket Castle Siege Protocol, Delta-Compression, 128-Frame Client-Side Prediction (CSP) Ring Buffer & Multi-Region Replication Engine.

---

## Exported API Surface

| Symbol                                       | Kind        | Defined At |
| :------------------------------------------- | :---------- | :--------- |
| `TroopBranch`                                | `type`      | Line 9     |
| `SiegeNetOpcode`                             | `enum`      | Line 16    |
| `TerritorySectorCode`                        | `type`      | Line 35    |
| `ALL_TERRITORY_SECTORS`                      | `const`     | Line 37    |
| `SiegeNetEnvelope`                           | `interface` | Line 49    |
| `SiegeFormationType`                         | `type`      | Line 66    |
| `CohortCombatPosture`                        | `type`      | Line 69    |
| `TroopPositionCommandPacket`                 | `interface` | Line 71    |
| `AuthoritativeCohortState`                   | `interface` | Line 89    |
| `SiegeRallyPhase`                            | `type`      | Line 120   |
| `SiegeWeaponAttachment`                      | `type`      | Line 123   |
| `RallyContributorSlot`                       | `interface` | Line 126   |
| `RallyStatusSyncPacket`                      | `interface` | Line 137   |
| `RallyActionCommandPacket`                   | `interface` | Line 155   |
| `CohortDirtyBit`                             | `enum`      | Line 173   |
| `CohortDeltaRecord`                          | `interface` | Line 183   |
| `FortificationType`                          | `type`      | Line 199   |
| `FortificationState`                         | `interface` | Line 201   |
| `FortificationDeltaRecord`                   | `interface` | Line 212   |
| `SiegeDeltaUpdatePacket`                     | `interface` | Line 220   |
| `AuthoritativeSiegeSectorState`              | `interface` | Line 231   |
| `FullSiegeSnapshotPacket`                    | `interface` | Line 243   |
| `MIN_QUANTIZED_INT16`                        | `const`     | Line 251   |
| `MAX_QUANTIZED_INT16`                        | `const`     | Line 252   |
| `COORD_QUANTIZATION_SCALE`                   | `const`     | Line 253   |
| `quantizeCoordInt16`                         | `function`  | Line 258   |
| `dequantizeCoordInt16`                       | `function`  | Line 267   |
| `quantizeAngleUint16`                        | `function`  | Line 278   |
| `dequantizeAngleUint16`                      | `function`  | Line 288   |
| `serializeBigIntWire`                        | `function`  | Line 297   |
| `deserializeBigIntWire`                      | `function`  | Line 308   |
| `fnv1a32`                                    | `function`  | Line 323   |
| `computeSectorStateHash`                     | `function`  | Line 335   |
| `getBranchCounterMultiplier`                 | `function`  | Line 384   |
| `createInitialAuthoritativeSiegeSectorState` | `function`  | Line 405   |
| `applyTroopPositionCommand`                  | `function`  | Line 581   |
| `applyRallyActionCommand`                    | `function`  | Line 627   |
| `stepAuthoritativeSiegeTick`                 | `function`  | Line 748   |
| `applySiegeDeltaUpdate`                      | `function`  | Line 1038  |
| `CSP_RING_BUFFER_CAPACITY`                   | `const`     | Line 1114  |
| `CSP_SMOOTH_THRESHOLD_QUANTIZED`             | `const`     | Line 1115  |
| `PredictedCommandFrame`                      | `interface` | Line 1117  |
| `ClientReconciliationResult`                 | `interface` | Line 1127  |
| `ClientPredictionRingBuffer`                 | `class`     | Line 1135  |
| `reconcileClientPrediction`                  | `function`  | Line 1182  |
| `MultiRegionClusterId`                       | `type`      | Line 1264  |
| `MultiRegionClusterNode`                     | `interface` | Line 1267  |
| `PersistedRealmPlayerSnapshot`               | `interface` | Line 1279  |
| `MultiRegionReplicationSnapshot`             | `interface` | Line 1294  |
| `buildMultiRegionReplicationStatus`          | `function`  | Line 1305  |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `./math`
- `./cultivationMath`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/siegeNetProtocol.test.ts`](../../../src/game/siegeNetProtocol.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/siegeNetProtocol.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
