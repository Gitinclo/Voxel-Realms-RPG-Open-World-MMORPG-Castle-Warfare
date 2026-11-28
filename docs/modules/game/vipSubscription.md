# Module Reference: `vipSubscription.ts`

- **Source File:** [`src/game/vipSubscription.ts`](../../../src/game/vipSubscription.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `670`
- **Exported Symbols:** `19`
- **Last Updated:** `2026-11-28`

---

## Overview

Calculates VIP Loyalty Level (1 to 15) from cumulative VIP Loyalty Points.

---

## Exported API Surface

| Symbol                           | Kind        | Defined At |
| :------------------------------- | :---------- | :--------- |
| `VIP_SUBSCRIPTION_STORAGE_KEY`   | `const`     | Line 8     |
| `VipTierId`                      | `type`      | Line 10    |
| `BillingCycle`                   | `type`      | Line 12    |
| `VipDailyStipend`                | `interface` | Line 14    |
| `VipTierConfig`                  | `interface` | Line 23    |
| `PersistedVipSubscriptionState`  | `interface` | Line 51    |
| `VipSubscriptionEvaluation`      | `interface` | Line 63    |
| `VIP_TIER_CONFIGS`               | `const`     | Line 77    |
| `VIP_TIER_LIST`                  | `const`     | Line 259   |
| `INITIAL_VIP_SUBSCRIPTION_STATE` | `const`     | Line 266   |
| `calculateVipLoyaltyStatus`      | `function`  | Line 281   |
| `VipProtectedFeature`            | `type`      | Line 323   |
| `VipAccessCheckResult`           | `interface` | Line 333   |
| `evaluateVipSubscription`        | `function`  | Line 347   |
| `checkVipFeatureAccess`          | `function`  | Line 398   |
| `calculateVipRallyCapacity`      | `function`  | Line 552   |
| `activateVipSubscription`        | `function`  | Line 564   |
| `claimVipDailyStipend`           | `function`  | Line 616   |
| `applyVipDiscountToCosts`        | `function`  | Line 653   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `../types/game`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/vipSubscription.test.ts`](../../../src/game/vipSubscription.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/vipSubscription.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
