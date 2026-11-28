# Module Reference: `omniverse.ts`

- **Source File:** [`src/game/omniverse.ts`](../../../src/game/omniverse.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `3214`
- **Exported Symbols:** `44`
- **Last Updated:** `2026-11-28`

---

## Overview

Resolves any Omniverse across the Infinite Omniverse Continuum (1 to ∞). - Indices 1..100 return the canonical Top 100 Fictional Species Omniverse. - Any index > 100 deterministically synthesizes a sovereign transfinite Omniverse linked to one of the 100 bloodlines + 10 playable lineages under Super Admin control.

---

## Exported API Surface

| Symbol                                     | Kind        | Defined At |
| :----------------------------------------- | :---------- | :--------- |
| `OMNIVERSE_CODEX_SPEC_VERSION`             | `const`     | Line 33    |
| `OmniverseTierNumber`                      | `type`      | Line 36    |
| `OmniverseSuperAdminDirective`             | `type`      | Line 38    |
| `OmniverseTierMeta`                        | `interface` | Line 46    |
| `OMNIVERSE_TIER_METADATA`                  | `const`     | Line 55    |
| `OmniverseRealmSpec`                       | `interface` | Line 98    |
| `OmniverseSpeciesNpcEntry`                 | `interface` | Line 111   |
| `TOP_100_OMNIVERSE_SPECIES_NPCS`           | `const`     | Line 1276  |
| `resolveInfiniteOmniverseByIndex`          | `function`  | Line 1318  |
| `projectOmniverseNpcToWorldNPC`            | `function`  | Line 1368  |
| `OmniverseAdminCommandResult`              | `interface` | Line 1422  |
| `executeOmniverseSuperAdminCommand`        | `function`  | Line 1436  |
| `CosmicHierarchyLayerNumber`               | `type`      | Line 1567  |
| `CosmicHierarchyLayerId`                   | `type`      | Line 1569  |
| `CosmicHierarchyLayerSpec`                 | `interface` | Line 1577  |
| `SIX_LAYER_COSMIC_HIERARCHY`               | `const`     | Line 1601  |
| `SpeciesSixLayerCosmologyBreakdown`        | `interface` | Line 1701  |
| `resolveSpeciesSixLayerCosmology`          | `function`  | Line 1720  |
| `WhitePageAuthorDecreeType`                | `type`      | Line 1738  |
| `WhitePageDecreeResult`                    | `interface` | Line 1744  |
| `executeWhitePageAuthorDecree`             | `function`  | Line 1762  |
| `STANDARD_UNIVERSE_SPACETIME_CONFIG`       | `const`     | Line 1871  |
| `STANDARD_UNIVERSE_MATTER_CONSTANTS`       | `const`     | Line 1880  |
| `STANDARD_OVERVOID_COSMIC_RULES`           | `const`     | Line 1890  |
| `OVERVOID_SECTOR_PRESETS`                  | `const`     | Line 1900  |
| `SOLARA_PRIME_UNIVERSE_ID`                 | `const`     | Line 1982  |
| `SOLARA_PRIME_OVERVOID_ID`                 | `const`     | Line 1983  |
| `createInfiniteCollection`                 | `function`  | Line 1989  |
| `overvoidMatchesIdentifier`                | `function`  | Line 2018  |
| `buildCanonicalWhitePageHierarchyTree`     | `function`  | Line 2033  |
| `getWhitePageSingletonRoot`                | `function`  | Line 2186  |
| `setWhitePageSingletonRoot`                | `function`  | Line 2198  |
| `resetWhitePageSingletonRoot`              | `function`  | Line 2228  |
| `attemptCreateOvervoid`                    | `function`  | Line 2240  |
| `lazilyGenerateInfiniteTierSlice`          | `function`  | Line 2314  |
| `CosmologicalTreeValidationSummary`        | `interface` | Line 2570  |
| `validateCosmologicalTreeHierarchy`        | `function`  | Line 2602  |
| `EntityCosmologicalPath`                   | `interface` | Line 2796  |
| `resolveEntityCosmologicalPath`            | `function`  | Line 2819  |
| `EffectiveCosmologicalPhysicsProfile`      | `interface` | Line 2910  |
| `evaluateEffectiveUniversePhysicsAndLogic` | `function`  | Line 2936  |
| `overrideOvervoidLogicRules`               | `function`  | Line 3054  |
| `overrideUniversePhysicsConstants`         | `function`  | Line 3095  |
| `spawnNestedUniverseInMultiverse`          | `function`  | Line 3158  |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `./adminModeration`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/omniverse.test.ts`](../../../src/game/omniverse.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/omniverse.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
