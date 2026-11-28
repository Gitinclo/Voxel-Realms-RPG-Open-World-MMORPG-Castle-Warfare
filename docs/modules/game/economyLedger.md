# Module Reference: `economyLedger.ts`

- **Source File:** [`src/game/economyLedger.ts`](../../../src/game/economyLedger.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `1423`
- **Exported Symbols:** `47`
- **Last Updated:** `2026-11-28`

---

## Overview

Server-owned deterministic gameplay reward table. Clients submit ONLY the event/action type; the server derives resource, amount, reason, and cooldown.

---

## Exported API Surface

| Symbol                                  | Kind        | Defined At |
| :-------------------------------------- | :---------- | :--------- |
| `LedgerResourceKey`                     | `type`      | Line 8     |
| `LedgerTxDirection`                     | `type`      | Line 11    |
| `LedgerTxReason`                        | `type`      | Line 13    |
| `TroopBranchKey`                        | `type`      | Line 27    |
| `ALLOWED_TROOP_BRANCHES`                | `const`     | Line 29    |
| `AuthoritativeGameplayActionType`       | `type`      | Line 35    |
| `GameplayActionRewardSpec`              | `interface` | Line 45    |
| `AUTHORITATIVE_GAMEPLAY_ACTIONS`        | `const`     | Line 57    |
| `ALLOWED_LEDGER_RESOURCES`              | `const`     | Line 119   |
| `ALLOWED_LEDGER_REASONS`                | `const`     | Line 129   |
| `MARKET_RESOURCE_WEIGHT`                | `const`     | Line 148   |
| `MARKET_TAX_BPS`                        | `const`     | Line 159   |
| `BPS_DENOMINATOR`                       | `const`     | Line 160   |
| `MAX_ABSOLUTE_SINGLE_TX`                | `const`     | Line 163   |
| `GENESIS_LEDGER_HASH`                   | `const`     | Line 164   |
| `MAX_RETAINED_LEDGER_ENTRIES`           | `const`     | Line 165   |
| `MAX_AUTHORITATIVE_CASTLE_LEVEL`        | `const`     | Line 166   |
| `MAX_SINGLE_TROOP_PURCHASE_QTY`         | `const`     | Line 167   |
| `AuthoritativeWalletBalances`           | `type`      | Line 169   |
| `AuthoritativeTroopInventory`           | `type`      | Line 171   |
| `EconomyLedgerEntry`                    | `interface` | Line 173   |
| `CommanderEconomyAccount`               | `interface` | Line 189   |
| `EconomyTransactionRequest`             | `interface` | Line 204   |
| `EconomyErrorCode`                      | `type`      | Line 220   |
| `EconomyErrorResult`                    | `interface` | Line 239   |
| `EconomyTransactionResult`              | `type`      | Line 247   |
| `CastleUpgradeCost`                     | `interface` | Line 256   |
| `CastleUpgradeResult`                   | `type`      | Line 262   |
| `TroopPurchaseResult`                   | `type`      | Line 275   |
| `MarketTradeResult`                     | `type`      | Line 290   |
| `createInitialEconomyAccount`           | `function`  | Line 307   |
| `generateServerEventId`                 | `function`  | Line 352   |
| `computeMaxUnlockedTroopTier`           | `function`  | Line 356   |
| `computeAuthoritativeCastleUpgradeCost` | `function`  | Line 361   |
| `computeAuthoritativeTroopPurchaseCost` | `function`  | Line 370   |
| `computeLedgerEntryHash`                | `function`  | Line 387   |
| `applyAuthoritativeEconomyTransaction`  | `function`  | Line 413   |
| `claimAuthoritativeGameplayAction`      | `function`  | Line 595   |
| `VALID_GAMEPLAY_SECTORS`                | `const`     | Line 684   |
| `MAX_EVENT_PAST_SKEW_MS`                | `const`     | Line 718   |
| `MAX_EVENT_FUTURE_SKEW_MS`              | `const`     | Line 719   |
| `GameplayEventValidationInput`          | `interface` | Line 721   |
| `validateAndApplyGameplayEvent`         | `function`  | Line 737   |
| `applyAuthoritativeCastleUpgrade`       | `function`  | Line 825   |
| `applyAuthoritativeTroopPurchase`       | `function`  | Line 978   |
| `applyAuthoritativeMarketTrade`         | `function`  | Line 1180  |
| `verifyEconomyLedgerIntegrity`          | `function`  | Line 1377  |

---

## Dependency Profile

### External Packages

- `node:crypto`

### Internal Relative Imports

- _(None — leaf module with zero internal relative imports)_

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/economyLedger.test.ts`](../../../src/game/economyLedger.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/economyLedger.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
