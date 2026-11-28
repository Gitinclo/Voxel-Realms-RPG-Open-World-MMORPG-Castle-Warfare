# Module Reference: `healthRoutes.ts`

- **Source File:** [`src/server/routes/healthRoutes.ts`](../../../src/server/routes/healthRoutes.ts)
- **Architectural Layer:** Express 5 HTTP Route Module (`src/server/routes/`)
- **Lines of Code:** `181`
- **Exported Symbols:** `1`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `healthRoutes.ts` module within the **Express 5 HTTP Route Module (`src/server/routes/`)** layer of Voxel Realms RPG (authoritative HTTP routes, RFC 6455 WebSocket gateway, security headers, coordination stores, and PostgreSQL persistence).

---

## Exported API Surface

| Symbol                 | Kind       | Defined At |
| :--------------------- | :--------- | :--------- |
| `registerHealthRoutes` | `function` | Line 10    |

---

## Dependency Profile

### External Packages

- `express`

### Internal Relative Imports

- `../../game/serverHardening`
- `../types`

---

## Verification & Quality Gates

- **Unit Test Suite:** Covered indirectly by integration and type-check gates (`npm run validate`)
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
