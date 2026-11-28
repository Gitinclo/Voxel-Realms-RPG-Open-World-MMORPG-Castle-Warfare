# Module Reference: `wsFrames.ts`

- **Source File:** [`src/server/wsFrames.ts`](../../../src/server/wsFrames.ts)
- **Architectural Layer:** Authoritative Backend (`src/server/`)
- **Lines of Code:** `36`
- **Exported Symbols:** `3`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `wsFrames.ts` module within the **Authoritative Backend (`src/server/`)** layer of Voxel Realms RPG (authoritative HTTP routes, RFC 6455 WebSocket gateway, security headers, coordination stores, and PostgreSQL persistence).

---

## Exported API Surface

| Symbol               | Kind       | Defined At |
| :------------------- | :--------- | :--------- |
| `WS_GUID`            | `const`    | Line 6     |
| `encodeWsTextFrame`  | `function` | Line 8     |
| `encodeWsCloseFrame` | `function` | Line 29    |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- _(None — leaf module with zero internal relative imports)_

---

## Verification & Quality Gates

- **Unit Test Suite:** Covered indirectly by integration and type-check gates (`npm run validate`)
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
