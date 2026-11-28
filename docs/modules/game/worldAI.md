# Module Reference: `worldAI.ts`

- **Source File:** [`src/game/worldAI.ts`](../../../src/game/worldAI.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `1389`
- **Exported Symbols:** `13`
- **Last Updated:** `2026-11-28`

---

## Overview

Resolves the Monster Complexity Profile for any monster level from 1 to 1000.

---

## Exported API Surface

| Symbol                        | Kind        | Defined At |
| :---------------------------- | :---------- | :--------- |
| `MonsterComplexityProfile`    | `interface` | Line 25    |
| `MONSTER_COMPLEXITY_BRACKETS` | `const`     | Line 42    |
| `getMonsterComplexityByLevel` | `function`  | Line 383   |
| `createScaledMonsterByLevel`  | `function`  | Line 394   |
| `isWorldCoordinateWalkable`   | `function`  | Line 476   |
| `computeAIPath`               | `function`  | Line 489   |
| `NPCRoleBehaviorProfile`      | `interface` | Line 621   |
| `NPC_ROLE_PROFILES`           | `const`     | Line 630   |
| `evaluateMonsterAIDecision`   | `function`  | Line 713   |
| `evaluateNPCAIDecision`       | `function`  | Line 891   |
| `stepActorAlongPath`          | `function`  | Line 1113  |
| `generateRadiantQuestForNPC`  | `function`  | Line 1147  |
| `tickWorldAI`                 | `function`  | Line 1214  |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `./weather`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/worldAI.test.ts`](../../../src/game/worldAI.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/worldAI.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
