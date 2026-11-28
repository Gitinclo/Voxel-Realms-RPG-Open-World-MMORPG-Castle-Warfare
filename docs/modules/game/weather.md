# Module Reference: `weather.ts`

- **Source File:** [`src/game/weather.ts`](../../../src/game/weather.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `216`
- **Exported Symbols:** `7`
- **Last Updated:** `2026-11-28`

---

## Overview

Calculates modified resource gather rate based on active weather state

---

## Exported API Surface

| Symbol                         | Kind        | Defined At |
| :----------------------------- | :---------- | :--------- |
| `WeatherType`                  | `type`      | Line 8     |
| `WeatherStatusEffect`          | `interface` | Line 10    |
| `WEATHER_CONFIGS`              | `const`     | Line 30    |
| `calculateWeatherGatherRate`   | `function`  | Line 168   |
| `calculateWeatherTroopAttack`  | `function`  | Line 182   |
| `calculateWeatherTroopDefense` | `function`  | Line 196   |
| `getNextWeather`               | `function`  | Line 210   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `../types/game`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/weather.test.ts`](../../../src/game/weather.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/weather.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
