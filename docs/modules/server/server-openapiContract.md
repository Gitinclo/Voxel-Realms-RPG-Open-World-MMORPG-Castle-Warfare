# Module Reference: `openapiContract.ts`

- **Source File:** [`src/server/openapiContract.ts`](../../../src/server/openapiContract.ts)
- **Architectural Layer:** Authoritative Backend (`src/server/`)
- **Lines of Code:** `279`
- **Exported Symbols:** `6`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `openapiContract.ts` module within the **Authoritative Backend (`src/server/`)** layer of Voxel Realms RPG (authoritative HTTP routes, RFC 6455 WebSocket gateway, security headers, coordination stores, and PostgreSQL persistence).

---

## Exported API Surface

| Symbol                     | Kind        | Defined At |
| :------------------------- | :---------- | :--------- |
| `STANDARD_OAS_32_METHODS`  | `const`     | Line 17    |
| `OpenApiOperationSummary`  | `interface` | Line 29    |
| `OpenApiValidationResult`  | `interface` | Line 37    |
| `extractOpenApiOperations` | `function`  | Line 45    |
| `extractTagHierarchy`      | `function`  | Line 132   |
| `validateOpenApiContract`  | `function`  | Line 169   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- _(None — leaf module with zero internal relative imports)_

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/server/openapiContract.test.ts`](../../../src/server/openapiContract.test.ts)
- **Run Targeted Test:** `npx tsx --test src/server/openapiContract.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
