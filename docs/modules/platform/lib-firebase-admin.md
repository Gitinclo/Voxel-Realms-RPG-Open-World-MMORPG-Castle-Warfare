# Module Reference: `firebase-admin.ts`

- **Source File:** [`src/lib/firebase-admin.ts`](../../../src/lib/firebase-admin.ts)
- **Architectural Layer:** Platform Integration Library (`src/lib/`)
- **Lines of Code:** `27`
- **Exported Symbols:** `1`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `firebase-admin.ts` module within the **Platform Integration Library (`src/lib/`)** layer of Voxel Realms RPG (React hooks, Firebase/Firestore/API clients, OAuth helpers, and core TypeScript domain models).

---

## Exported API Surface

| Symbol         | Kind       | Defined At |
| :------------- | :--------- | :--------- |
| `getAdminAuth` | `function` | Line 11    |

---

## Dependency Profile

### External Packages

- `firebase-admin/auth`

### Internal Relative Imports

- `../../firebase-applet-config.json`

---

## Verification & Quality Gates

- **Unit Test Suite:** Covered indirectly by integration and type-check gates (`npm run validate`)
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
