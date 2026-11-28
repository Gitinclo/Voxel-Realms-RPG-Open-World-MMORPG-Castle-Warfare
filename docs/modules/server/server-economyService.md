# Module Reference: `economyService.ts`

- **Source File:** [`src/server/economyService.ts`](../../../src/server/economyService.ts)
- **Architectural Layer:** Authoritative Backend (`src/server/`)
- **Lines of Code:** `148`
- **Exported Symbols:** `3`
- **Last Updated:** `2026-11-28`

---

## Overview

Creates a unified authoritative economy service backed by PostgreSQL ACID transactions (`SELECT ... FOR UPDATE` + optimistic version check) when a PostgreSQL pool is provided, or single-instance atomic disk persistence when running without PostgreSQL.

---

## Exported API Surface

| Symbol                              | Kind        | Defined At |
| :---------------------------------- | :---------- | :--------- |
| `AuthoritativeEconomyService`       | `interface` | Line 21    |
| `createAuthoritativeEconomyService` | `function`  | Line 35    |
| `extractNewLedgerEntries`           | `function`  | Line 142   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `./types`

---

## Verification & Quality Gates

- **Unit Test Suite:** Covered indirectly by integration and type-check gates (`npm run validate`)
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
