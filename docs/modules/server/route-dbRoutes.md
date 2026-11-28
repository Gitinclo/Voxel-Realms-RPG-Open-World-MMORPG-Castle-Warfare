# Module Reference: `dbRoutes.ts`

- **Source File:** [`src/server/routes/dbRoutes.ts`](../../../src/server/routes/dbRoutes.ts)
- **Architectural Layer:** Express 5 HTTP Route Module (`src/server/routes/`)
- **Lines of Code:** `317`
- **Exported Symbols:** `1`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `dbRoutes.ts` module within the **Express 5 HTTP Route Module (`src/server/routes/`)** layer of Voxel Realms RPG (authoritative HTTP routes, RFC 6455 WebSocket gateway, security headers, coordination stores, and PostgreSQL persistence).

---

## Exported API Surface

| Symbol             | Kind       | Defined At |
| :----------------- | :--------- | :--------- |
| `registerDbRoutes` | `function` | Line 38    |

---

## Dependency Profile

### External Packages

- `express`

### Internal Relative Imports

- `../../game/antiCheat`
- `../../game/serverAuth`
- `../../middleware/auth.ts`
- `../types`

---

## Verification & Quality Gates

- **Unit Test Suite:** Covered indirectly by integration and type-check gates (`npm run validate`)
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
