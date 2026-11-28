# Module Reference: `marketplaceSparklineD3.ts`

- **Source File:** [`src/game/marketplaceSparklineD3.ts`](../../../src/game/marketplaceSparklineD3.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `858`
- **Exported Symbols:** `20`
- **Last Updated:** `2026-11-28`

---

## Overview

Computes D3 SVG sparkline paths, scales, and 7-day statistical metrics for a Curio Market Item over the last 7 days.

---

## Exported API Surface

| Symbol                               | Kind        | Defined At |
| :----------------------------------- | :---------- | :--------- |
| `CurioPriceHistoryPoint`             | `interface` | Line 9     |
| `PositionedCurioSparklinePoint`      | `interface` | Line 16    |
| `CurioSparklineD3Geometry`           | `interface` | Line 24    |
| `CurioPriceAlert`                    | `interface` | Line 42    |
| `PlayerToPlayerTradeListing`         | `interface` | Line 53    |
| `CurioMerchantNodeQuote`             | `interface` | Line 67    |
| `CurioArbitrageOpportunity`          | `interface` | Line 81    |
| `INITIAL_P2P_TRADE_LISTINGS`         | `const`     | Line 95    |
| `CURIO_SEVEN_DAY_PRICE_HISTORY`      | `const`     | Line 142   |
| `computeCurioSparklineD3`            | `function`  | Line 178   |
| `evaluateCurioPriceAlerts`           | `function`  | Line 312   |
| `settlePlayerToPlayerTrade`          | `function`  | Line 346   |
| `computeCurioArbitrageOpportunities` | `function`  | Line 582   |
| `LiquidityTier`                      | `type`      | Line 651   |
| `LiquidityScoreResult`               | `interface` | Line 653   |
| `MarketplaceLiquidityRow`            | `interface` | Line 664   |
| `BULK_EXCHANGE_LIQUIDITY_BASELINE`   | `const`     | Line 673   |
| `CARAVAN_DAILY_VOLUME_BASELINE`      | `const`     | Line 684   |
| `computeItemLiquidityScore`          | `function`  | Line 695   |
| `computeMarketplaceLiquidityRows`    | `function`  | Line 770   |

---

## Dependency Profile

### External Packages

- `d3`

### Internal Relative Imports

- `../types/game`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/marketplaceSparklineD3.test.ts`](../../../src/game/marketplaceSparklineD3.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/marketplaceSparklineD3.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
