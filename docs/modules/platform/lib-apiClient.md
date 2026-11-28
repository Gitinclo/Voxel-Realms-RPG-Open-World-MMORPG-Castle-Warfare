# Module Reference: `apiClient.ts`

- **Source File:** [`src/lib/apiClient.ts`](../../../src/lib/apiClient.ts)
- **Architectural Layer:** Platform Integration Library (`src/lib/`)
- **Lines of Code:** `161`
- **Exported Symbols:** `11`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `apiClient.ts` module within the **Platform Integration Library (`src/lib/`)** layer of Voxel Realms RPG (React hooks, Firebase/Firestore/API clients, OAuth helpers, and core TypeScript domain models).

---

## Exported API Surface

| Symbol                          | Kind        | Defined At |
| :------------------------------ | :---------- | :--------- |
| `AuthoritativeCommandResult`    | `type`      | Line 8     |
| `CastleUpgradeCommandRequest`   | `interface` | Line 12    |
| `CastleUpgradeCommandResponse`  | `interface` | Line 16    |
| `PurchaseTroopsCommandRequest`  | `interface` | Line 28    |
| `PurchaseTroopsCommandResponse` | `interface` | Line 35    |
| `MarketTradeCommandRequest`     | `interface` | Line 48    |
| `MarketTradeCommandResponse`    | `interface` | Line 55    |
| `ClaimActionCommandRequest`     | `interface` | Line 68    |
| `ClaimActionCommandResponse`    | `interface` | Line 76    |
| `createDeterministicEventId`    | `function`  | Line 83    |
| `authoritativeEconomyClient`    | `const`     | Line 132   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `../game/economyLedger`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/lib/apiClient.test.ts`](../../../src/lib/apiClient.test.ts)
- **Run Targeted Test:** `npx tsx --test src/lib/apiClient.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
