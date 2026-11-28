# Module Reference: `releasePackaging.ts`

- **Source File:** [`src/game/releasePackaging.ts`](../../../src/game/releasePackaging.ts)
- **Architectural Layer:** Functional Core (`src/game/`)
- **Lines of Code:** `130`
- **Exported Symbols:** `11`
- **Last Updated:** `2026-11-28`

---

## Overview

Strips an optional leading `v` and validates Semantic Versioning (`X.Y.Z` with optional prerelease/build).

---

## Exported API Surface

| Symbol                             | Kind        | Defined At |
| :--------------------------------- | :---------- | :--------- |
| `GITHUB_RELEASE_ASSET_LIMIT_BYTES` | `const`     | Line 6     |
| `CANONICAL_GAME_ARTIFACT_PREFIX`   | `const`     | Line 7     |
| `ReleasePlatformName`              | `type`      | Line 9     |
| `ReleaseArchiveExtension`          | `type`      | Line 10    |
| `ArtifactNamingParams`             | `interface` | Line 12    |
| `normalizeSemVer`                  | `function`  | Line 25    |
| `isPrereleaseSemVer`               | `function`  | Line 36    |
| `formatGameReleaseArtifactName`    | `function`  | Line 44    |
| `assertArtifactWithinGitHubLimit`  | `function`  | Line 56    |
| `PlayerReleaseNotesParams`         | `interface` | Line 71    |
| `buildPlayerFacingReleaseNotes`    | `function`  | Line 84    |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- _(None — leaf module with zero internal relative imports)_

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/game/releasePackaging.test.ts`](../../../src/game/releasePackaging.test.ts)
- **Run Targeted Test:** `npx tsx --test src/game/releasePackaging.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
