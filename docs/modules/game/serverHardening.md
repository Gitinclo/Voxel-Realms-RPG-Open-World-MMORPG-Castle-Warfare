# Module Reference: `serverHardening.ts`

- **Source File:** [`src/game/serverHardening.ts`](../../../src/game/serverHardening.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `556`
- **Exported Symbols:** `12`
- **Last Updated:** `2026-11-28`

---

## Overview

Memory-bounded sliding-window rate limiter for HTTP routes and WebSocket floods.

---

## Exported API Surface

| Symbol                       | Kind        | Defined At |
| :--------------------------- | :---------- | :--------- |
| `OPERATIONAL_LIMITS`         | `const`     | Line 6     |
| `RateLimitCheckResult`       | `interface` | Line 23    |
| `SlidingWindowRateLimiter`   | `class`     | Line 32    |
| `BruteForceLockoutGuard`     | `class`     | Line 108   |
| `verifySameOriginRequest`    | `function`  | Line 191   |
| `resolveClientIpFromHeaders` | `function`  | Line 254   |
| `verifyWebSocketOrigin`      | `function`  | Line 293   |
| `containsUnsafePrototypeKey` | `function`  | Line 338   |
| `DecodedWsStreamResult`      | `interface` | Line 360   |
| `decodeWsFramesHardened`     | `function`  | Line 372   |
| `TickLatencyTracker`         | `class`     | Line 469   |
| `pruneCommanderMap`          | `function`  | Line 532   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- _(None — leaf module with zero internal relative imports)_

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/serverHardening.test.ts`](../../../src/game/serverHardening.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/serverHardening.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
