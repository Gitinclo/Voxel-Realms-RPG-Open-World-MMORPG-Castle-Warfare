# Module Reference: `actionCombat.ts`

- **Source File:** [`src/game/actionCombat.ts`](../../../src/game/actionCombat.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `987`
- **Exported Symbols:** `41`
- **Last Updated:** `2026-11-28`

---

## Overview

Real-Time Action Combat, 4 Classes, Bitmask Status Effects, Stamina/Sprint/Dash, Combo & Kill Streak Multipliers, Ascendant Domain Expansion (Lv.1-999), Radial Open-World Biome Zones, 5-State Enemy FSM (with Ranged Shade Kiter), Non-Destructive Wave Top-Up, and Payment-Free Field Provisions Shop.

---

## Exported API Surface

| Symbol                           | Kind        | Defined At |
| :------------------------------- | :---------- | :--------- |
| `ActionClassId`                  | `type`      | Line 15    |
| `StatusEffectFlag`               | `const`     | Line 17    |
| `StatusEffectMask`               | `type`      | Line 25    |
| `StatusEffectState`              | `interface` | Line 27    |
| `ActionClassSpec`                | `interface` | Line 35    |
| `ACTION_CLASSES`                 | `const`     | Line 55    |
| `DomainMilestone`                | `interface` | Line 134   |
| `ASCENDANT_DOMAIN_MILESTONES`    | `const`     | Line 140   |
| `DomainSpec`                     | `interface` | Line 150   |
| `getDomainSpec`                  | `function`  | Line 161   |
| `getDomainXpRequired`            | `function`  | Line 183   |
| `addDomainExperience`            | `function`  | Line 188   |
| `ActionCombatState`              | `interface` | Line 211   |
| `EMPTY_STATUS_EFFECTS`           | `const`     | Line 241   |
| `createInitialActionCombatState` | `function`  | Line 249   |
| `switchActionClass`              | `function`  | Line 284   |
| `applyStatusEffect`              | `function`  | Line 300   |
| `hasStatusEffect`                | `function`  | Line 318   |
| `tickStatusEffects`              | `function`  | Line 322   |
| `listActiveStatusLabels`         | `function`  | Line 357   |
| `stepStaminaAndTimers`           | `function`  | Line 366   |
| `triggerDash`                    | `function`  | Line 400   |
| `applyPlayerDamageWithRevive`    | `function`  | Line 422   |
| `getKillStreakTier`              | `function`  | Line 477   |
| `computeCombatHit`               | `function`  | Line 489   |
| `recordMonsterDefeat`            | `function`  | Line 518   |
| `WorldZoneId`                    | `type`      | Line 578   |
| `WorldZoneInfo`                  | `interface` | Line 581   |
| `WORLD_ZONES`                    | `const`     | Line 592   |
| `detectWorldZone`                | `function`  | Line 645   |
| `computeZoneScaledMonsterLevel`  | `function`  | Line 654   |
| `EnemyFsmState`                  | `type`      | Line 667   |
| `EnemyArchetype`                 | `type`      | Line 668   |
| `EnemyFsmInput`                  | `interface` | Line 670   |
| `EnemyFsmOutput`                 | `interface` | Line 683   |
| `stepEnemyActionFsm`             | `function`  | Line 711   |
| `computeNonDestructiveWaveTopUp` | `function`  | Line 793   |
| `FieldProvisionId`               | `type`      | Line 848   |
| `FieldProvisionItem`             | `interface` | Line 851   |
| `FIELD_PROVISIONS_CATALOG`       | `const`     | Line 859   |
| `purchaseFieldProvision`         | `function`  | Line 897   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `../types/game`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/actionCombat.test.ts`](../../../src/game/actionCombat.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/actionCombat.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
