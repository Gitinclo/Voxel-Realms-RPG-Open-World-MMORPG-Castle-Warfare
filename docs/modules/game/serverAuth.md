# Module Reference: `serverAuth.ts`

- **Source File:** [`src/game/serverAuth.ts`](../../../src/game/serverAuth.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `843`
- **Exported Symbols:** `23`
- **Last Updated:** `2026-11-28`

---

## Overview

Short-lived operator session TTL (1 hour) to reduce blast radius of leaked staff cookies.

---

## Exported API Surface

| Symbol                                      | Kind        | Defined At |
| :------------------------------------------ | :---------- | :--------- |
| `SESSION_COOKIE_NAME`                       | `const`     | Line 26    |
| `DEFAULT_SESSION_TTL_MS`                    | `const`     | Line 27    |
| `DEFAULT_OPERATOR_SESSION_TTL_MS`           | `const`     | Line 29    |
| `ALLOWED_CLUSTER_IDS`                       | `const`     | Line 31    |
| `SignedSessionTokenPayload`                 | `interface` | Line 37    |
| `ServerRuntimeSecurityConfig`               | `interface` | Line 48    |
| `resolveServerRuntimeSecurityConfig`        | `function`  | Line 82    |
| `verifyOperatorPasskey`                     | `function`  | Line 137   |
| `signSessionToken`                          | `function`  | Line 155   |
| `verifySessionToken`                        | `function`  | Line 164   |
| `issueSessionTokenForPlayer`                | `function`  | Line 225   |
| `issueSessionTokenFromVerifiedFirebaseUser` | `function`  | Line 272   |
| `issueSessionTokenForOperator`              | `function`  | Line 353   |
| `resolveAuthenticatedSession`               | `function`  | Line 445   |
| `authorizeStaffPermission`                  | `function`  | Line 523   |
| `parseCookieHeader`                         | `function`  | Line 548   |
| `extractSessionTokenFromHeaders`            | `function`  | Line 568   |
| `buildSessionSetCookieHeader`               | `function`  | Line 590   |
| `buildClearSessionCookieHeader`             | `function`  | Line 608   |
| `sanitizeAndValidateSyncPayload`            | `function`  | Line 651   |
| `bindSiegeCommandToSession`                 | `function`  | Line 777   |
| `redactCommanderForPublicStatus`            | `function`  | Line 815   |
| `createAuditEntry`                          | `function`  | Line 825   |

---

## Dependency Profile

### External Packages

- `node:crypto`

### Internal Relative Imports

- `./math`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/serverAuth.test.ts`](../../../src/game/serverAuth.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/serverAuth.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
