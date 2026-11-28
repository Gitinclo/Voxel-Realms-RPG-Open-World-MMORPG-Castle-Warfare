# Module Reference: `users.ts`

- **Source File:** [`src/db/users.ts`](../../../src/db/users.ts)
- **Architectural Layer:** Cloud SQL PostgreSQL & Drizzle ORM (`src/db/`)
- **Lines of Code:** `258`
- **Exported Symbols:** `9`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `users.ts` module within the **Cloud SQL PostgreSQL & Drizzle ORM (`src/db/`)** layer of Voxel Realms RPG (authoritative HTTP routes, RFC 6455 WebSocket gateway, security headers, coordination stores, and PostgreSQL persistence).

---

## Exported API Surface

| Symbol                         | Kind        | Defined At |
| :----------------------------- | :---------- | :--------- |
| `CommanderProfilePatch`        | `interface` | Line 10    |
| `getOrCreateUser`              | `function`  | Line 23    |
| `getCommanderProfileForUid`    | `function`  | Line 52    |
| `upsertCommanderProfileForUid` | `function`  | Line 77    |
| `getRealmSaveForUid`           | `function`  | Line 137   |
| `upsertRealmSaveForUid`        | `function`  | Line 155   |
| `listSupportTicketsForUid`     | `function`  | Line 190   |
| `createSupportTicketForUid`    | `function`  | Line 209   |
| `deleteUserDataForUid`         | `function`  | Line 235   |

---

## Dependency Profile

### External Packages

- `drizzle-orm`

### Internal Relative Imports

- `./index.ts`
- `./schema.ts`

---

## Verification & Quality Gates

- **Unit Test Suite:** Covered indirectly by integration and type-check gates (`npm run validate`)
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
