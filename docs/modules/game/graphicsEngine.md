# Module Reference: `graphicsEngine.ts`

- **Source File:** [`src/game/graphicsEngine.ts`](../../../src/game/graphicsEngine.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `887`
- **Exported Symbols:** `29`
- **Last Updated:** `2026-11-28`

---

## Overview

Computes physical Rayleigh/Mie sky scattering, color-temperature lighting, and fog parameters inspired by GTA V (Preetham physical atmosphere) and Genshin Impact (vibrant cel-sky gradients & golden-hour warmth).

---

## Exported API Surface

| Symbol                                 | Kind        | Defined At |
| :------------------------------------- | :---------- | :--------- |
| `GraphicsQualityPreset`                | `type`      | Line 8     |
| `AtmosphericSkyParams`                 | `interface` | Line 10    |
| `PostProcessProfile`                   | `interface` | Line 31    |
| `SurfaceWetnessParams`                 | `interface` | Line 46    |
| `MeshAndTextureBudget`                 | `interface` | Line 55    |
| `computeAtmosphericSkyParams`          | `function`  | Line 72    |
| `getPostProcessProfile`                | `function`  | Line 199   |
| `computeSurfaceWetnessParams`          | `function`  | Line 254   |
| `computeMeshAndTextureBudget`          | `function`  | Line 299   |
| `TargetPlatform`                       | `type`      | Line 341   |
| `TextureCompressionFormat`             | `type`      | Line 342   |
| `MasterTextureOverrideSpec`            | `interface` | Line 344   |
| `LodTierSpec`                          | `interface` | Line 355   |
| `LodChainPolicy`                       | `interface` | Line 365   |
| `LightingStrategySpec`                 | `interface` | Line 374   |
| `UberShaderKeywordConfig`              | `interface` | Line 384   |
| `DeploymentBundleManifest`             | `interface` | Line 394   |
| `computeMasterTextureImportOverride`   | `function`  | Line 415   |
| `computeLodChainPolicy`                | `function`  | Line 455   |
| `computeLightingStrategy`              | `function`  | Line 537   |
| `computeUberShaderKeywords`            | `function`  | Line 570   |
| `computeDeploymentBundleManifest`      | `function`  | Line 606   |
| `getGraphicsPresetMetadata`            | `function`  | Line 650   |
| `FeatureImplementationStatus`          | `type`      | Line 701   |
| `TransparencyDomainCategory`           | `type`      | Line 703   |
| `EngineeringTransparencyEntry`         | `interface` | Line 713   |
| `ENGINEERING_TRANSPARENCY_MATRIX`      | `const`     | Line 725   |
| `ImplementationTransparencySummary`    | `interface` | Line 862   |
| `getImplementationTransparencySummary` | `function`  | Line 870   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- `./weather`

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/graphicsEngine.test.ts`](../../../src/game/graphicsEngine.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/graphicsEngine.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
