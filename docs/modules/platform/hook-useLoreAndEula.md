# Module Reference: `useLoreAndEula.ts`

- **Source File:** [`src/hooks/useLoreAndEula.ts`](../../../src/hooks/useLoreAndEula.ts)
- **Architectural Layer:** Custom React Hook (`src/hooks/`)
- **Lines of Code:** `200`
- **Exported Symbols:** `2`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `useLoreAndEula.ts` module within the **Custom React Hook (`src/hooks/`)** layer of Voxel Realms RPG (React hooks, Firebase/Firestore/API clients, OAuth helpers, and core TypeScript domain models).

---

## Exported API Surface

| Symbol                 | Kind        | Defined At |
| :--------------------- | :---------- | :--------- |
| `UseLoreAndEulaParams` | `interface` | Line 30    |
| `useLoreAndEula`       | `function`  | Line 38    |

---

## Dependency Profile

### External Packages

- `react`
- `canvas-confetti`

### Internal Relative Imports

- `../types/game`
- `../types/cultivation`
- `../game/audio`
- `../game/adminModeration`

---

## Verification & Quality Gates

- **Unit Test Suite:** Covered indirectly by integration and type-check gates (`npm run validate`)
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
