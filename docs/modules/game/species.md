# Module Reference: `species.ts`

- **Source File:** [`src/game/species.ts`](../../../src/game/species.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `769`
- **Exported Symbols:** `11`
- **Last Updated:** `2026-11-28`

---

## Overview

[scaleX, scaleY, scaleZ] applied to the 3D character rig

---

## Exported API Surface

| Symbol                              | Kind        | Defined At |
| :---------------------------------- | :---------- | :--------- |
| `SpeciesLineageCategory`            | `type`      | Line 10    |
| `SpeciesPassiveBonuses`             | `interface` | Line 12    |
| `Species3DMeshTraits`               | `interface` | Line 23    |
| `CharacterSpeciesSpec`              | `interface` | Line 43    |
| `CORE_10_SPECIES_CATALOG`           | `const`     | Line 66    |
| `OMNIVERSE_90_SPECIES_CATALOG`      | `const`     | Line 647   |
| `CHARACTER_SPECIES_CATALOG`         | `const`     | Line 658   |
| `getSpeciesSpec`                    | `function`  | Line 672   |
| `SpeciesSwitchPermissionEvaluation` | `interface` | Line 679   |
| `evaluateSpeciesSwitchPermission`   | `function`  | Line 695   |
| `CoreSpeciesIdAlias`                | `type`      | Line 768   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `../types/game`
- `./adminModeration`
- `./omniverse`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/species.test.ts`](../../../src/game/species.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/species.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
