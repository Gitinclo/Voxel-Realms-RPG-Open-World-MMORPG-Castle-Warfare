# Module Reference: `cppEngine.ts`

- **Source File:** [`src/game/cppEngine.ts`](../../../src/game/cppEngine.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `703`
- **Exported Symbols:** `9`
- **Last Updated:** `2026-11-28`

---

## Overview

C++20 Android NDK Open-World RPG Engine Architecture & HDR10+ Vulkan Layer Implements: 1. Advanced AI Systems for NPCs & Monsters (Lv. 1–1000), Hierarchical A* & Flow-Field Pathfinding, Dynamic Troop Combat Strategies (Shieldbearer, Shooter, Bomber), & Environmental Interactions. 2. Cultivation Realm Suppression (10^ΔR

---

## Exported API Surface

| Symbol                       | Kind        | Defined At |
| :--------------------------- | :---------- | :--------- |
| `CppEngineStats`             | `interface` | Line 20    |
| `CppCodeModule`              | `interface` | Line 33    |
| `CPP_ANDROID_AI_CODE`        | `const`     | Line 46    |
| `CPP_CULTIVATION_KARMA_CODE` | `const`     | Line 227   |
| `CPP_HDR10_AURA_CODE`        | `const`     | Line 435   |
| `CPP_GUARDRAIL_STACK_CODE`   | `const`     | Line 543   |
| `CPP_CODE_MODULES`           | `const`     | Line 636   |
| `CPP_ENGINE_SPEC`            | `const`     | Line 674   |
| `getSimulatedEngineStats`    | `function`  | Line 689   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- _(None — leaf module with zero internal relative imports)_

---

## Verification & Quality Gates

- **Unit Test Suite:** Covered indirectly by integration and type-check gates (`npm run validate`)
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
