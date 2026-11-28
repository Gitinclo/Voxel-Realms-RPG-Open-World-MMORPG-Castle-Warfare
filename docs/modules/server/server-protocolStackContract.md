# Module Reference: `protocolStackContract.ts`

- **Source File:** [`src/server/protocolStackContract.ts`](../../../src/server/protocolStackContract.ts)
- **Architectural Layer:** Authoritative Backend (`src/server/`)
- **Lines of Code:** `137`
- **Exported Symbols:** `6`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `protocolStackContract.ts` module within the **Authoritative Backend (`src/server/`)** layer of Voxel Realms RPG (authoritative HTTP routes, RFC 6455 WebSocket gateway, security headers, coordination stores, and PostgreSQL persistence).

---

## Exported API Surface

| Symbol                            | Kind        | Defined At |
| :-------------------------------- | :---------- | :--------- |
| `ProtocolValidationResult`        | `interface` | Line 14    |
| `getLiveSiegeOpcodeEntries`       | `function`  | Line 19    |
| `getLiveCohortDirtyBitNames`      | `function`  | Line 25    |
| `validateAsyncApiSiegeContract`   | `function`  | Line 31    |
| `validateFlatBuffersSiegeSchema`  | `function`  | Line 72    |
| `validateGrpcInternalProtoSchema` | `function`  | Line 107   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `../game/siegeNetProtocol`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/server/protocolStackContract.test.ts`](../../../src/server/protocolStackContract.test.ts)
- **Run Targeted Test:** `npx tsx --test src/server/protocolStackContract.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
