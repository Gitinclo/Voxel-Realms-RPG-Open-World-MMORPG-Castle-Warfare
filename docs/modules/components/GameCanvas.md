# Module Reference: `GameCanvas.tsx`

- **Source File:** [`src/components/GameCanvas.tsx`](../../../src/components/GameCanvas.tsx)
- **Architectural Layer:** Presentation & 3D HUD (`src/components/`)
- **Lines of Code:** `1734`
- **Exported Symbols:** `1`
- **Last Updated:** `2026-11-28`

---

## Overview

Custom Post-Processing ShaderPass combining: - Genshin Impact Teyvat Vibrance & S-Curve Contrast - GTA V Warm/Cool Split-Toning & Sun Glare - Unsharp-Mask Micro-Detail Edge Sharpening & Subtle Vignette

---

## Exported API Surface

| Symbol       | Kind    | Defined At |
| :----------- | :------ | :--------- |
| `GameCanvas` | `const` | Line 181   |

---

## Dependency Profile

### External Packages

- `react`
- `three`
- `three/examples/jsm/environments/RoomEnvironment.js`
- `three/examples/jsm/objects/Sky.js`
- `three/examples/jsm/postprocessing/EffectComposer.js`
- `three/examples/jsm/postprocessing/RenderPass.js`
- `three/examples/jsm/postprocessing/UnrealBloomPass.js`
- `three/examples/jsm/postprocessing/ShaderPass.js`
- `three/examples/jsm/postprocessing/OutputPass.js`

### Internal Relative Imports

- `../types/game`
- `../game/weather`
- `../game/audio`

---

## Verification & Quality Gates

- **Unit Test Suite:** Covered indirectly by integration and type-check gates (`npm run validate`)
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
