# Module Reference: `proceduralWorld.ts`

- **Source File:** [`src/game/proceduralWorld.ts`](../../../src/game/proceduralWorld.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `3115`
- **Exported Symbols:** `11`
- **Last Updated:** `2026-11-28`

---

## Overview

Graphics Quality Preset Type

---

## Exported API Surface

| Symbol                            | Kind        | Defined At |
| :-------------------------------- | :---------- | :--------- |
| `GraphicsQualityPreset`           | `type`      | Line 13    |
| `worldShaderUniforms`             | `const`     | Line 501   |
| `updateWorldShaderUniforms`       | `function`  | Line 878   |
| `AppliedPipelineExecutionSummary` | `interface` | Line 901   |
| `applyCrossPlatformPipeline`      | `function`  | Line 920   |
| `createVoxelTerrain`              | `function`  | Line 1136  |
| `createVoxelCastle`               | `function`  | Line 1533  |
| `createResourceNodeMesh`          | `function`  | Line 1800  |
| `createMonsterMesh`               | `function`  | Line 2016  |
| `createNPCMesh`                   | `function`  | Line 2277  |
| `createPlayerMesh`                | `function`  | Line 2509  |

---

## Dependency Profile

### External Packages

- `three`

### Internal Relative Imports

- `../types/game`
- `./species`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/proceduralWorld.test.ts`](../../../src/game/proceduralWorld.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/proceduralWorld.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
