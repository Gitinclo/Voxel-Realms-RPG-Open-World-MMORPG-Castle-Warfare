# Module Reference: `firebase.ts`

- **Source File:** [`src/lib/firebase.ts`](../../../src/lib/firebase.ts)
- **Architectural Layer:** Platform Integration Library (`src/lib/`)
- **Lines of Code:** `37`
- **Exported Symbols:** `4`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `firebase.ts` module within the **Platform Integration Library (`src/lib/`)** layer of Voxel Realms RPG (React hooks, Firebase/Firestore/API clients, OAuth helpers, and core TypeScript domain models).

---

## Exported API Surface

| Symbol                    | Kind    | Defined At |
| :------------------------ | :------ | :--------- |
| `db`                      | `const` | Line 15    |
| `auth`                    | `const` | Line 16    |
| `googleAuthProvider`      | `const` | Line 17    |
| `basicGoogleAuthProvider` | `const` | Line 18    |

---

## Dependency Profile

### External Packages

- `firebase/app`
- `firebase/auth`
- `firebase/firestore`

### Internal Relative Imports

- `../../firebase-applet-config.json`
- `./gmail`

---

## Verification & Quality Gates

- **Unit Test Suite:** Covered indirectly by integration and type-check gates (`npm run validate`)
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
