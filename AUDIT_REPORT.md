# Voxel Realms RPG — Full-Spectrum 8-Pillar Technical Audit Report (`v1.6.0`)

> **Audit Configuration:** `PROJECT_STAGE = RELEASE_CANDIDATE` · `TARGET_SCOPE = FULL_REPO` · `OUTPUT_FILE = AUDIT_REPORT.md`  
> **Audit & Remediation Date:** `2026-12-14` (Workspace snapshot `v1.6.0`)  
> **Remediation Summary:** Completed full 8-pillar audit across architecture, code quality, security/Firestore/auth, testing/C++20/API contracts, 3D rendering performance, deployment/Docker/Kubernetes/CI, documentation, and observability. All `P1`, `P2`, and CI drift findings discovered during the `v1.6.0` audit (`P1-SEC-REV-01`, `P1-PERF-3D-01`, `P2-SEC-FS-01`, `P2-PERF-FS-01`, `P2-QUAL-UI-01`, `P3-CI-01`) have been fixed, regression-tested, deployed (Firestore rules), and verified end-to-end.

---

## 1. Executive Summary & 8-Pillar Scorecard

### Repository Fingerprint

| Attribute                   | Verified Value                                                                                                                                                                                                                |
| :-------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Application**             | `voxel-realms-rpg` (`v1.6.0`), 3D Open-World MMORPG, Castle Warfare & Immortal Cultivation Prototype                                                                                                                          |
| **Primary Stack**           | React `19.3.1`, Three.js `0.187.0`, TypeScript `7.0.2`, Vite `8.4.3`, Tailwind CSS `4.3.6`, Express `5.3.0`, Drizzle ORM `0.45.4`, PostgreSQL (`pg@8.23.1`), Firebase `13.5.0` / `firebase-admin@14.6.0`                      |
| **Native / Protocol Layer** | C++20 reference headers & unit tests (`cpp/`), OpenAPI `3.2.0` + `3.1.0` (`docs/openapi*.yaml`, 47 HTTP ops), AsyncAPI `3.0.0` (`docs/asyncapi.yaml`), FlatBuffers (`schemas/flatbuffers/`), gRPC `proto3` (`schemas/proto/`) |
| **Runtime Observed**        | Node.js `v22.23.5` (`.nvmrc: 22`, `engines.node >=22.0.0`), npm `10.9.9`, Bun `1.4.5`, `g++` (C++20 strict `-Wall -Wextra -Wpedantic -Werror -Wshadow -Wconversion`)                                                          |
| **Static Hygiene Gate**     | Enforced automatically via `npm run lint:hygiene` inside `npm run validate`: `0` forbidden patterns, `0` `: any` in production code, `100%` `AbortSignal` timeout coverage on client fetches, `0` npm/Bun audit vulns         |

### Overall Launch / Readiness Verdict: **`PASS (READY FOR STAGING PROMOTION)` (0 P0 / 0 P1 / 0 P2 Open)**

Every critical, high, and medium audit finding has been resolved and locked behind automated unit/integration tests, live Firestore rules deployment, C++20 strict compilation, live ops checks, and real headless Chromium E2E verification. Only `P3-INFRA-01` (keeping standalone `k8s/*.yaml` copies in exact byte-for-byte parity with `k8s/base/*` until standalone apply workflows are retired) and external staging/production release gates (`docs/releases/v1.6.0-evidence.md`, 0/24 external gates) remain before public tagging.

### 8-Pillar Scorecard

