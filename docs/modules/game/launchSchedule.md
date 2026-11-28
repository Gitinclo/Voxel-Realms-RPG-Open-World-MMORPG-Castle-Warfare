# Module Reference: `launchSchedule.ts`

- **Source File:** [`src/game/launchSchedule.ts`](../../../src/game/launchSchedule.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `33`
- **Exported Symbols:** `5`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `launchSchedule.ts` module within the **Functional Core (`src/game/`)** layer of Voxel Realms RPG (deterministic pure TypeScript game rules, math, economy, anti-cheat, and simulation logic).

---

## Exported API Surface

| Symbol                       | Kind        | Defined At |
| :--------------------------- | :---------- | :--------- |
| `GAME_LAUNCH_DATE_DISPLAY`   | `const`     | Line 6     |
| `GAME_LAUNCH_DATE_ISO`       | `const`     | Line 7     |
| `GAME_LAUNCH_TIMESTAMP_UTC`  | `const`     | Line 8     |
| `LaunchCountdownSnapshot`    | `interface` | Line 12    |
| `getLaunchCountdownSnapshot` | `function`  | Line 20    |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- _(None — leaf module with zero internal relative imports)_

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/launchSchedule.test.ts`](../../../src/game/launchSchedule.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/launchSchedule.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
