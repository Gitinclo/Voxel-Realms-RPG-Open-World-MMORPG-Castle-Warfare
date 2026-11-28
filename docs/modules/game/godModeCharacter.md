# Module Reference: `godModeCharacter.ts`

- **Source File:** [`src/game/godModeCharacter.ts`](../../../src/game/godModeCharacter.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `1621`
- **Exported Symbols:** `33`
- **Last Updated:** `2026-11-28`

---

## Overview

Comprehensive 12-domain "Immune to All Things" registry strictly reserved for the verified Root Creator account (`creatergame31@gmail.com`) when Godmode is active.

---

## Exported API Surface

| Symbol                             | Kind        | Defined At |
| :--------------------------------- | :---------- | :--------- |
| `GOD_IMMUNITY_DOMAINS`             | `const`     | Line 25    |
| `GodImmunityDomain`                | `type`      | Line 40    |
| `GodImmunityDomainSpec`            | `interface` | Line 42    |
| `GOD_IMMUNITY_DOMAIN_SPECS`        | `const`     | Line 48    |
| `GOD_OMNI_PILLAR_IDS`              | `const`     | Line 127   |
| `GodOmniPillarId`                  | `type`      | Line 135   |
| `GodOmniPillarSpec`                | `interface` | Line 137   |
| `GOD_OMNI_PILLAR_SPECS`            | `const`     | Line 145   |
| `GodOmniAttributeSpec`             | `interface` | Line 188   |
| `GOD_OMNI_ATTRIBUTES`              | `const`     | Line 195   |
| `getGodOmniAttributesByPillar`     | `function`  | Line 808   |
| `GodOmniAttributeEvaluation`       | `interface` | Line 814   |
| `evaluateGodOmniAttribute`         | `function`  | Line 825   |
| `GodCharacterImmunityStatus`       | `interface` | Line 844   |
| `IncomingEffectCheck`              | `interface` | Line 857   |
| `IncomingEffectResolution`         | `interface` | Line 863   |
| `MaxedGodCharacterBundle`          | `interface` | Line 871   |
| `evaluateGodCharacterImmunity`     | `function`  | Line 890   |
| `applyGodImmunityToIncomingEffect` | `function`  | Line 931   |
| `buildMaxedGodCharacterBundle`     | `function`  | Line 969   |
| `GOD_FLIGHT_SPEC`                  | `const`     | Line 1134  |
| `GodFlightPermissionStatus`        | `interface` | Line 1160  |
| `evaluateGodFlightPermission`      | `function`  | Line 1177  |
| `GodFlightKinematicsInput`         | `interface` | Line 1216  |
| `GodFlightKinematicsOutput`        | `interface` | Line 1232  |
| `computeNextGodFlightKinematics`   | `function`  | Line 1251  |
| `GOD_TELEPORT_SPEC`                | `const`     | Line 1347  |
| `GodTeleportWaypointId`            | `type`      | Line 1448  |
| `GodTeleportPermissionStatus`      | `interface` | Line 1450  |
| `evaluateGodTeleportPermission`    | `function`  | Line 1470  |
| `GodTeleportJumpInput`             | `interface` | Line 1515  |
| `GodTeleportJumpOutput`            | `interface` | Line 1528  |
| `executeGodTeleportJump`           | `function`  | Line 1545  |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `./adminModeration`
- `./initialData`
- `./math`
- `./vipSubscription`
- `../types/game`
- `../types/cultivation`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/godModeCharacter.test.ts`](../../../src/game/godModeCharacter.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/godModeCharacter.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
