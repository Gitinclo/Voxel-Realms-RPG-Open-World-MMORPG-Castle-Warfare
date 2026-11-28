# Module Reference: `types.ts`

- **Source File:** [`src/server/types.ts`](../../../src/server/types.ts)
- **Architectural Layer:** Authoritative Backend (`src/server/`)
- **Lines of Code:** `116`
- **Exported Symbols:** `5`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `types.ts` module within the **Authoritative Backend (`src/server/`)** layer of Voxel Realms RPG (authoritative HTTP routes, RFC 6455 WebSocket gateway, security headers, coordination stores, and PostgreSQL persistence).

---

## Exported API Surface

| Symbol                      | Kind        | Defined At |
| :-------------------------- | :---------- | :--------- |
| `ServerDecreeRecord`        | `interface` | Line 34    |
| `PersistedMultiRegionStore` | `interface` | Line 42    |
| `ConnectedSiegePeer`        | `interface` | Line 56    |
| `OpsCounters`               | `interface` | Line 69    |
| `ServerContext`             | `interface` | Line 85    |

---

## Dependency Profile

### External Packages

- `express`
- `node:stream`

### Internal Relative Imports

- `../game/economyLedger`
- `../game/serverPersistence`
- `../game/antiCheat`
- `../game/serverAuth`
- `./coordinationStore`
- `./economyService`

---

## Verification & Quality Gates

- **Unit Test Suite:** Covered indirectly by integration and type-check gates (`npm run validate`)
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
