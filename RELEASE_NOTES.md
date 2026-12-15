# 🏷️ Release Notes Summary (`RELEASE_NOTES.md`)

> **Project:** Voxel Realms RPG: Open World MMORPG & Castle Warfare (`v1.6.2` · Updated `14/12/2026` · Target Launch: `30/03/2030`)  
> **Sovereign Root Owner:** [`creatergame31@gmail.com`](mailto:creatergame31@gmail.com) · **License:** Apache-2.0 (Source) / EULA v1.5.0 (Service)

> For granular per-commit engineering notes, see [`CHANGELOG.md`](./CHANGELOG.md). Release evidence checklist: [`docs/releases/v1.6.2-evidence.md`](./docs/releases/v1.6.2-evidence.md).

## Current Release Candidate: `v1.6.2` (`14/12/2026`)

- **Biome Dungeon Co-Op Raids, Live PvP Arena ELO & Seasonal Alliance Diplomacy (`src/game/dungeonArenaSystem.ts`, `src/server/routes/dungeonArenaRoutes.ts`, `src/lib/apiClient.ts`, `src/lib/siegeWsClient.ts`):** Added 5 live Express 5 HTTP endpoints (`GET /api/online/arena/state`, `POST /api/online/raid/encounter`, `POST /api/online/arena/duel`, `GET /api/online/guild/tournament`, `POST /api/online/guild/diplomacy`, expanding the API surface to 55 operations across 12 modules) with deterministic fixed-point (`10,000` bps) multi-phase dungeon raids (`1P/2P/4P`), ranked PvP Arena ELO (`1v1` & `3v3`, divisions `Bronze..Sovereign`), 4-stage seasonal tournament brackets, alliance treaties, Charge-Safe USB Guard `423` enforcement, ACID ledger loot crediting, and live `/ws/siege` broadcasts.
- **3D Biome Dungeon Portals, Sovereign Coliseum PvP Ring & Procedural Spatial Audio (`src/game/dungeonArena3DVisuals.ts`, `src/game/audio.ts`, `src/components/GameCanvas.tsx`):** Mounted 3 composite 8-part grounded Biome Dungeon Portals (`Frostfang Vault`, `Obsidian Rift`, `Solar Sanctum`) and a 10-part Sovereign Coliseum PvP Arena Ring with zero-GC per-frame animation, raycast click-to-open interaction, full GPU `dispose()`, and new WebAudio fanfare/chime/horn cues.
- **Raids/Arena Console, Seasonal Diplomacy UI & Combat Strip Controls (`src/components/DungeonArenaModal.tsx`, `src/components/ClanModal.tsx`, `src/components/ActionCombatOverlay.tsx`, `src/App.tsx`):** Added the lazy-loaded `DungeonArenaModal` (Biome Raids, Live PvP Arena, and filterable Seasonal Ladder tabs), integrated the Seasonal Tournament & Alliance Diplomacy console into `ClanModal`, and added one-tap Audio Mute and Raids/Arena triggers on the action combat strip.
- **C++20 Fixed-Point Raid/ELO Parity & Cross-Stack Contracts (`cpp/ProgressionEconomyKernel.hpp`, `cpp/engine_full_suite_test.cpp`, `docs/openapi.yaml`, `docs/openapi.3.1.yaml`, `docs/asyncapi.yaml`, `CMakeLists.txt`, `vcpkg.json`, `k8s/base/deployment.yaml`):** Mirrored Biome Dungeon Raid and PvP Arena ELO fixed-point arithmetic in C++20 verified under `-Werror -Wshadow -Wconversion`, and synchronized OpenAPI `3.2.0`/`3.1.0` (55 routes), AsyncAPI `3.0.0`, K8s, and CI workflows to `v1.6.2`.

## Prior Release Candidate: `v1.6.1` (`14/12/2026`)

- **Server-Authoritative Guild War Rallies, Spirit Leyline Beacons & Tactical Pings (`src/game/guildWarSystem.ts`, `src/server/routes/guildWarRoutes.ts`, `src/lib/apiClient.ts`, `src/lib/siegeWsClient.ts`):** Added 3 live Express 5 HTTP endpoints (`GET /api/online/guild/war-state`, `POST /api/online/guild/war-rally`, `POST /api/online/guild/tactical-action`, expanding the API surface to 50 operations across 11 modules) with deterministic fixed-point (`10,000` bps) encounter resolution, 15s beacon capture cooldowns, Charge-Safe USB Guard `423` enforcement, ACID/ledger loot crediting, and live `/ws/siege` `S2C_RALLY_STATUS_SYNC` broadcasts.
- **3D Spirit Leyline Beacons, Pooled Combat VFX & Target Reticle (`src/game/guildWar3DVisuals.ts`, `src/components/GameCanvas.tsx`):** Mounted 4 composite 7-part grounded 3D Spirit Beacons with live alliance tinting and raycast selection, zero-GC pooled crescent slash arcs, ground shockwaves, damped target-lock reticle, tactical ping light columns, and damped combat FOV punch with full GPU `dispose()` cleanup.
- **Zen HUD Mode, Mobile Polish & Progression Modals (`src/App.tsx`, `src/components/ActionCombatOverlay.tsx`, `src/components/HeroModal.tsx`, `src/components/WorldBossRallyModal.tsx`, `src/components/ClanModal.tsx`):** Added one-key `[H]` / button HUD Zen Mode toggle, Hero roster search and rarity filtering, live Spirit Beacon action card & Clan War standings panel, and server-verified World Boss rally resolution with offline fallback.
- **C++20 Fixed-Point Parity & Cross-Stack Contracts (`cpp/ProgressionEconomyKernel.hpp`, `cpp/engine_full_suite_test.cpp`, `docs/openapi.yaml`, `docs/openapi.3.1.yaml`, `docs/asyncapi.yaml`, `CMakeLists.txt`, `vcpkg.json`, `k8s/base/deployment.yaml`):** Mirrored Guild War rally & Spirit Beacon capture math in C++20 `128-bit` fixed-point arithmetic verified under `-Werror -Wshadow -Wconversion`, and synchronized OpenAPI `3.2.0`/`3.1.0` (50 routes), AsyncAPI `3.0.0`, K8s, and CI workflows to `v1.6.1`.

## Prior Release Candidate: `v1.6.0` (`14/12/2026`)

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
