# Module Reference: `visualDiff.ts`

- **Source File:** [`src/lib/visualDiff.ts`](../../../src/lib/visualDiff.ts)
- **Architectural Layer:** Platform Integration Library (`src/lib/`)
- **Lines of Code:** `504`
- **Exported Symbols:** `7`
- **Last Updated:** `2026-11-28`

---

## Overview

Per-channel delta (0..255) above which a pixel counts as visually changed. Default: 18.

---

## Exported API Surface

| Symbol                       | Kind        | Defined At |
| :--------------------------- | :---------- | :--------- |
| `DecodedPng`                 | `interface` | Line 11    |
| `VisualDiffOptions`          | `interface` | Line 18    |
| `VisualDiffResult`           | `interface` | Line 46    |
| `decodePngBuffer`            | `function`  | Line 71    |
| `encodeRgbaPng`              | `function`  | Line 184   |
| `computeVisualVarianceRatio` | `function`  | Line 213   |
| `comparePngScreenshots`      | `function`  | Line 364   |

---

## Dependency Profile

### External Packages

- `node:crypto`
- `node:zlib`

### Internal Relative Imports

- _(None — leaf module with zero internal relative imports)_

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/lib/visualDiff.test.ts`](../../../src/lib/visualDiff.test.ts)
- **Run Targeted Test:** `npx tsx --test src/lib/visualDiff.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
