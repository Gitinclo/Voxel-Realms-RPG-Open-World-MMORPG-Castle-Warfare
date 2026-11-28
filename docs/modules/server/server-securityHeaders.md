# Module Reference: `securityHeaders.ts`

- **Source File:** [`src/server/securityHeaders.ts`](../../../src/server/securityHeaders.ts)
- **Architectural Layer:** Authoritative Backend (`src/server/`)
- **Lines of Code:** `137`
- **Exported Symbols:** `5`
- **Last Updated:** `2026-11-28`

---

## Overview

Builds environment-appropriate Content-Security-Policy header values. Production mode strictly removes `'unsafe-eval'` from `script-src` and tightens `frame-ancestors` unless preview iframe embedding is explicitly opted in via `ALLOW_PREVIEW_IFRAME=true`.

---

## Exported API Surface

| Symbol                         | Kind        | Defined At |
| :----------------------------- | :---------- | :--------- |
| `ContentSecurityPolicyOptions` | `interface` | Line 39    |
| `buildContentSecurityPolicy`   | `function`  | Line 50    |
| `resolveTrustProxySetting`     | `function`  | Line 95    |
| `isTrustProxyEnabled`          | `function`  | Line 128   |
| `isHttpsRequest`               | `function`  | Line 132   |

---

## Dependency Profile

### External Packages

- `express`
- `node:net`

### Internal Relative Imports

- _(None — leaf module with zero internal relative imports)_

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/server/securityHeaders.test.ts`](../../../src/server/securityHeaders.test.ts)
- **Run Targeted Test:** `npx tsx --test src/server/securityHeaders.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
