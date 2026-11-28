# Module Reference: `antiCheat.ts`

- **Source File:** [`src/game/antiCheat.ts`](../../../src/game/antiCheat.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `604`
- **Exported Symbols:** `17`
- **Last Updated:** `2026-11-28`

---

## Overview

Quantitative battlefield perimeter (`[-120.0m, +120.0m]` at 0.01m resolution).

---

## Exported API Surface

| Symbol                            | Kind        | Defined At |
| :-------------------------------- | :---------- | :--------- |
| `ALLOWED_FORMATIONS`              | `const`     | Line 24    |
| `ALLOWED_TROOP_BRANCHES`          | `const`     | Line 31    |
| `ALLOWED_RALLY_ACTIONS`           | `const`     | Line 37    |
| `ALLOWED_SIEGE_WEAPONS`           | `const`     | Line 44    |
| `BATTLEFIELD_MIN_QUANTIZED`       | `const`     | Line 52    |
| `BATTLEFIELD_MAX_QUANTIZED`       | `const`     | Line 53    |
| `DEFAULT_MAX_PLAYER_RALLY_TROOPS` | `const`     | Line 56    |
| `DEFAULT_MAX_PLAYER_REALM_INDEX`  | `const`     | Line 57    |
| `DEFAULT_MAX_PLAYER_TROOP_TIER`   | `const`     | Line 58    |
| `AntiCheatViolationCode`          | `type`      | Line 60    |
| `CommandValidationSuccess`        | `interface` | Line 70    |
| `CommandValidationFailure`        | `interface` | Line 76    |
| `CommandValidationResult`         | `type`      | Line 83    |
| `validateTroopCommandAuthority`   | `function`  | Line 96    |
| `validateRallyCommandAuthority`   | `function`  | Line 233   |
| `sanitizeCloudProfilePatch`       | `function`  | Line 383   |
| `AntiCheatGuard`                  | `class`     | Line 526   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `./adminModeration`
- `./math`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/antiCheat.test.ts`](../../../src/game/antiCheat.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/antiCheat.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
