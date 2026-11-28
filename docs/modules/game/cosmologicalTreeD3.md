# Module Reference: `cosmologicalTreeD3.ts`

- **Source File:** [`src/game/cosmologicalTreeD3.ts`](../../../src/game/cosmologicalTreeD3.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `754`
- **Exported Symbols:** `9`
- **Last Updated:** `2026-11-28`

---

## Overview

Filter to a specific Tier 5 Overvoid ID or sector group ID ('EXO-T1-APEX'..'EXO-T5-SOLARA-PRIME'), or 'ALL'.

---

## Exported API Surface

| Symbol                             | Kind        | Defined At |
| :--------------------------------- | :---------- | :--------- |
| `CosmologicalNodeTier`             | `type`      | Line 28    |
| `CosmologicalNodeKind`             | `type`      | Line 30    |
| `CosmologicalD3NodeDatum`          | `interface` | Line 39    |
| `CosmologicalD3BuildOptions`       | `interface` | Line 61    |
| `PositionedCosmologicalD3Node`     | `interface` | Line 74    |
| `PositionedCosmologicalD3Link`     | `interface` | Line 85    |
| `CosmologicalD3LayoutResult`       | `interface` | Line 96    |
| `buildCosmologicalD3HierarchyData` | `function`  | Line 400   |
| `computeCosmologicalD3TreeLayout`  | `function`  | Line 575   |

---

## Dependency Profile

### External Packages

- `d3`

### Internal Relative Imports

- _(None — leaf module with zero internal relative imports)_

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/cosmologicalTreeD3.test.ts`](../../../src/game/cosmologicalTreeD3.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/cosmologicalTreeD3.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
