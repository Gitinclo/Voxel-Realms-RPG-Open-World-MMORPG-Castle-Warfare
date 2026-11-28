# Module Reference: `dailyLogin.ts`

- **Source File:** [`src/game/dailyLogin.ts`](../../../src/game/dailyLogin.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `552`
- **Exported Symbols:** `16`
- **Last Updated:** `2026-11-28`

---

## Overview

Formats a Date (plus optional day offset) into a canonical YYYY-MM-DD calendar key.

---

## Exported API Surface

| Symbol                            | Kind        | Defined At |
| :-------------------------------- | :---------- | :--------- |
| `DAILY_LOGIN_STORAGE_KEY`         | `const`     | Line 14    |
| `DailyLoginTierBase`              | `interface` | Line 16    |
| `ScaledDailyLoginReward`          | `interface` | Line 36    |
| `PersistedDailyLoginState`        | `interface` | Line 50    |
| `DailyLoginEvaluation`            | `interface` | Line 58    |
| `VeteranScrollBonuses`            | `interface` | Line 69    |
| `DAILY_LOGIN_BASE_TIERS`          | `const`     | Line 76    |
| `INITIAL_DAILY_LOGIN_STATE`       | `const`     | Line 212   |
| `getCalendarDateKey`              | `function`  | Line 223   |
| `getCalendarDaysDiff`             | `function`  | Line 237   |
| `evaluateDailyLoginState`         | `function`  | Line 249   |
| `calculateDailyLoginReward`       | `function`  | Line 325   |
| `getSevenDayRewardSchedule`       | `function`  | Line 380   |
| `claimDailyLoginReward`           | `function`  | Line 399   |
| `calculateVeteranScrollBonuses`   | `function`  | Line 448   |
| `applyVeteranScrollToCultivation` | `function`  | Line 463   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `../types/game`
- `../types/cultivation`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/dailyLogin.test.ts`](../../../src/game/dailyLogin.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/dailyLogin.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
