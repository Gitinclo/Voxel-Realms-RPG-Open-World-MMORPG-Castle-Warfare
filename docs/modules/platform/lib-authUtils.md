# Module Reference: `authUtils.ts`

- **Source File:** [`src/lib/authUtils.ts`](../../../src/lib/authUtils.ts)
- **Architectural Layer:** Platform Integration Library (`src/lib/`)
- **Lines of Code:** `142`
- **Exported Symbols:** `7`
- **Last Updated:** `2026-11-28`

---

## Overview

Proactive token refresh lead time (5 minutes before JWT `exp`).

---

## Exported API Surface

| Symbol                      | Kind        | Defined At |
| :-------------------------- | :---------- | :--------- |
| `ClassifiedAuthError`       | `interface` | Line 6     |
| `TOKEN_REFRESH_BUFFER_MS`   | `const`     | Line 14    |
| `extractAuthErrorCode`      | `function`  | Line 72    |
| `classifyFirebaseAuthError` | `function`  | Line 83    |
| `parseJwtExpiryMs`          | `function`  | Line 111   |
| `isTokenExpiringSoon`       | `function`  | Line 129   |
| `isTransientAuthStatus`     | `function`  | Line 139   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- _(None — leaf module with zero internal relative imports)_

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/lib/authUtils.test.ts`](../../../src/lib/authUtils.test.ts)
- **Run Targeted Test:** `npx tsx --test src/lib/authUtils.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
