# Module Reference: `hudPlatformScale.ts`

- **Source File:** [`src/game/hudPlatformScale.ts`](../../../src/game/hudPlatformScale.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `218`
- **Exported Symbols:** `4`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `hudPlatformScale.ts` module within the **Functional Core (`src/game/`)** layer of Voxel Realms RPG (deterministic pure TypeScript game rules, math, economy, anti-cheat, and simulation logic).

---

## Exported API Surface

| Symbol                        | Kind        | Defined At |
| :---------------------------- | :---------- | :--------- |
| `HudPlatformScaleClasses`     | `interface` | Line 8     |
| `HudPlatformScaleProfile`     | `interface` | Line 69    |
| `getHudPlatformScale`         | `function`  | Line 202   |
| `detectInitialTargetPlatform` | `function`  | Line 206   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `./graphicsEngine`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/hudPlatformScale.test.ts`](../../../src/game/hudPlatformScale.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/hudPlatformScale.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
