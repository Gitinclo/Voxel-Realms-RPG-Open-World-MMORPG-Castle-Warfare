# Module Reference: `GameHUD.tsx`

- **Source File:** [`src/components/GameHUD.tsx`](../../../src/components/GameHUD.tsx)
- **Architectural Layer:** Presentation & 3D HUD (`src/components/`)
- **Lines of Code:** `1621`
- **Exported Symbols:** `1`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `GameHUD.tsx` module within the **Presentation & 3D HUD (`src/components/`)** layer of Voxel Realms RPG (React 19 + Tailwind CSS v4 HUD views, lazy-loaded modals, and Three.js viewport integration).

---

## Exported API Surface

| Symbol    | Kind    | Defined At |
| :-------- | :------ | :--------- |
| `GameHUD` | `const` | Line 127   |

---

## Dependency Profile

### External Packages

- `react`

### Internal Relative Imports

- `../types/game`
- `../game/weather`
- `../game/math`
- `../game/species`
- `../game/godModeCharacter`
- `../game/openWorld3DEngine`
- `../game/hudPlatformScale`
- `./Minimap`
- `../game/audio`

---

## Verification & Quality Gates

- **Unit Test Suite:** Covered indirectly by integration and type-check gates (`npm run validate`)
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
