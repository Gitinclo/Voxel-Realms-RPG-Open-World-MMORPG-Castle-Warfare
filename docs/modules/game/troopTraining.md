# Module Reference: `troopTraining.ts`

- **Source File:** [`src/game/troopTraining.ts`](../../../src/game/troopTraining.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `517`
- **Exported Symbols:** `20`
- **Last Updated:** `2026-11-28`

---

## Overview

Returns the highest troop tier (T1-T20) unlocked by the given Castle Level. T1 is unlocked at Castle Lv.0, with one additional tier unlocked every 5 levels (T20 at Lv.95+).

---

## Exported API Surface

| Symbol                          | Kind        | Defined At |
| :------------------------------ | :---------- | :--------- |
| `TroopTrainingDurationEstimate` | `interface` | Line 9     |
| `TroopTrainingJob`              | `interface` | Line 16    |
| `TroopTrainingEvaluation`       | `interface` | Line 28    |
| `PromotableTroopEntry`          | `interface` | Line 38    |
| `TroopPromotionStatDeltas`      | `interface` | Line 47    |
| `TroopPromotionQuote`           | `interface` | Line 55    |
| `TroopPromotionResult`          | `interface` | Line 72    |
| `getMaxUnlockedTroopTier`       | `function`  | Line 87    |
| `getRequiredCastleLevelForTier` | `function`  | Line 95    |
| `getTroopRosterKey`             | `function`  | Line 103   |
| `getPromotableTroopEntries`     | `function`  | Line 112   |
| `countPromotableTroops`         | `function`  | Line 142   |
| `TroopPromotionParams`          | `interface` | Line 209   |
| `calculateTroopPromotionQuote`  | `function`  | Line 225   |
| `applyTroopPromotion`           | `function`  | Line 325   |
| `calculateTrainingDurationMs`   | `function`  | Line 395   |
| `formatTrainingCountdown`       | `function`  | Line 452   |
| `evaluateTrainingJob`           | `function`  | Line 475   |
| `accelerateTrainingJob`         | `function`  | Line 500   |
| `completeTrainingJobInstantly`  | `function`  | Line 511   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `../types/game`
- `./math`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/troopTraining.test.ts`](../../../src/game/troopTraining.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/troopTraining.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
