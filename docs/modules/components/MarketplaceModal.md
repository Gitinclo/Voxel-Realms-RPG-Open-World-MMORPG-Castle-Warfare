# Module Reference: `MarketplaceModal.tsx`

- **Source File:** [`src/components/MarketplaceModal.tsx`](../../../src/components/MarketplaceModal.tsx)
- **Architectural Layer:** Presentation & 3D HUD (`src/components/`)
- **Lines of Code:** `1899`
- **Exported Symbols:** `5`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `MarketplaceModal.tsx` module within the **Presentation & 3D HUD (`src/components/`)** layer of Voxel Realms RPG (React 19 + Tailwind CSS v4 HUD views, lazy-loaded modals, and Three.js viewport integration).

---

## Exported API Surface

| Symbol                 | Kind        | Defined At |
| :--------------------- | :---------- | :--------- |
| `BulkExchangeOffer`    | `interface` | Line 47    |
| `CurioMarketItem`      | `interface` | Line 57    |
| `BULK_EXCHANGE_OFFERS` | `const`     | Line 68    |
| `CURIO_MARKET_ITEMS`   | `const`     | Line 125   |
| `MarketplaceModal`     | `const`     | Line 446   |

---

## Dependency Profile

### External Packages

- `react`

### Internal Relative Imports

- `../types/game`
- `../game/math`
- `../game/adminModeration`
- `../game/audio`

---

## Verification & Quality Gates

- **Unit Test Suite:** Covered indirectly by integration and type-check gates (`npm run validate`)
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
