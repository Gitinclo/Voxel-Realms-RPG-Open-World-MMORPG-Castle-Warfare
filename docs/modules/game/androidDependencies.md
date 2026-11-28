# Module Reference: `androidDependencies.ts`

- **Source File:** [`src/game/androidDependencies.ts`](../../../src/game/androidDependencies.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `217`
- **Exported Symbols:** `7`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `androidDependencies.ts` module within the **Functional Core (`src/game/`)** layer of Voxel Realms RPG (deterministic pure TypeScript game rules, math, economy, anti-cheat, and simulation logic).

---

## Exported API Surface

| Symbol                             | Kind        | Defined At |
| :--------------------------------- | :---------- | :--------- |
| `PermissiveSpdxLicense`            | `type`      | Line 6     |
| `AndroidLibraryCategory`           | `type`      | Line 8     |
| `AndroidOpenSourceLibrary`         | `interface` | Line 18    |
| `ANDROID_OPEN_SOURCE_LIBRARIES`    | `const`     | Line 38    |
| `isApache2CompatibleLicense`       | `function`  | Line 171   |
| `AndroidCatalogValidationResult`   | `interface` | Line 175   |
| `validateAndroidDependencyCatalog` | `function`  | Line 180   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- _(None — leaf module with zero internal relative imports)_

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/androidDependencies.test.ts`](../../../src/game/androidDependencies.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/androidDependencies.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
