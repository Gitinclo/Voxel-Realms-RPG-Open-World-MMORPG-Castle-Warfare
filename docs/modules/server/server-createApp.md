# Module Reference: `createApp.ts`

- **Source File:** [`src/server/createApp.ts`](../../../src/server/createApp.ts)
- **Architectural Layer:** Authoritative Backend (`src/server/`)
- **Lines of Code:** `484`
- **Exported Symbols:** `4`
- **Last Updated:** `2026-11-28`

---

## Overview

Dependency-injected factory building the full Express 5 + RFC 6455 WebSocket server runtime. Used both by the production entrypoint (`server.ts`) and in-process integration test suites.

---

## Exported API Surface

| Symbol                               | Kind        | Defined At |
| :----------------------------------- | :---------- | :--------- |
| `CreateVoxelServerOptions`           | `interface` | Line 62    |
| `VoxelServerRuntime`                 | `interface` | Line 72    |
| `createVoxelServerRuntime`           | `function`  | Line 83    |
| `resolveRuntimeSecurityOrFailClosed` | `function`  | Line 461   |

---

## Dependency Profile

### External Packages

- `express`
- `node:http`
- `node:crypto`

### Internal Relative Imports

- `../game/siegeNetProtocol`
- `../game/economyLedger`
- `../game/serverPersistence`
- `../game/antiCheat`
- `../db/economyRepository`
- `./storeFactory`
- `./wsFrames`
- `./coordinationStore`
- `./economyService`
- `./routes/healthRoutes`
- `./routes/authRoutes`
- `./routes/adminRoutes`
- `./routes/dbRoutes`
- `./routes/onlineRoutes`
- `./routes/economyRoutes`
- `./routes/privacyRoutes`
- `./wsGateway`

---

## Verification & Quality Gates

- **Unit Test Suite:** Covered indirectly by integration and type-check gates (`npm run validate`)
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
