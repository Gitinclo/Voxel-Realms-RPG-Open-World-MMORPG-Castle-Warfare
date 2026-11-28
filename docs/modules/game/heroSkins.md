# Module Reference: `heroSkins.ts`

- **Source File:** [`src/game/heroSkins.ts`](../../../src/game/heroSkins.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `276`
- **Exported Symbols:** `11`
- **Last Updated:** `2026-11-28`

---

## Overview

Resolves the icon for a given hero and skin ID, preserving the hero's original baseAvatarIcon for 'default'.

---

## Exported API Surface

| Symbol                   | Kind        | Defined At |
| :----------------------- | :---------- | :--------- |
| `HeroSkinId`             | `type`      | Line 8     |
| `HeroParticleAuraType`   | `type`      | Line 11    |
| `HeroSkinConfig`         | `interface` | Line 18    |
| `AuraParticleDescriptor` | `interface` | Line 37    |
| `HERO_SKIN_CATALOG`      | `const`     | Line 47    |
| `HERO_SKIN_ORDER`        | `const`     | Line 185   |
| `resolveHeroSkinIcon`    | `function`  | Line 196   |
| `getHeroSkinsForHero`    | `function`  | Line 208   |
| `resolveHeroActiveSkin`  | `function`  | Line 221   |
| `applySkinToHero`        | `function`  | Line 233   |
| `generateAuraParticles`  | `function`  | Line 250   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `../types/game`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/heroSkins.test.ts`](../../../src/game/heroSkins.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/heroSkins.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
