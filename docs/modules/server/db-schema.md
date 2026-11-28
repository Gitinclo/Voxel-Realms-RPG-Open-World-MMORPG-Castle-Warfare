# Module Reference: `schema.ts`

- **Source File:** [`src/db/schema.ts`](../../../src/db/schema.ts)
- **Architectural Layer:** Cloud SQL PostgreSQL & Drizzle ORM (`src/db/`)
- **Lines of Code:** `162`
- **Exported Symbols:** `13`
- **Last Updated:** `2026-11-28`

---

## Overview

Authoritative commander economy state stored in PostgreSQL with optimistic concurrency `version` and row-level locking (`SELECT ... FOR UPDATE`) for multi-instance deployments.

---

## Exported API Surface

| Symbol                          | Kind    | Defined At |
| :------------------------------ | :------ | :--------- |
| `users`                         | `const` | Line 9     |
| `commanderProfiles`             | `const` | Line 19    |
| `realmSaves`                    | `const` | Line 38    |
| `supportTickets`                | `const` | Line 49    |
| `economyAccounts`               | `const` | Line 65    |
| `economyLedgerEntries`          | `const` | Line 81    |
| `realmSnapshots`                | `const` | Line 109   |
| `usersRelations`                | `const` | Line 119   |
| `commanderProfilesRelations`    | `const` | Line 131   |
| `realmSavesRelations`           | `const` | Line 138   |
| `supportTicketsRelations`       | `const` | Line 145   |
| `economyAccountsRelations`      | `const` | Line 152   |
| `economyLedgerEntriesRelations` | `const` | Line 156   |

---

## Dependency Profile

### External Packages

- `drizzle-orm`
- `drizzle-orm/pg-core`

### Internal Relative Imports

- _(None — leaf module with zero internal relative imports)_

---

## Verification & Quality Gates

- **Unit Test Suite:** Covered indirectly by integration and type-check gates (`npm run validate`)
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