|  #  | Pillar                                          |   Status   | Open P0 | Open P1 | Open P2 | Open P3 | Verified Remediation Summary                                                                                                                                                                                                         |
| :-: | :---------------------------------------------- | :--------: | :-----: | :-----: | :-----: | :-----: | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|  1  | **Architecture & System Design**                | **Green**  |    0    |    0    |    0    |    0    | PostgreSQL ACID economy (`SELECT ... FOR UPDATE`) + `realm_snapshots` write-through, startup `hydrateFromPg()`, graceful shutdown flush, and 100% HTTP/AsyncAPI/FlatBuffers/gRPC contract parity                                     |
|  2  | **Code Quality & Maintainability**              | **Green**  |    0    |    0    |    0    |    0    | **Fixed `P2-QUAL-UI-01`:** Removed distracting `animate-pulse` status dots across 5 UI components; zero `dangerouslySetInnerHTML`/`innerHTML`/`eval`/`sql.raw`/`any` (`npm run lint:hygiene` clean)                                  |
|  3  | **Security, Privacy & Supply Chain**            | **Green**  |    0    |    0    |    0    |    0    | **Fixed `P1-SEC-REV-01` & `P2-SEC-FS-01`:** Privileged routes fail closed (`HTTP 503`) on degraded Redis revocation store; `saveId`/`ticketId` `<=64`-char regex enforced & deployed live in `firestore.rules`; `0` audit vulns      |
|  4  | **Testing, QA & Verification**                  | **Green**  |    0    |    0    |    0    |    0    | `349/349` automated tests across `64` files (+3 new audit regression tests), C++20 strict `-Werror` tests, live ops suite, and `6/6` real Chromium E2E checks (`0` console errors, `0.00%–0.03%` modal visual diffs)                 |
|  5  | **Performance & Scalability**                   | **Green**  |    0    |    0    |    0    |    0    | **Fixed `P1-PERF-3D-01` & `P2-PERF-FS-01`:** Disposed replaced Three.js meshes/materials/scene cleanly, cached animation refs, eliminated per-frame JSON diffing, fixed tab-switch blank terrain, trimmed redundant Firestore writes |
|  6  | **DevOps, Infrastructure & CI/CD**              | **Green**  |    0    |    0    |    0    |    1    | **Fixed `P3-CI-01`:** Updated stale `v1.5.0` examples in `deploy-staging.yml` & `stale_issues.yml`; verified byte-for-byte parity between `k8s/*.yaml` and `k8s/base/*`; `13/13` cross-stack version parity (`release:prep`)         |
|  7  | **Documentation, DX & Onboarding**              | **Green**  |    0    |    0    |    0    |    0    | Aligned `firebase-blueprint.json` (`cultivationRealmIndex` `0..59`, server/admin `/leaderboards` authority), refreshed `AUDIT_REPORT.md` and `docs/releases/v1.6.0-evidence.md` with fresh `v1.6.0` outputs                          |
|  8  | **Data Integrity, Observability & Reliability** | **Green**  |    0    |    0    |    0    |    0    | Exposed `voxel_coordination_errors_total` on `/metrics` and `coordinationErrors` on `/api/ops/readiness`; SHA-256 verified disk `.bak` failover + PostgreSQL `realm_snapshots` + hash-chained economy/audit logs                     |
|     | **TOTAL OPEN**                                  | **`PASS`** |  **0**  |  **0**  |  **0**  |  **1**  | **All `v1.6.0` audit remediations verified; only low-priority `P3-INFRA-01` K8s parity copy tracked**                                                                                                                                |

---

## 2. `v1.6.0` Audit Findings & Verified Remediations

- **`[FIXED] P1-SEC-REV-01` — Fail-Closed Privileged Access on Degraded Redis Revocation Store:**
  - _Root Cause:_ `RedisRestCoordinationStore.isSessionRevokedAsync()` previously swallowed non-200 HTTP responses and fetch/timeout exceptions silently, allowing privileged routes (`/api/admin/*`, `/api/ops/readiness`, `/metrics`, or staff sessions) to fail open without telemetry during a Redis REST outage.
  - _Fix:_ Added structured `checkSessionRevocationAsync(): Promise<RevocationCheckResult>` (`{ revoked, degraded, error }`) in `src/server/coordinationStore.ts`; wired `opsCounters.coordinationErrors` in `src/server/types.ts`, `src/server/createApp.ts`, and `src/server/routes/healthRoutes.ts` (`voxel_coordination_errors_total` + `/api/ops/readiness`); enforced fail-closed `HTTP 503` (plus `AUTHZ_DENIED` security audit entry) whenever Redis revocation checks degrade on privileged endpoints or staff sessions.
  - _Verification:_ Added unit & live HTTP server regression tests in `src/server/coordinationStore.test.ts` proving `/api/admin/state` returns `200` when Redis is healthy and fails closed with `503` + `coordinationErrors === 1` when Redis degrades.
