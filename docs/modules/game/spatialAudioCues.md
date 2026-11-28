# Module Reference: `spatialAudioCues.ts`

- **Source File:** [`src/game/spatialAudioCues.ts`](../../../src/game/spatialAudioCues.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `276`
- **Exported Symbols:** `15`
- **Last Updated:** `2026-11-28`

---

## Overview

Computes 3D listener-relative coordinates, stereo pan (-1..+1), and inverse-distance attenuation matching GameCanvas camera orbit convention: camera offset = (sin(yaw), h, cos(yaw)), looking along forward = (-sin(yaw), 0, -cos(yaw)).

---

## Exported API Surface

| Symbol                                    | Kind        | Defined At |
| :---------------------------------------- | :---------- | :--------- |
| `DEFAULT_NEARBY_RESOURCE_RADIUS`          | `const`     | Line 8     |
| `WORLD_BOSS_AUDIO_MAX_DISTANCE`           | `const`     | Line 9     |
| `RESOURCE_NODE_AUDIO_MAX_DISTANCE`        | `const`     | Line 10    |
| `DEFAULT_RESOURCE_FULL_CUE_COOLDOWN_MS`   | `const`     | Line 11    |
| `SpatialVector3`                          | `interface` | Line 13    |
| `SpatialAudioParams`                      | `interface` | Line 19    |
| `WorldBossSnapshot`                       | `interface` | Line 39    |
| `ResourceNodeCapacitySnapshot`            | `interface` | Line 44    |
| `SpatialAudioCueEvent`                    | `type`      | Line 49    |
| `isWorldBossEntity`                       | `function`  | Line 69    |
| `computeSpatialAudioParams`               | `function`  | Line 82    |
| `buildWorldBossStateMap`                  | `function`  | Line 163   |
| `detectWorldBossSpawnTransitions`         | `function`  | Line 175   |
| `buildResourceNodeCapacityMap`            | `function`  | Line 209   |
| `detectNearbyResourceNodeFullTransitions` | `function`  | Line 222   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `../types/game`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/spatialAudioCues.test.ts`](../../../src/game/spatialAudioCues.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/spatialAudioCues.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
