# Module Reference: `audio.ts`

- **Source File:** [`src/game/audio.ts`](../../../src/game/audio.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `496`
- **Exported Symbols:** `1`
- **Last Updated:** `2026-11-28`

---

## Overview

Routes a cue gain node through a 3D HRTF PannerNode (with StereoPanner fallback) positioned at the world-space emitter and attenuated by spatial distance.

---

## Exported API Surface

| Symbol  | Kind    | Defined At |
| :------ | :------ | :--------- |
| `sound` | `const` | Line 495   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `../types/game`

---

## Verification & Quality Gates

- **Unit Test Suite:** Covered indirectly by integration and type-check gates (`npm run validate`)
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
