# Module Reference: `drizzle.config.ts`

- **Source File:** [`src/db/drizzle.config.ts`](../../../src/db/drizzle.config.ts)
- **Architectural Layer:** Cloud SQL PostgreSQL & Drizzle ORM (`src/db/`)
- **Lines of Code:** `43`
- **Exported Symbols:** `1`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `drizzle.config.ts` module within the **Cloud SQL PostgreSQL & Drizzle ORM (`src/db/`)** layer of Voxel Realms RPG (authoritative HTTP routes, RFC 6455 WebSocket gateway, security headers, coordination stores, and PostgreSQL persistence).

---

## Exported API Surface

| Symbol         | Kind      | Defined At |
| :------------- | :-------- | :--------- |
| `defineConfig` | `default` | Line 29    |

---

## Dependency Profile

### External Packages

- `drizzle-kit`
- `dotenv`

### Internal Relative Imports

- _(None — leaf module with zero internal relative imports)_

---

## Verification & Quality Gates

- **Unit Test Suite:** Covered indirectly by integration and type-check gates (`npm run validate`)
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
