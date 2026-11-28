# Module Reference: `dailyMissions.ts`

- **Source File:** [`src/game/dailyMissions.ts`](../../../src/game/dailyMissions.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `957`
- **Exported Symbols:** `26`
- **Last Updated:** `2026-11-28`

---

## Overview

Deterministic string hash (FNV-1a 32-bit) for repeatable seeded randomization.

---

## Exported API Surface

| Symbol                         | Kind        | Defined At |
| :----------------------------- | :---------- | :--------- |
| `DAILY_MISSIONS_STORAGE_KEY`   | `const`     | Line 15    |
| `MISSIONS_PER_BOARD`           | `const`     | Line 16    |
| `FREE_REROLLS_PER_DAY`         | `const`     | Line 17    |
| `PAID_REROLL_DIAMOND_COST`     | `const`     | Line 18    |
| `DailyMissionCategory`         | `type`      | Line 20    |
| `DailyMissionGroup`            | `type`      | Line 30    |
| `DailyMissionDifficulty`       | `type`      | Line 32    |
| `DailyMissionDestinationModal` | `type`      | Line 34    |
| `DailyMissionRewardBundle`     | `interface` | Line 37    |
| `DailyMissionTask`             | `interface` | Line 46    |
| `DailyMissionMilestone`        | `interface` | Line 69    |
| `DailyMissionBoardState`       | `interface` | Line 78    |
| `CultivationLevelSummary`      | `interface` | Line 92    |
| `summarizeCultivationLevel`    | `function`  | Line 344   |
| `generateDailyMissionBoard`    | `function`  | Line 459   |
| `advanceDailyMissionById`      | `function`  | Line 605   |
| `recordDailyMissionEvent`      | `function`  | Line 634   |
| `applyMissionRewardBundle`     | `function`  | Line 675   |
| `claimDailyMissionReward`      | `function`  | Line 718   |
| `claimDailyMissionMilestone`   | `function`  | Line 753   |
| `evaluateBoardRefreshOption`   | `function`  | Line 783   |
| `refreshDailyMissionBoard`     | `function`  | Line 817   |
| `syncBoardForDate`             | `function`  | Line 867   |
| `countClaimableDailyMissions`  | `function`  | Line 894   |
| `serializeDailyMissionBoard`   | `function`  | Line 906   |
| `deserializeDailyMissionBoard` | `function`  | Line 915   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `../types/game`
- `../types/cultivation`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/dailyMissions.test.ts`](../../../src/game/dailyMissions.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/dailyMissions.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
