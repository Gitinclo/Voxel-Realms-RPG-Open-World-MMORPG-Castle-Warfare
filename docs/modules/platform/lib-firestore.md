# Module Reference: `firestore.ts`

- **Source File:** [`src/lib/firestore.ts`](../../../src/lib/firestore.ts)
- **Architectural Layer:** Platform Integration Library (`src/lib/`)
- **Lines of Code:** `335`
- **Exported Symbols:** `8`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `firestore.ts` module within the **Platform Integration Library (`src/lib/`)** layer of Voxel Realms RPG (React hooks, Firebase/Firestore/API clients, OAuth helpers, and core TypeScript domain models).

---

## Exported API Surface

| Symbol                        | Kind        | Defined At |
| :---------------------------- | :---------- | :--------- |
| `OperationType`               | `enum`      | Line 18    |
| `FirestoreErrorInfo`          | `interface` | Line 27    |
| `handleFirestoreError`        | `function`  | Line 44    |
| `CommanderSyncPayload`        | `interface` | Line 102   |
| `FirestoreCommanderSaveData`  | `interface` | Line 113   |
| `syncUserAccountDocuments`    | `function`  | Line 124   |
| `subscribeToCommanderSave`    | `function`  | Line 239   |
| `createSupportTicketDocument` | `function`  | Line 281   |

---

## Dependency Profile

### External Packages

- `firebase/auth`

### Internal Relative Imports

- `./firebase`

---

## Verification & Quality Gates

- **Unit Test Suite:** Covered indirectly by integration and type-check gates (`npm run validate`)
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
