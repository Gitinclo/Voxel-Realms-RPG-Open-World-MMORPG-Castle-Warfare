# 🏷️ Release Notes Summary (`RELEASE_NOTES.md`)

> **Project:** Voxel Realms RPG: Open World MMORPG & Castle Warfare (`v1.6.0` · Updated `14/12/2026` · Target Launch: `30/03/2030`)  
> **Sovereign Root Owner:** [`creatergame31@gmail.com`](mailto:creatergame31@gmail.com) · **License:** Apache-2.0 (Source) / EULA v1.5.0 (Service)

> For granular per-commit engineering notes, see [`CHANGELOG.md`](./CHANGELOG.md). Release evidence checklist: [`docs/releases/v1.6.0-evidence.md`](./docs/releases/v1.6.0-evidence.md).

## Current Release Candidate: `v1.6.0` (`14/12/2026`)

- **Core Toolchain & Security Overrides (`0` Outdated, `0` High/Critical Vulns):** Upgraded `vite@8.4.3`, `prettier@3.10.3`, and upstream `picomatch@4.0.7` override with regenerated cross-platform `package-lock.json` and `bun.lock`.
- **C++20 Native, Kubernetes & CI Tooling Modernization:** Updated `vcpkg.json` (`1.6.0`, `entt 4.0.0`, `fmt 12.1.0`, `glm 1.0.3`, `sdl2 2.32.10`, `lz4 1.11.1`, `gtest 1.18.0`), `CMakeLists.txt` (`1.6.0`), Kubernetes deployment (`v1.6.0` + Cloud SQL Auth Proxy `2.28.2-alpine`), and Kustomize CI checks (`5.8.3`).
- **Expanded Cross-Stack Parity & Release Governance:** Extended `src/game/releaseMetadata.ts` and `scripts/prepare-release.ts` (`npm run release:prep` / `npm run release:check`) to verify version parity across package manifests, lockfiles, Title Screen/HUD, OpenAPI 3.2/3.1, AsyncAPI 3.0, C++20 `vcpkg`/CMake, Kubernetes deployment manifests, and release docs with strict 24-gate and signed-tag defaults.

## Prior Release Candidate: `v1.5.1` (`13/12/2026`)

- **Latest Stable Dependency Upgrades:** Upgraded `@google/genai@3.9.0`, `firebase@13.5.0`, `firebase-admin@14.6.0`, `lucide-react@1.91.0`, `motion@15.0.2`, `three-mesh-bvh@0.10.1`, `tsx@4.23.16`, `autoprefixer@10.7.1`, `eslint@10.17.0`, `playwright@1.66.0`, `prettier@3.10.2`, `@types/node@26.6.12`, and CI `firebase-tools@15`.
- **Android SDK 37 & Gradle Catalog Modernization:** Upgraded `android/gradle/libs.versions.toml` and `src/game/androidDependencies.ts` (`compileSdk`/`targetSdk` `37`, `androidx.core:core-ktx@1.19.1`, `apollo-runtime@5.2.0`, `okhttp@5.5.1`, `coil@3.7.0`, `jsoup@1.24.1`).
- **Single-Source Version Parity & Automated Release Preparation:** Added `src/game/releaseMetadata.ts`, `scripts/prepare-release.ts` (`npm run release:prep` / `npm run release:check`), and strict 24-gate + signed-tag CI checks in `.github/workflows/release-gates.yml` and `.github/workflows/release.yml`.

## Prior Milestone: `v1.5.0` (`17/11/2026`)

- **Authoritative 20Hz 50v50 Siege Server** (`/ws/siege`, `siegeNetProtocol.ts`) & **Multi-Region Quorum**
- **Authoritative Multiplayer Anti-Cheat** (`antiCheat.ts`, quarantine + pardon API)
- **MMORPG Avatar, Clones & Shadows Console** (`avatarCloneShadow.ts`, `HeroModal.tsx`)
- **Supreme Creator Max-Out God Character, 12-Domain All-Things Immunity, 100 Supreme Omni-Attributes (5 Divine Pillars), Sovereign Divine Flight (`2.5x` Speed · `45m` Altitude) & Sovereign Divine Teleportation (`8` Realm Waypoints · `+12m` Blink `[T]` · `Shift+Click` 3D Scene)** (`godModeCharacter.ts`, fail-closed for `creatergame31@gmail.com`)
- **100 Playable Species / Races in Character Creation & Admin Permission Governance** (`species.ts`, `CharacterCreationModal.tsx`, 10 Core Solara Lineages + 90 Sovereign Omniverse Races `#1–#100` for `creatergame31@gmail.com` & Admin-approved players)
- **In-Game Economy & Marketplace Specification** ([`in-game- economy -marketplace.md`](./in-game-%20economy%20-marketplace.md), `BigInt` ledgers, `5%` auction escrow levy & zero-loss Creator immunity)
- **3D BVH Raycasting, Simplex Noise Biomes, Cannon-es Physics, 3D Object Collision Impulse Solver (`Physics.md`), International 3D Open-World MMORPG Standards & `100 km × 100 km+` Continental Expansion (`3D-open-world-mmorgp-game-international-standard.md`: 64-Bit LWC, Three.js `256m` Chunk-Streaming Terrain Manager, Floating Origin Rebasing, Seamless Server Meshing) & Tween Camera** (`openWorld3DEngine.ts`)
- **Cloud SQL Drizzle Persistence (`/api/db/*`) + Firebase ID Verification + Hardened Firestore Rules (`firebase@13.5.0`)**
- **Complete 10-Article EULA & 10-Agreement Legal Compliance Stack** (`EULA.md`, `LEGAL.md`, `EulaModal.tsx`)
- **9 Cross-Platform Engineering Specifications + `Physics.md` + `3D-open-world-mmorgp-game-international-standard.md`** (`Windows.md`, `PC.md`, `playstation.md`, `xbox.md`, `mac.md`, `linux.md`, `iOS.md`, `android.md`, `Virtual Reality.md`, `Physics.md`, `3D-open-world-mmorgp-game-international-standard.md`)