- **`[FIXED] P1-PERF-3D-01` — Three.js GPU Resource Leaks, Per-Frame GC/Lookup Churn & Tab-Switch Blank Terrain:**
  - _Root Cause:_ In `src/components/GameCanvas.tsx`, rebuilding `castleMesh` or `playerMesh` removed old groups from the scene without disposing their `BufferGeometry`/`Material` instances; the 60 FPS loop called `getObjectByName(...)` 10+ times per frame and `JSON.stringify(playerAppearance)` every frame; and `onVisibilityChange` / `onWebGlContextLost` called `chunkStreamer.disposeAll()` without resetting `lastStreamedChunkKey`, leaving terrain blank after tab restoration until crossing a 256m chunk boundary.
  - _Fix:_ Tagged module-cached geometries in `src/game/proceduralWorld.ts` (`userData.sharedCachedGeometry = true`); exported `disposeObject3DResources(root)` in `src/game/openWorld3DEngine.ts` (preserving shared cached geometries and singleton procedural `CanvasTexture`s while freeing owned geometries/materials); updated `src/components/GameCanvas.tsx` to dispose replaced castle/player groups and full scene/environment on unmount, cache animated mesh refs on build, use reference-equality fast-path for `playerAppearance`, and reset `lastStreamedChunkKey = ''` after `chunkStreamer.disposeAll()`.
  - _Verification:_ Added `disposeObject3DResources` unit test in `src/game/openWorld3DEngine.test.ts` and verified live 3D canvas rendering with `0` console errors in headless Chromium E2E.
- **`[FIXED] P2-SEC-FS-01` — Firestore Document ID Length Enforcement & Blueprint Parity:**
  - _Root Cause:_ `firestore.rules` did not bound `saveId` (`/users/{userId}/saves/{saveId}`) or `ticketId` (`/supportTickets/{ticketId}`) length/charset to `1..64` safe characters, and `firebase-blueprint.json` had minor description drift on `cultivationRealmIndex` (`0..59`) and `/leaderboards/{commanderId}` server/admin write authority.
  - _Fix:_ Added `isValidShortId(id)` (`size() >= 1 && size() <= 64 && matches('^[a-zA-Z0-9_\\-]+$')`) to `firestore.rules`, aligned `firebase-blueprint.json`, added emulator assertion #12 in `scripts/verify-firestore-emulator.mjs`, validated with `npm run lint:rules`, and deployed the hardened rules live to Firebase.
- **`[FIXED] P2-PERF-FS-01` — Eliminated Redundant Firestore Writes & Guaranteed Permission-Denied Leaderboard Calls:**
  - _Root Cause:_ `src/lib/firestore.ts` issued an unconditional `updateDoc(privateRef)` on every login even when verified email had not changed, and non-admin players triggered direct Firestore writes to `/leaderboards/{commanderId}` (which `firestore.rules` intentionally restricts to admin/server pipelines), burning quota and generating noisy denied-write errors.
  - _Fix:_ Skipped no-op `updateDoc(privateRef)` when `verifiedEmail` is unchanged, and gated direct client Firestore writes in `publishGlobalLeaderboardEntry` to the bootstrapped admin account while regular commanders sync authoritatively via `/api/online/leaderboard/sync`.
