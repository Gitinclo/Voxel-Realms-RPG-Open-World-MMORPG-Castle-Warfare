# Module Reference: `cultivation.ts`

- **Source File:** [`src/types/cultivation.ts`](../../../src/types/cultivation.ts)
- **Architectural Layer:** Shared Domain Types (`src/types/`)
- **Lines of Code:** `196`
- **Exported Symbols:** `17`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `cultivation.ts` module within the **Shared Domain Types (`src/types/`)** layer of Voxel Realms RPG (React hooks, Firebase/Firestore/API clients, OAuth helpers, and core TypeScript domain models).

---

## Exported API Surface

| Symbol                      | Kind        | Defined At |
| :-------------------------- | :---------- | :--------- |
| `CultivationEra`            | `type`      | Line 6     |
| `CultivationPath`           | `type`      | Line 8     |
| `CultivationPathMeta`       | `interface` | Line 10    |
| `CultivationRealmDef`       | `interface` | Line 23    |
| `CultivationPill`           | `interface` | Line 39    |
| `CultivationManual`         | `interface` | Line 54    |
| `OwnedManualState`          | `interface` | Line 72    |
| `CultivationPathProgress`   | `interface` | Line 77    |
| `KarmaAlignment`            | `type`      | Line 83    |
| `BountyRecord`              | `interface` | Line 85    |
| `PlayerKarmaState`          | `interface` | Line 96    |
| `Disciple`                  | `interface` | Line 109   |
| `MysticalPowerSkill`        | `interface` | Line 123   |
| `SkillScrollItem`           | `interface` | Line 137   |
| `AuraVisualCueType`         | `type`      | Line 148   |
| `CultivationAuraVisualSpec` | `interface` | Line 151   |
| `PlayerCultivationState`    | `interface` | Line 165   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- _(None — leaf module with zero internal relative imports)_

---

## Verification & Quality Gates

- **Unit Test Suite:** Covered indirectly by integration and type-check gates (`npm run validate`)
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
