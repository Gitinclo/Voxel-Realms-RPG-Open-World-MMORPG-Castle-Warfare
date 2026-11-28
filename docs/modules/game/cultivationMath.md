# Module Reference: `cultivationMath.ts`

- **Source File:** [`src/game/cultivationMath.ts`](../../../src/game/cultivationMath.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `2624`
- **Exported Symbols:** `34`
- **Last Updated:** `2026-11-28`

---

## Overview

Retrieves the realm definition for a given CultivationPath and realmIndex (0..22).

---

## Exported API Surface

| Symbol                              | Kind       | Defined At |
| :---------------------------------- | :--------- | :--------- |
| `CULTIVATION_PATH_LIST`             | `const`    | Line 23    |
| `CULTIVATION_PATH_META`             | `const`    | Line 25    |
| `CULTIVATION_REALMS`                | `const`    | Line 82    |
| `QI_REALMS`                         | `const`    | Line 448   |
| `BODY_REALMS`                       | `const`    | Line 482   |
| `SOUL_REALMS`                       | `const`    | Line 691   |
| `MIND_REALMS`                       | `const`    | Line 899   |
| `CULTIVATION_PATHS_REALMS`          | `const`    | Line 1103  |
| `CULTIVATION_PILLS`                 | `const`    | Line 1110  |
| `getRealmDef`                       | `function` | Line 1236  |
| `calculateQiRequired`               | `function` | Line 1245  |
| `calculateCultivationMultiplier`    | `function` | Line 1261  |
| `calculateMindCultivationBonuses`   | `function` | Line 1278  |
| `calculateFourPathSynergy`          | `function` | Line 1307  |
| `CULTIVATION_MANUALS`               | `const`    | Line 1363  |
| `getManualById`                     | `function` | Line 1590  |
| `calculateManualEffects`            | `function` | Line 1599  |
| `calculateManualUpgradeCost`        | `function` | Line 1623  |
| `calculateEquippedManualsSummary`   | `function` | Line 1643  |
| `rollManualDiscovery`               | `function` | Line 1702  |
| `calculatePassiveQiRate`            | `function` | Line 1743  |
| `evaluateBreakthroughAttempt`       | `function` | Line 1788  |
| `calculateTribulationStrikeDefense` | `function` | Line 1910  |
| `calculateRealmSuppression`         | `function` | Line 1942  |
| `getKarmaAlignment`                 | `function` | Line 1997  |
| `INITIAL_KARMA_STATE`               | `const`    | Line 2004  |
| `evaluatePvPKillKarma`              | `function` | Line 2023  |
| `tickRedNameStationaryLightning`    | `function` | Line 2128  |
| `resolveRedNameDeathLootDrop`       | `function` | Line 2205  |
| `MYSTICAL_POWER_SKILLS`             | `const`    | Line 2272  |
| `INITIAL_DISCIPLES`                 | `const`    | Line 2331  |
| `calculateMasterDiscipleEconomy`    | `function` | Line 2391  |
| `createTransmissionSkillScroll`     | `function` | Line 2460  |
| `getCultivationAuraVisualSpec`      | `function` | Line 2534  |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `./weather`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/cultivationMath.test.ts`](../../../src/game/cultivationMath.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/cultivationMath.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