- **`[FIXED] P2-QUAL-UI-01` — Removed Distracting Pulsing Status Indicators:**
  - _Fix:_ Removed unnecessary `animate-pulse` utility classes from `src/App.tsx`, `src/components/ClanTerritoryMap.tsx`, `src/components/HeroModal.tsx`, `src/components/DailyLoginModal.tsx`, and `src/components/CultivationModal.tsx`.
- **`[FIXED] P3-CI-01` — Synced Stale `v1.5.0` Workflow References:**
  - _Fix:_ Updated `v1.5.0-rc.1 -> v1.6.0-rc.1` in `.github/workflows/deploy-staging.yml` and `v1.5.0+ -> v1.6.0+` in `.github/workflows/stale_issues.yml`.
- **`[TRACKED] P3-INFRA-01` — Standalone `k8s/*.yaml` Parity Copies:**
  - Verified byte-for-byte identical to `k8s/base/*` and continuously guarded by `src/server/infraReadiness.test.ts` until standalone manifest apply workflows are retired in favor of Kustomize overlays.

---

## 3. Full Verification & Release Gate Status (`2026-12-14`)

- [x] **Cross-Stack Release Prep (`npm run release:prep` / `release:check`):** `13/13` SemVer `1.6.0` (`v1.6.0`) parity across web, API contracts, C++20 `vcpkg`/`CMake`, K8s, and docs; `npm run release:check` properly fails closed (exit `1`) while the 24 external staging/soak/legal/signing gates remain pending.
- [x] **Automated Unit, Integration, Hygiene & Build Suite (`npm run validate`):** `lockfile:verify`, `tsc --noEmit`, `eslint firestore.rules`, `lint:hygiene`, `format:check`, **`349/349` passing tests (`64` files)**, and Vite `8.4.3` production build (`2447` modules, `1.50s`) all passed with exit code `0`.
- [x] **Native C++20 Strict Guardrail & Full-Suite Tests:** Compiled and ran `cpp/engine_guardrail_test.cpp` and `cpp/engine_full_suite_test.cpp` with `g++ -std=c++20 -O2 -Wall -Wextra -Wpedantic -Werror -Wshadow -Wconversion` — **PASS** (`10,000` AOI cohorts, `9232B` delta vs `25616B` snapshot, HDR10+ PQ, Android JNI, USB Guard, `1,000T` Castle math).
- [x] **Live Authoritative Ops & Dependency Audits (`npm run verify:ops`, `npm audit`, `bun audit`):** Exploit resistance (`401`/`403`/`409`/`429`, CSRF, `__proto__`, prod God-Mode isolation) and SHA-256 `.bak` crash recovery passed; load benchmark achieved **`1010.8 req/s`** (`p50=28.6ms`, `p95=52.8ms`, `p99=57.4ms`, `50` WS peers @ `20Hz`, `0` overruns); `0` vulnerabilities across `npm audit --audit-level=moderate` and `bun audit --audit-level=moderate` (`600` packages).
- [x] **Real Headless Chromium E2E Suite (`scripts/verify-e2e-browser.sh`):** Passed all `6/6` checks against isolated production server (`0` console errors, `0.00%–0.03%` modal visual diffs across all 6 modals, reload recovery, `390×844` mobile layout check, fail-closed `401`, server-authoritative ledger guards, PII erasure, and live `/ws/siege` disconnect/reconnect).
- [x] **Offline WebGL Release Packaging (`npm run release:package`):** Built `release-assets/VoxelRealmsRPG-v1.6.0-WebGL.zip` (`46` files, `0.98 MiB`, `base=./`) with verified SHA-256 (`5f5589bbd5a1c3d48e2c4c7f1d3a97fb213aa9af4413e298485c1197c40207c6`).
- [ ] **External Staging, 4-Hour Soak, Pentest, Legal & Signed Tag Gates:** Tracked in [`docs/releases/v1.6.0-evidence.md`](./docs/releases/v1.6.0-evidence.md) (`0/24` external gates, `0/4` independent sign-offs).
