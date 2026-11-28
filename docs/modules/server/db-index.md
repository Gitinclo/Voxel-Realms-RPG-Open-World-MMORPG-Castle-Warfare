# Module Reference: `index.ts`

- **Source File:** [`src/db/index.ts`](../../../src/db/index.ts)
- **Architectural Layer:** Cloud SQL PostgreSQL & Drizzle ORM (`src/db/`)
- **Lines of Code:** `51`
- **Exported Symbols:** `4`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `index.ts` module within the **Cloud SQL PostgreSQL & Drizzle ORM (`src/db/`)** layer of Voxel Realms RPG (authoritative HTTP routes, RFC 6455 WebSocket gateway, security headers, coordination stores, and PostgreSQL persistence).

---

## Exported API Surface

| Symbol                 | Kind       | Defined At |
| :--------------------- | :--------- | :--------- |
| `isPostgresConfigured` | `function` | Line 15    |
| `createPool`           | `const`    | Line 19    |
| `getDb`                | `const`    | Line 37    |
| `db`                   | `const`    | Line 44    |

---

## Dependency Profile

### External Packages

- `drizzle-orm/node-postgres`
- `pg`

### Internal Relative Imports

- `./schema.ts`

---

## Verification & Quality Gates

- **Unit Test Suite:** Covered indirectly by integration and type-check gates (`npm run validate`)
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
