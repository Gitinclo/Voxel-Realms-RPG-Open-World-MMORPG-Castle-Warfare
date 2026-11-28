# Module Reference: `clanMath.ts`

- **Source File:** [`src/game/clanMath.ts`](../../../src/game/clanMath.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `550`
- **Exported Symbols:** `19`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `clanMath.ts` module within the **Functional Core (`src/game/`)** layer of Voxel Realms RPG (deterministic pure TypeScript game rules, math, economy, anti-cheat, and simulation logic).

---

## Exported API Surface

| Symbol                                  | Kind        | Defined At |
| :-------------------------------------- | :---------- | :--------- |
| `ROLE_HIERARCHY`                        | `const`     | Line 8     |
| `getRolePermissions`                    | `function`  | Line 16    |
| `canPromoteMember`                      | `function`  | Line 67    |
| `canDemoteMember`                       | `function`  | Line 77    |
| `canKickMember`                         | `function`  | Line 87    |
| `validateClanCreation`                  | `function`  | Line 91    |
| `calculateClanTotalPower`               | `function`  | Line 114   |
| `calculateOutpostAssault`               | `function`  | Line 125   |
| `calculateCoopBossStrike`               | `function`  | Line 149   |
| `TerritorySectorType`                   | `type`      | Line 161   |
| `TerritoryGridSector`                   | `interface` | Line 164   |
| `TerritoryControlSummary`               | `interface` | Line 180   |
| `DEFAULT_TERRITORY_SECTOR_BLUEPRINTS`   | `const`     | Line 209   |
| `buildClanTerritoryGrid`                | `function`  | Line 329   |
| `evaluateTerritoryControlSummary`       | `function`  | Line 398   |
| `BulkVaultDonationItem`                 | `interface` | Line 452   |
| `BulkVaultDonationValidation`           | `interface` | Line 464   |
| `evaluateBulkVaultDonation`             | `function`  | Line 471   |
| `validateBulkVaultDonationConfirmation` | `function`  | Line 507   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `../types/game`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/clanMath.test.ts`](../../../src/game/clanMath.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/clanMath.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
