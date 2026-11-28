# Module Reference: `systemValidation.ts`

- **Source File:** [`src/game/systemValidation.ts`](../../../src/game/systemValidation.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `872`
- **Exported Symbols:** `4`
- **Last Updated:** `2026-11-28`

---

## Overview

Executes a deterministic 9-Pillar Cross-System Validation & Integrity Audit across all core engines in Voxel Realms RPG.

---

## Exported API Surface

| Symbol                          | Kind        | Defined At |
| :------------------------------ | :---------- | :--------- |
| `ValidationPillarId`            | `type`      | Line 120   |
| `ValidationPillarResult`        | `interface` | Line 131   |
| `FullSystemValidationReport`    | `interface` | Line 140   |
| `runFullSystemValidationReport` | `function`  | Line 156   |

---

## Dependency Profile

### External Packages

- `three`

### Internal Relative Imports

- `./initialData`
- `./cultivationMath`
- `./worldAI`
- `./weather`
- `./vipSubscription`
- `./graphicsEngine`
- `./proceduralWorld`
- `./antiCheat`
- `./hudPlatformScale`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/systemValidation.test.ts`](../../../src/game/systemValidation.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/systemValidation.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
