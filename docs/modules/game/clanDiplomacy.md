# Module Reference: `clanDiplomacy.ts`

- **Source File:** [`src/game/clanDiplomacy.ts`](../../../src/game/clanDiplomacy.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `826`
- **Exported Symbols:** `20`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `clanDiplomacy.ts` module within the **Functional Core (`src/game/`)** layer of Voxel Realms RPG (deterministic pure TypeScript game rules, math, economy, anti-cheat, and simulation logic).

---

## Exported API Surface

| Symbol                           | Kind        | Defined At |
| :------------------------------- | :---------- | :--------- |
| `MAX_ACTIVE_ALLIES`              | `const`     | Line 19    |
| `MAX_ACTIVE_NAPS`                | `const`     | Line 20    |
| `DEFAULT_NAP_DURATION_DAYS`      | `const`     | Line 21    |
| `DEFAULT_ALLIANCE_DURATION_DAYS` | `const`     | Line 22    |
| `DiplomaticStanceMeta`           | `interface` | Line 25    |
| `DIPLOMATIC_STANCE_META`         | `const`     | Line 35    |
| `DiplomacyRoleAuthority`         | `interface` | Line 74    |
| `getDiplomacyAuthority`          | `function`  | Line 81    |
| `clampTrustScore`                | `function`  | Line 91    |
| `buildInitialDiplomacyState`     | `function`  | Line 96    |
| `DiplomacySummary`               | `interface` | Line 197   |
| `evaluateDiplomacySummary`       | `function`  | Line 209   |
| `getRelationForClan`             | `function`  | Line 249   |
| `DiplomaticRiskAssessment`       | `interface` | Line 263   |
| `evaluateWarDeclarationRisk`     | `function`  | Line 270   |
| `DiplomacyMutationResult`        | `interface` | Line 300   |
| `sendDiplomaticProposal`         | `function`  | Line 325   |
| `respondToDiplomaticProposal`    | `function`  | Line 493   |
| `declareClanWar`                 | `function`  | Line 662   |
| `dissolveDiplomaticPact`         | `function`  | Line 731   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `./clanMath`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/clanDiplomacy.test.ts`](../../../src/game/clanDiplomacy.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/clanDiplomacy.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
