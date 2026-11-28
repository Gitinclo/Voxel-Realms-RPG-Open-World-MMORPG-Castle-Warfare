# Module Reference: `serverPersistence.ts`

- **Source File:** [`src/game/serverPersistence.ts`](../../../src/game/serverPersistence.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `271`
- **Exported Symbols:** `5`
- **Last Updated:** `2026-11-28`

---

## Overview

Resolves VOXEL_DATA_DIR safely so accidental emails or random secret strings misconfigured as VOXEL_DATA_DIR never create unwanted folders inside the repo root.

---

## Exported API Surface

| Symbol                       | Kind        | Defined At |
| :--------------------------- | :---------- | :--------- |
| `resolveSafeDataDir`         | `function`  | Line 14    |
| `SignedSaveEnvelope`         | `interface` | Line 41    |
| `PersistenceHealthMetrics`   | `interface` | Line 48    |
| `computeCanonicalJsonSha256` | `function`  | Line 61    |
| `AtomicRealmPersistence`     | `class`     | Line 127   |

---

## Dependency Profile

### External Packages

- `node:crypto`
- `node:fs`
- `node:path`

### Internal Relative Imports

- _(None — leaf module with zero internal relative imports)_

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/serverPersistence.test.ts`](../../../src/game/serverPersistence.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/serverPersistence.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
