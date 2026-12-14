# 🗺️ Project Roadmap (`ROADMAP.md`)

This document outlines the high-level vision, engineering milestones, and upcoming feature releases for **Voxel Realms RPG: Open World MMORPG & Castle Warfare**.

- **Project Lead / Supreme Administrator:** [creatergame31@gmail.com](mailto:creatergame31@gmail.com)
- **Target Public Game Launch Date:** **`30/03/2030`** (`2030-03-30`, defined in `src/game/launchSchedule.ts`)
- **Active Source Version (`package.json`):** `1.6.0` (`14/12/2026` · **Pre-Release Candidate** — full-stack platform modernization, C++20/Android/K8s/CI upgrades, and automated 24-gate evidence prepared in `docs/releases/v1.6.0-evidence.md`; awaiting external sign-offs and signed `v1.6.0` Git tag publication via [`.github/workflows/release.yml`](./.github/workflows/release.yml))
- **Architecture Principle:** All roadmap milestones strictly follow the **Architect-First** and **Decoupled Pure-Logic (`src/game/*.ts`) + Unit-Tested (`src/game/*.test.ts`)** guardrails defined in [`ARCHITECTURE.md`](./ARCHITECTURE.md) and [`CONTRIBUTING.md`](./CONTRIBUTING.md).

---

## 🌟 Long-Term Vision

**Voxel Realms RPG** bridges three genres into a single deterministic, cross-platform 3D experience:

1. **Grand Castle Warfare & Trillion-Scale Strategy**: Progression from a Level 0 Wooden Outpost to a Level 100 Celestial Imperium Citadel commanding up to **1,000 Trillion (`10^15`)** garrisoned troops and **1 Trillion (`10^12`)** cooperative rallies.
2. **Authentic Four-Path Immortal Cultivation (Xianxia)**: Simultaneous progression across **Qi, Body, Soul, and Mind** through 23 realms (9 layers each), featuring exponential `10^ΔRealm` suppression, Heavenly Tribulations, Karma & Red-Name justice mechanics, and Master-Disciple lineage trees.
3. **Autonomous Open-World Voxel Simulation**: Real-time Three.js PBR + HDR battlefields populated by Level 1–1000 AI monsters and role-based NPCs (Guards, Blacksmiths, Caravan Merchants, Mystics, and Elders) driven by A\* obstacle pathfinding and C++20 SIMD architecture blueprints.

---

## 📅 Milestone Timeline & Release Schedule

### ✅ Implemented Codebase Milestones (`v1.0.0` – `v1.6.0`)

> Note: Versions `v1.0.0`–`v1.5.0` represent implemented feature milestones (`v1.5.0` published as initial GitHub Release); `v1.6.0` is prepared on source and tracked in [`CHANGELOG.md`](./CHANGELOG.md) and [`docs/releases/v1.6.0-evidence.md`](./docs/releases/v1.6.0-evidence.md) awaiting maintainer signed-tag publication.

