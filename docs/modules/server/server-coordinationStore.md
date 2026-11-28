# Module Reference: `coordinationStore.ts`

- **Source File:** [`src/server/coordinationStore.ts`](../../../src/server/coordinationStore.ts)
- **Architectural Layer:** Authoritative Backend (`src/server/`)
- **Lines of Code:** `158`
- **Exported Symbols:** `5`
- **Last Updated:** `2026-11-28`

---

## Overview

Pluggable coordination store contract for session revocation and distributed metadata. Defaults to bounded in-memory storage for single-instance runs and supports an optional Redis REST backend (`REDIS_REST_URL` + `REDIS_REST_TOKEN`) for multi-replica deployments.

---

## Exported API Surface

| Symbol                        | Kind        | Defined At |
| :---------------------------- | :---------- | :--------- |
| `ServerCoordinationStore`     | `interface` | Line 11    |
| `InMemoryCoordinationStore`   | `class`     | Line 20    |
| `RedisRestCoordinationConfig` | `interface` | Line 73    |
| `RedisRestCoordinationStore`  | `class`     | Line 83    |
| `createCoordinationStore`     | `function`  | Line 148   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- _(None — leaf module with zero internal relative imports)_

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/server/coordinationStore.test.ts`](../../../src/server/coordinationStore.test.ts)
- **Run Targeted Test:** `npx tsx --test src/server/coordinationStore.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
