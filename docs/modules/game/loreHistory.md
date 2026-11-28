# Module Reference: `loreHistory.ts`

- **Source File:** [`src/game/loreHistory.ts`](../../../src/game/loreHistory.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `1601`
- **Exported Symbols:** `32`
- **Last Updated:** `2026-11-28`

---

## Overview

============================================================================ GOOGOL-SCALE (10^100 WORDS MINIMUM) AKASHIC LORE & HISTORY ARCHIVE ENGINE ============================================================================ Because 10^100 (1 Googol) words exceeds the ~10^80 atoms in the observable physical universe

---

## Exported API Surface

| Symbol                               | Kind        | Defined At |
| :----------------------------------- | :---------- | :--------- |
| `LoreCategoryId`                     | `type`      | Line 11    |
| `LoreHistoricalEpoch`                | `interface` | Line 19    |
| `LoreCompendiumArticle`              | `interface` | Line 36    |
| `GOOGOL_LORE_WORD_EXPONENT`          | `const`     | Line 57    |
| `GOOGOL_INTEGER_DECIMAL`             | `const`     | Line 58    |
| `GOOGOL_VOLUME_COUNT_DECIMAL`        | `const`     | Line 59    |
| `GOOGOL_MAX_VOLUME_INDEX`            | `const`     | Line 60    |
| `GoogolLoreArchiveSpec`              | `interface` | Line 62    |
| `GOOGOL_LORE_ARCHIVE_SPEC`           | `const`     | Line 75    |
| `GoogolLoreScrollSlice`              | `interface` | Line 88    |
| `generateGoogolScaleLoreScrollSlice` | `function`  | Line 212   |
| `LoreCodexEntryKind`                 | `type`      | Line 293   |
| `LoreCodexEntry`                     | `interface` | Line 295   |
| `LoreCodexDiscoveryRecord`           | `interface` | Line 313   |
| `PersistedLoreCodexState`            | `interface` | Line 321   |
| `LORE_CODEX_STORAGE_KEY`             | `const`     | Line 327   |
| `OPEN_WORLD_BIOME_CODEX_CATALOG`     | `const`     | Line 333   |
| `OPEN_WORLD_MONSTER_CODEX_CATALOG`   | `const`     | Line 516   |
| `buildDynamicMonsterCodexEntry`      | `function`  | Line 655   |
| `getCompleteLoreCodexCatalog`        | `function`  | Line 700   |
| `resolveBiomeAtWorldPosition`        | `function`  | Line 717   |
| `INITIAL_LORE_CODEX_STATE`           | `const`     | Line 749   |
| `evaluateOpenWorldLoreDiscovery`     | `function`  | Line 775   |
| `unlockLoreCodexEntry`               | `function`  | Line 862   |
| `claimLoreCodexReward`               | `function`  | Line 911   |
| `LORE_HISTORICAL_EPOCHS`             | `const`     | Line 970   |
| `LoreDynasticAnnalsEntry`            | `interface` | Line 1178  |
| `LORE_DYNASTIC_ANNALS`               | `const`     | Line 1192  |
| `LORE_COMPENDIUM_CHAPTERS`           | `const`     | Line 1402  |
| `LoreComprehensionResult`            | `interface` | Line 1493  |
| `comprehendLoreEpoch`                | `function`  | Line 1505  |
| `searchLoreHistory`                  | `function`  | Line 1538  |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `./adminModeration`
- `./omniverse`
- `./species`
- `../types/game`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/loreHistory.test.ts`](../../../src/game/loreHistory.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/loreHistory.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