| Version    | Milestone                                                                                                                                       | Key Deliverables                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |             Status             |
| :--------- | :---------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------: |
| **v1.0.0** | Core Voxel RPG Foundation                                                                                                                       | 3D Voxel terrain, Castle Levels 0–100, T1–T20 Tri-Branch Troops (`Shieldbearer`, `Shooter`, `Bomber`)                                                                                                                                                                                                                                                                                                                                                                                                                                            | Implemented (Source / No Tag)  |
| **v1.1.0** | Studio PBR + HDR & WebAudio                                                                                                                     | Procedural 2D canvas normal/bump textures, `UnrealBloomPass` HDR pipeline, procedural WebAudio synthesizer                                                                                                                                                                                                                                                                                                                                                                                                                                       | Implemented (Source / No Tag)  |
| **v1.2.0** | Autonomous World AI (Lv 1–1000)                                                                                                                 | 5 monster complexity brackets, A\* grid pathfinding around keep walls, 6 autonomous NPC roles & caravan barter                                                                                                                                                                                                                                                                                                                                                                                                                                   | Implemented (Source / No Tag)  |
| **v1.3.0** | Clan Territory Warfare & Rallies                                                                                                                | 9-sector (`A1`–`C3`) clan war map, heraldic SVG emblem editor, 600M HP Void Leviathan co-op boss                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Implemented (Source / No Tag)  |
| **v1.4.0** | Four-Path Cultivation & VIP Pass                                                                                                                | 23 Xianxia realms, Karma & Tribulation lightning, 7-day Daily Login Decrees, Veteran Scrolls, VIP Tiers 0–3                                                                                                                                                                                                                                                                                                                                                                                                                                      | Implemented (Source / No Tag)  |
| **v1.4.1** | Admin / GM / Moderator RBAC                                                                                                                     | Root account binding (`creatergame31@gmail.com`), player moderation roster, global GM decrees, live support ticket queue                                                                                                                                                                                                                                                                                                                                                                                                                         | Implemented (Source / No Tag)  |
| **v1.5.0** | Architect, Species, Omniverse, Lore, Cloud, Anti-Cheat, 3D BVH/Physics, EULA/Legal, Economy, Daily Missions, Platform HUD & 50v50 Siege Netcode | `17/11/2026` CPU ISA (`x86_64`, `ARM64 SVE2`, `Apple Silicon 128B UMA`, `RISC-V`), `SoA` DOD, Live WebGL2 `applyCrossPlatformPipeline`, Daily Cultivation Missions, Platform-Aware HUD Scaling, 3D BVH/Simplex/Cannon-es Engine, Avatar/Clone/Shadow Engine, Authoritative 20Hz 50v50 WebSocket Siege Server & Anti-Cheat, Cloud SQL PostgreSQL + Drizzle ORM, Firebase Auth + Hardened Firestore, Gmail Dispatch, 10-Article EULA & Legal Stack, 100 Playable Species, 6-Tier Cosmology + D3 Tree, Imperial Lore & `10^100`-Word Akashic Stream |      Released (`v1.5.0`)       |
| **v1.5.1** | Dependency Upgrades, Android SDK 37 Catalog, Automated Release Prep & Strict 24-Gate Governance                                                 | Latest npm runtime/dev upgrades (`@google/genai@3.9.0`, `firebase@13.5.0`, `firebase-admin@14.6.0`, `lucide-react@1.91.0`, `motion@15.0.2`, `eslint@10.17.0`, `playwright@1.66.0`), `firebase-tools@15` CI audit, Android SDK `37` + Gradle catalog upgrades, single-source `APP_RELEASE_TAG` UI/API/doc parity (`src/game/releaseMetadata.ts`), automated `release:prep` CLI, strict 24-gate + signed-tag CI checks, and `346` passing tests across `64` files                                                                                  | Implemented (Source / No Tag)  |
| **v1.6.0** | Full-Stack Platform Modernization, Toolchain Upgrade & End-to-End Release Parity                                                                | Upgraded `vite@8.4.3`, `prettier@3.10.3`, upstream `picomatch@4.0.7` override (`0` outdated, `0` vulns), C++20 `vcpkg.json` (`entt 4.0.0`, `fmt 12.1.0`, `glm 1.0.3`, `sdl2 2.32.10`, `lz4 1.11.1`, `gtest 1.18.0`) & `CMakeLists.txt` (`1.6.0`), Kustomize `5.8.3`, Cloud SQL Auth Proxy `2.28.2-alpine`, Kubernetes `v1.6.0` deployment tag, extended cross-stack parity auditing across native + K8s manifests, verified Android SDK `37` catalog, and full C++20/ops/Chromium E2E/WebGL zip certification                                    | Prepared (Awaiting Signed Tag) |

---

### 🚀 Upcoming Milestones (`v1.7.0` – `v2.0.0`)

#### Phase 1: `v1.7.0` — Procedural Immortal Secret Realms & Dungeon Delves (Q2 2027)

- **Seeded Voxel Secret Realms (`src/game/secretRealms.ts`)**:
  - Multi-floor procedural underground and astral pocket dimensions unlocked at Golden Core, Nascent Soul, and Dao Creator realms.
  - Ancient Dao Relic puzzles, elemental spirit vein capture nodes, and multi-phase Guardian Remnant bosses.
- **Expanded Sect & Lineage Diplomacy**:
  - Inter-clan alliances, tributary treaties, and cross-server Immortal Assembly tournaments.
  - Tradeable inscribed Skill Scrolls and Alchemy Pill auction house with anti-manipulation price floors.

#### Phase 2: `v1.8.0` — WebGPU Compute Shaders & 10,000-Unit Instanced Flocking (Q3 2027)

- **WebGPU Compute Pipeline with WebGL2 / Software Fallback**:
  - GPU-accelerated spatial hash grid and Boids flocking simulation for rendering 10,000+ individual soldiers during 1T rallies while maintaining a strict 1-draw-call-per-tier budget on software/mobile renderers.
- **Dynamic Seasonal & Celestial Events**:
  - Blood Moon Eclipse, Nine-Heavens Astral Tide, and Primordial Chaos Rifts that dynamically alter monster AI brackets and cultivation comprehension rates.

#### Phase 3: `v2.0.0` — Public Game Launch & Native C++20 / Vulkan Distribution (`30/03/2030`)

- **Official Public Game Launch (`30/03/2030`):**
  - Full public launch after completing private staging verification, external playtesting, distributed soak/recovery drills, independent security review, and cross-store PII deletion validation.
- **Native C++20 SIMD Shared Simulation Core (`cpp/`):**
  - Full WebAssembly (Wasm SIMD128) and native C++20 compilation of the ECS combat, A\* pathfinding, and cultivation suppression engines (`CMakeLists.txt` + `vcpkg.json`).
- **Steamworks, Google Play & iOS Production Distribution:**
  - Cloud save synchronization, cross-device account linking, and regional siege matchmaking clusters.

---

## 💡 Proposing Roadmap Features

Have an idea for a new Cultivation Path, Castle Era mechanic, or World AI behavior?

1. Open a **[Feature Request Issue](./.github/ISSUE_TEMPLATE/feature_request.md)** using our repository template.
2. Or dispatch an official proposal via the in-game **GM / Admin / Moderator Console (`Official Contact & Tickets`)** directly to **[creatergame31@gmail.com](mailto:creatergame31@gmail.com)**.
