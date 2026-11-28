# Module Reference: `math.ts`

- **Source File:** [`src/game/math.ts`](../../../src/game/math.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `581`
- **Exported Symbols:** `19`
- **Last Updated:** `2026-11-28`

---

## Overview

Calculates Multiplicative Trillion-Scale Power Rating from kingdom-systems-design.md: PowerRating = Σ(troop_count × tier_power) × CastleMultiplier × HeroMultiplier × ResearchMultiplier

---

## Exported API Surface

| Symbol                               | Kind        | Defined At |
| :----------------------------------- | :---------- | :--------- |
| `MAX_CASTLE_LEVEL`                   | `const`     | Line 15    |
| `MAX_CASTLE_TROOP_CAPACITY`          | `const`     | Line 16    |
| `BASE_CASTLE_TROOP_CAPACITY`         | `const`     | Line 17    |
| `MAX_RALLY_CAPACITY`                 | `const`     | Line 18    |
| `BASE_RALLY_CAPACITY`                | `const`     | Line 19    |
| `CastleEra`                          | `interface` | Line 21    |
| `CASTLE_ERAS`                        | `const`     | Line 32    |
| `getCastleEra`                       | `function`  | Line 135   |
| `calculateMultiplicativePowerRating` | `function`  | Line 145   |
| `calculateCastleTroopCapacity`       | `function`  | Line 177   |
| `calculateRallyCapacity`             | `function`  | Line 196   |
| `formatBigInt`                       | `function`  | Line 224   |
| `getTroopTierInfo`                   | `function`  | Line 343   |
| `getCastleUpgradeCost`               | `function`  | Line 403   |
| `getTroopTypeAdvantage`              | `function`  | Line 423   |
| `BattleArmy`                         | `interface` | Line 435   |
| `BattleResult`                       | `interface` | Line 443   |
| `simulateBattle`                     | `function`  | Line 458   |
| `getResourceNodeStats`               | `function`  | Line 570   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `../types/game`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/math.test.ts`](../../../src/game/math.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/math.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
