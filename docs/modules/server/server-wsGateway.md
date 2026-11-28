# Module Reference: `wsGateway.ts`

- **Source File:** [`src/server/wsGateway.ts`](../../../src/server/wsGateway.ts)
- **Architectural Layer:** Authoritative Backend (`src/server/`)
- **Lines of Code:** `493`
- **Exported Symbols:** `2`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `wsGateway.ts` module within the **Authoritative Backend (`src/server/`)** layer of Voxel Realms RPG (authoritative HTTP routes, RFC 6455 WebSocket gateway, security headers, coordination stores, and PostgreSQL persistence).

---

## Exported API Surface

| Symbol                        | Kind       | Defined At |
| :---------------------------- | :--------- | :--------- |
| `startSiegeTickLoop`          | `function` | Line 36    |
| `attachSiegeWebSocketGateway` | `function` | Line 78    |

---

## Dependency Profile

### External Packages

- `node:crypto`
- `node:http`

### Internal Relative Imports

- `../game/antiCheat`
- `./securityHeaders`
- `./wsFrames`
- `./types`

---

## Verification & Quality Gates

- **Unit Test Suite:** Covered indirectly by integration and type-check gates (`npm run validate`)
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
