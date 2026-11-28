# Module Reference: `avatarCloneShadow.ts`

- **Source File:** [`src/game/avatarCloneShadow.ts`](../../../src/game/avatarCloneShadow.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `539`
- **Exported Symbols:** `22`
- **Last Updated:** `2026-11-28`

---

## Overview

Spawns a temporary Tactical or Combat Clone while enforcing the per-Avatar MMORPG limit (<= 3) and computing balanced PvE / PvP damage and HP fractions.

---

## Exported API Surface

| Symbol                                  | Kind        | Defined At |
| :-------------------------------------- | :---------- | :--------- |
| `RepresentationArchetypeId`             | `type`      | Line 23    |
| `RepresentationComparisonRow`           | `interface` | Line 25    |
| `AVATAR_CLONE_SHADOW_COMPARISON_MATRIX` | `const`     | Line 32    |
| `CloneSubtypeId`                        | `type`      | Line 59    |
| `CloneSubtypeSpec`                      | `interface` | Line 61    |
| `CLONE_SUBTYPE_CATALOG`                 | `const`     | Line 84    |
| `ShadowSubtypeId`                       | `type`      | Line 143   |
| `ShadowSubtypeSpec`                     | `interface` | Line 146   |
| `SHADOW_SUBTYPE_CATALOG`                | `const`     | Line 164   |
| `MMORPG_DUPLICATION_LIMITS`             | `const`     | Line 215   |
| `Vector3Coord`                          | `interface` | Line 226   |
| `SpawnedCloneEntity`                    | `interface` | Line 232   |
| `SpawnedShadowEntity`                   | `interface` | Line 247   |
| `AvatarIdentityVessel`                  | `interface` | Line 260   |
| `RaidDuplicationTelemetry`              | `interface` | Line 273   |
| `getCloneSubtypeSpec`                   | `function`  | Line 288   |
| `getShadowSubtypeSpec`                  | `function`  | Line 296   |
| `spawnAvatarClone`                      | `function`  | Line 308   |
| `spawnAvatarShadow`                     | `function`  | Line 359   |
| `executeShadowSwapTeleport`             | `function`  | Line 407   |
| `resolveCosmeticCloneAvatarProfile`     | `function`  | Line 444   |
| `evaluateRaidDuplicationServerLoad`     | `function`  | Line 483   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- _(None — leaf module with zero internal relative imports)_

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/avatarCloneShadow.test.ts`](../../../src/game/avatarCloneShadow.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/avatarCloneShadow.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
