# Module Reference: `worldCausalityEngine.ts`

- **Source File:** [`src/game/worldCausalityEngine.ts`](../../../src/game/worldCausalityEngine.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `366`
- **Exported Symbols:** `15`
- **Last Updated:** `2026-11-28`

---

## Overview

Causality Engine v2 — Priority-sorted reactive open-world rule engine supporting SINGLE, AND, OR, and NOT predicate combinators, per-rule cooldowns, maxFires caps, and live inspection snapshots.

---

## Exported API Surface

| Symbol                          | Kind        | Defined At |
| :------------------------------ | :---------- | :--------- |
| `CausalityCombinator`           | `type`      | Line 12    |
| `CausalityActionType`           | `type`      | Line 14    |
| `CausalityContext`              | `interface` | Line 26    |
| `CausalityPredicate`            | `type`      | Line 40    |
| `CausalityRuleDef`              | `interface` | Line 42    |
| `CausalityRuleRuntime`          | `interface` | Line 57    |
| `CausalityEngineState`          | `interface` | Line 63    |
| `CausalityTriggeredEvent`       | `interface` | Line 68    |
| `CausalityRuleSnapshot`         | `interface` | Line 80    |
| `EvaluateCausalityResult`       | `interface` | Line 94    |
| `DEFAULT_WORLD_CAUSALITY_RULES` | `const`     | Line 99    |
| `evaluateCombinator`            | `function`  | Line 230   |
| `createInitialCausalityState`   | `function`  | Line 248   |
| `evaluateCausalityTick`         | `function`  | Line 265   |
| `buildCausalityRuleSnapshots`   | `function`  | Line 338   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- _(None — leaf module with zero internal relative imports)_

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/worldCausalityEngine.test.ts`](../../../src/game/worldCausalityEngine.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/worldCausalityEngine.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
