# Module Reference: `storeFactory.ts`

- **Source File:** [`src/server/storeFactory.ts`](../../../src/server/storeFactory.ts)
- **Architectural Layer:** Authoritative Backend (`src/server/`)
- **Lines of Code:** `63`
- **Exported Symbols:** `2`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `storeFactory.ts` module within the **Authoritative Backend (`src/server/`)** layer of Voxel Realms RPG (authoritative HTTP routes, RFC 6455 WebSocket gateway, security headers, coordination stores, and PostgreSQL persistence).

---

## Exported API Surface

| Symbol                  | Kind       | Defined At |
| :---------------------- | :--------- | :--------- |
| `isValidPersistedStore` | `function` | Line 15    |
| `createDefaultStore`    | `function` | Line 27    |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `../game/adminModeration`
- `./types`

---

## Verification & Quality Gates

- **Unit Test Suite:** Covered indirectly by integration and type-check gates (`npm run validate`)
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
