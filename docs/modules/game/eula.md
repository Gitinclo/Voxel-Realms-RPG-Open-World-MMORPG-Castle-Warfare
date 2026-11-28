# Module Reference: `eula.ts`

- **Source File:** [`src/game/eula.ts`](../../../src/game/eula.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `528`
- **Exported Symbols:** `21`
- **Last Updated:** `2026-11-28`

---

## Overview

Computes a deterministic 32-bit FNV-1a hexadecimal receipt hash for EULA acceptance records.

---

## Exported API Surface

| Symbol                             | Kind        | Defined At |
| :--------------------------------- | :---------- | :--------- |
| `EULA_VERSION`                     | `const`     | Line 8     |
| `EULA_EFFECTIVE_DATE_DISPLAY`      | `const`     | Line 9     |
| `EULA_EFFECTIVE_DATE_ISO`          | `const`     | Line 10    |
| `EULA_LICENSOR_EMAIL`              | `const`     | Line 11    |
| `EULA_STORAGE_KEY`                 | `const`     | Line 12    |
| `EulaCategory`                     | `type`      | Line 14    |
| `EulaArticle`                      | `interface` | Line 23    |
| `EulaAcceptanceState`              | `interface` | Line 32    |
| `EulaComplianceReport`             | `interface` | Line 40    |
| `EULA_ARTICLES`                    | `const`     | Line 50    |
| `computeEulaReceiptHash`           | `function`  | Line 180   |
| `createInitialEulaAcceptanceState` | `function`  | Line 194   |
| `acceptEulaVersion`                | `function`  | Line 208   |
| `revokeEulaAcceptance`             | `function`  | Line 223   |
| `evaluateEulaCompliance`           | `function`  | Line 234   |
| `searchEulaArticles`               | `function`  | Line 270   |
| `LegalDocumentGroup`               | `type`      | Line 287   |
| `LegalStackDocument`               | `interface` | Line 289   |
| `LegalQuickComparisonRow`          | `interface` | Line 301   |
| `LEGAL_DOCUMENT_STACK`             | `const`     | Line 312   |
| `LEGAL_QUICK_COMPARISON_MATRIX`    | `const`     | Line 466   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `./adminModeration`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/eula.test.ts`](../../../src/game/eula.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/eula.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
