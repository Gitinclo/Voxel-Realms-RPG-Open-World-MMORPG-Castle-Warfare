# Voxel Realms RPG — Full-Spectrum 8-Pillar Technical Audit Report (Post-Phase A Remediation)

> **Audit Configuration:** `PROJECT_STAGE = EARLY_MVP` · `TARGET_SCOPE = FULL_REPO` · `OUTPUT_FILE = AUDIT_REPORT.md`  
> **Audit & Phase A Remediation Date:** `2026-12-13` (Workspace snapshot `v1.5.0`)  
> **Remediation Summary:** All **1 Critical (`P0`)** and **6 High (`P1`)** Phase A launch blockers—plus `P3-SEC-01`—have been fixed and verified with automated regression tests (`310/310` passing), `npm run validate`, `npm run verify:ops`, `npm audit` (`0` vulnerabilities), and `bun audit` (`0` vulnerabilities).

---

## 1. Executive Summary & 8-Pillar Scorecard

### Repository Fingerprint

| Attribute                   | Verified Value                                                                                                                                                                                                                |
| :-------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Application**             | `voxel-realms-rpg` (`v1.5.0`), 3D Open-World MMORPG, Castle Warfare & Immortal Cultivation Prototype                                                                                                                          |
| **Primary Stack**           | React `19.3.1`, Three.js `0.187.0`, TypeScript `7.0.2`, Vite `8.4.2`, Tailwind CSS `4.3.5`, Express `5.3.0`, Drizzle ORM `0.45.4`, PostgreSQL (`pg@8.23.1`), Firebase `13.4.0` / `firebase-admin@14.5.1`                      |
| **Native / Protocol Layer** | C++20 reference headers & unit tests (`cpp/`), OpenAPI `3.2.0` + `3.1.0` (`docs/openapi*.yaml`, 45 HTTP ops), AsyncAPI `3.0.0` (`docs/asyncapi.yaml`), FlatBuffers (`schemas/flatbuffers/`), gRPC `proto3` (`schemas/proto/`) |
| **Workspace Scale**         | `185` TS/TSX files (`src/`, `server.ts`, `scripts/`), `57` test files (`310` tests), `104,000+` LOC across `src/`, `server.ts`, `cpp/`, `scripts/`; `208` root `.md` files                                                    |
| **Runtime Observed**        | Node.js `v22.23.5` (`engines.node >=22.0.0`), npm `10.9.9`, Bun `1.4.5`, `g++` (C++20)                                                                                                                                        |
| **Static Hygiene Baseline** | `0` `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `dangerouslySetInnerHTML` / `innerHTML` / `eval(` / `window.alert` / `: any` in non-test code; `npm audit` `0` vulns; `bun audit` `0` vulns                        |

### Overall Launch / Readiness Verdict: **`CONDITIONAL PASS` (0 P0 / 0 P1 Open)**

All Phase A launch blockers (`P0-ECON-PG-01`, `P1-DOS-WS-01`, `P1-RACE-01`, `P1-OBS-01`, `P1-PRIV-01`, `P1-SUPPLY-01`, `P1-PERF-01`, and `P3-SEC-01`) are **remediated and regression-tested**. The codebase is cleared for `EARLY_MVP` single-instance staging and closed beta rollout subject to the Phase B/C medium/low hardening items (`6 P2`, `1 P3`) and external staging verification (`kustomize build`, real Firebase Rules Emulator in CI, and live Cloud SQL check).

### 8-Pillar Scorecard (Open Findings Only)

|  #  | Pillar                                          |         Status         | Open P0 | Open P1 | Open P2 | Open P3 | Phase A Verified Fixes / Remaining Open Items                                                                                                                                                                     |
| :-: | :---------------------------------------------- | :--------------------: | :-----: | :-----: | :-----: | :-----: | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|  1  | **Architecture & System Design**                |       **Amber**        |    0    |    0    |    1    |    0    | **Fixed:** `P0-ECON-PG-01`. **Open:** `P2-ARCH-01` (split JSON/PG domains, unused `realm_snapshots`, `Recreate` rollout downtime)                                                                                 |
|  2  | **Code Quality & Maintainability**              |       **Amber**        |    0    |    0    |    1    |    0    | **Fixed:** `P1-RACE-01`. **Open:** `P2-QUAL-01` (6 god-files >17.8k LOC, no TS/React ESLint, timeout-free raw `fetch`)                                                                                            |
|  3  | **Security, Privacy & Supply Chain**            |       **Amber**        |    0    |    0    |    1    |    0    | **Fixed:** `P1-DOS-WS-01`, `P1-PRIV-01`, `P1-SUPPLY-01`, `P3-SEC-01`. **Open:** `P2-SEC-01` (Firestore client-writable progression fields & `isValidCodexIdList`)                                                 |
|  4  | **Testing, QA & Verification**                  |       **Amber**        |    0    |    0    |    1    |    0    | `310/310` tests pass (incl. new PG >200-row replay, WS DoS, concurrency, stipend retry & DSAR tests). **Open:** `P2-TEST-01` (`dbRoutes`/`middleware/auth`/`adminRoutes` coverage & real Firebase Emulator in CI) |
|  5  | **Performance & Scalability**                   |       **Green**        |    0    |    0    |    0    |    0    | **Fixed:** `P1-PERF-01` (bounded SQL `LIMIT $2`, LRU/TTL maps, paginated `/api/online/status`). Vite build `1.62s`, `verify:ops` `972.4 req/s`, `p95=48.4ms`                                                      |
|  6  | **DevOps, Infrastructure & CI/CD**              |       **Amber**        |    0    |    0    |    1    |    1    | **Fixed:** `P1-OBS-01`, `P1-SUPPLY-01`. **Open:** `P2-INFRA-01` (floating Docker/CI tags, Node 22 vs 26 skew); `P3-INFRA-01` (standalone `k8s/*.yaml` copies kept synced with `k8s/base/*`)                       |
|  7  | **Documentation, DX & Onboarding**              |       **Amber**        |    0    |    0    |    1    |    0    | `AGENTS.md` already matches all 45 HTTP ops. **Open:** `P2-DOCS-01` (`208` root `.md` files archival)                                                                                                             |
|  8  | **Data Integrity, Observability & Reliability** |       **Green**        |    0    |    0    |    0    |    0    | **Fixed:** `P0-ECON-PG-01`, `P1-RACE-01`, `P1-OBS-01`, `P1-PRIV-01`; `.bak` atomic failover & Prometheus Bearer auth verified                                                                                     |
|     | **TOTAL OPEN**                                  | **`CONDITIONAL PASS`** |  **0**  |  **0**  |  **6**  |  **1**  | **8 findings resolved & verified; 7 non-blocking P2/P3 items tracked for Phase B/C**                                                                                                                              |

---

## 2. Verification & Command Log (Post-Remediation)

| Command                                                                                                 | Exit Code | Key Output / Takeaway                                                                                                                                                                                        |
| :------------------------------------------------------------------------------------------------------ | :-------: | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run lockfile:regenerate && bun install --lockfile-only`                                            |    `0`    | Regenerated `package-lock.json` (`644` entries) and `bun.lock` (`619` packages) cleanly                                                                                                                      |
| `npm audit`                                                                                             |    `0`    | **`found 0 vulnerabilities`** (`minimatch@11.0.13`, `cross-spawn@7.1.2`, `ws@8.23.2`)                                                                                                                        |
| `bun audit`                                                                                             |    `0`    | **`No vulnerabilities found (checked 604 packages)`**                                                                                                                                                        |
| `npm run validate`                                                                                      |    `0`    | All 6 stages passed: `lockfile:verify`, `tsc --noEmit`, `lint:rules`, `prettier --check`, **`310/310` tests**, `vite build` v8.4.2 (`1.62s`, `2424` modules)                                                 |
| `npm run verify:ops`                                                                                    |    `0`    | Isolated live prod server passed exploit resistance, 200-req/50-concurrency load (`972.4 req/s`, `p50=30.4ms`, `p95=48.4ms`, `p99=54.9ms`), 50-peer 20Hz WS (`0` tick overruns), and SHA-256 `.bak` recovery |
| `g++ -std=c++20 -Wall -Wextra -Wpedantic -Werror -Wshadow -Wconversion -Wsign-conversion` (`cpp/*.cpp`) |    `0`    | Zero warnings; both C++20 engine guardrail and full suite tests passed                                                                                                                                       |

### Explicitly `[UNVERIFIED]` Checks (Environment Limitations)

- **Git Commit History / Branch Hygiene:** `.git` directory is not present in the workspace container.
- **Docker Build & Container Scan:** `docker` CLI is unavailable in the container (`[STATIC-ONLY]`).
- **Kubernetes Rendering (`kustomize build`):** `kubectl` and `kustomize` are unavailable in the container (`infraReadiness.test.ts` validates manifest assertions).
- **Live Cloud SQL Push & Real Firebase Rules Emulator:** No live PostgreSQL instance or JVM is attached inside this container; execute in staging CI.

---

## 3. Evidence-Backed Findings Register

### Resolved in Phase A (Verified Fixed)

- **`[FIXED] P0-ECON-PG-01` — PostgreSQL Economy Silent Double-Credit / Idempotency Bypass After 200 Transactions:** Fixed in `src/db/economyRepository.ts` (`executeEconomyMutationWithPgLock`) by checking `insertRes.rowCount === 0` on `INSERT INTO economy_ledger_entries ... ON CONFLICT DO NOTHING`, hydrating matching historical rows via parameterized lookup, rolling back (`ROLLBACK`) before any `UPDATE economy_accounts`, and returning the exact idempotent replay (or throwing `IdempotencyConflictError`). Verified by 205-entry replay test in `src/db/economyRepository.test.ts`.
- **`[FIXED] P1-DOS-WS-01` — Unauthenticated WebSocket Broadcast Amplification DoS:** Fixed in `src/server/wsGateway.ts` by tracking `stateMutated` and `sectorChanged`, restricting `ctx.broadcastToSector(S2C_FULL_SIEGE_SNAPSHOT)` solely to authenticated state mutations, unicasting snapshots on sector switches, and incrementing `wsFramesRejected` on unknown/no-op frames. Verified by two-peer live WebSocket test in `src/server/serverIntegration.test.ts`.
- **`[FIXED] P1-RACE-01` — Async TOCTOU Races & Partial-Failure State Corruption in VIP & Progression Routes:** Fixed via leak-free per-commander async lock queue `ctx.withCommanderLock` (`src/server/types.ts`, `src/server/createApp.ts`) wrapping `vip/activate`, `vip/stipend`, `hero-summon`, `hero-ascend`, and `gather-claim`; wrapped `vipRoutes.ts` economy awaits in `try/catch` returning HTTP `503`; moved VIP/stipend state commit after all idempotent ledger mutations succeed. Verified by concurrent `Promise.all` gather-claim and mid-loop stipend DB failure recovery tests in `src/server/serverIntegration.test.ts`.
- **`[FIXED] P1-OBS-01` — Production Prometheus Scraping Blinded (`401 Unauthorized`):** Added `authorization: { type: Bearer, credentials: { name: voxel-realms-secrets, key: VOXEL_METRICS_TOKEN } }` to `k8s/base/service-monitor.yaml`, `k8s/service-monitor.yaml`, `k8s/base/pod-monitor.yaml`, and `k8s/pod-monitor.yaml`, and switched `src/server/routes/healthRoutes.ts:26` to `!ctx.securityConfig.isProduction`. Verified in `src/server/infraReadiness.test.ts`.
- **`[FIXED] P1-PRIV-01` — Incomplete DSAR Data Export in PostgreSQL Mode:** Updated `GET /api/online/account/export` (`src/server/routes/privacyRoutes.ts`) to `async` and fetch authoritative PostgreSQL economy data via `await ctx.economyService.getAccount(session.commanderId)` with structured `503` handling on DB outage. Verified in `src/server/serverIntegration.test.ts`.
- **`[FIXED] P1-SUPPLY-01` — `bun.lock` Transitive Dependency Drift & `minimatch` Override:** Updated `package.json` `overrides` (`minimatch@11.0.13`, `cross-spawn@7.1.2`, `ws@8.23.2`) and regenerated `package-lock.json` and `bun.lock`. Both `npm audit` and `bun audit` now report `0 vulnerabilities`.
- **`[FIXED] P1-PERF-01` — Unbounded PostgreSQL Ledger Scan, Unbounded In-Memory Collections, and Unpaginated Commander List:** Added `ORDER BY seq DESC LIMIT $2` (default `200`, max `500`) to `economyService.getAccount()`, capped `issuedGuestIds` (`authRoutes.ts`) and `lastGatherClaimAtByCommander` (`progressionRoutes.ts`) at `50,000` entries with TTL/FIFO eviction, and paginated `GET /api/online/status` (`limit`/`offset`, default `50`, max `200`). Verified in `src/server/serverIntegration.test.ts`.
- **`[FIXED] P3-SEC-01` — Guest ID Entropy, Charge-Safe Sync Lock & `NODE_ENV` Consistency:** Upgraded guest IDs to 96-bit `crypto.randomBytes(12).toString('hex')` (`authRoutes.ts`), added `requireChargeSafeUnlocked` to `POST /api/online/sync` (`onlineRoutes.ts`), and standardized `healthRoutes.ts` on `ctx.securityConfig.isProduction`. Verified in `src/server/serverIntegration.test.ts`.

### Remaining Open Medium (`P2`) & Low (`P3`) Findings (Phase B / Phase C)

1. **`[P2-TEST-01]` Server/DB/Auth Coverage Expansion & Real Firebase Rules Emulator in CI:** Expand coverage on `src/server/routes/dbRoutes.ts` (`13.31%`), `src/middleware/auth.ts` (`27.45%`), and `src/server/routes/adminRoutes.ts` (`29.39%`) above `75%`, and execute real `@firebase/rules-unit-testing` against the Firestore Emulator in GitHub Actions CI.
2. **`[P2-SEC-01]` Client-Writable Progression Fields & Partial Array Validation in `firestore.rules`:** `firestore.rules:124-135` (`isValidCodexIdList`) checks only first/last array elements, and `firestore.rules:326-341, 383-400` permit authenticated owners to write progression fields directly. Migrate competitive profile/save writes behind Admin SDK endpoints.
3. **`[P2-QUAL-01]` God-Files, Missing TS/React ESLint Rules & Timeout-Free Raw `fetch()`:** Split monolithic files (`src/App.tsx`, `AdminConsoleModal.tsx`, `omniverse.ts`, `proceduralWorld.ts`), add `typescript-eslint` + `eslint-plugin-react-hooks` to `eslint.config.js`, and enforce `AbortSignal.timeout` on raw `fetch()` calls.
4. **`[P2-ARCH-01]` Split Persistence (`online_realm_state.json` vs. Cloud SQL), Unused `realm_snapshots` Table & `Recreate` Rollout Downtime:** Migrate remaining JSON-backed domains (`vipSubscriptions`, `heroesByCommander`, `moderatedPlayers`, `supportTickets`, `chargeSafeLocks`, `leaderboardEntries`) to PostgreSQL before moving from `replicas: 1 / Recreate` to `replicas >= 2 / RollingUpdate`.
5. **`[P2-INFRA-01]` Unpinned Floating Docker/CI Tool Tags & Node 22 vs. 26 Skew:** Pin `Dockerfile` base images (`node:26-alpine`, `nginx:1.31-alpine`) by `@sha256:` digest, pin `@playwright/cli` in `.github/workflows/ci.yml`, and align `.nvmrc` / CI / Docker Node versions. _(Note: `k8s/base/deployment.yaml` already mounts the `cloud-sql-proxy` sidecar, verified by `infraReadiness.test.ts:73`.)_
6. **`[P2-DOCS-01]` Root Markdown Sprawl (`208` Root `.md` Files):** Archive historical root design drafts under `docs/archive/` while preserving canonical root docs (`README.md`, `AGENTS.md`, `AUDIT_REPORT.md`, `DEPLOYMENT.md`, `SECURITY.md`, `EULA.md`, `LEGAL.md`, `LICENSE.md`, `CHANGELOG.md`).
7. **`[P3-INFRA-01]` Duplicate Standalone `k8s/*.yaml` Copies Outside `k8s/base/`:** Currently kept in exact parity via `infraReadiness.test.ts`; consolidate onto Kustomize `k8s/base/` + `k8s/overlays/*` when standalone apply workflows are retired.

---

## 4. Pre-Launch / Release Sign-Off Gate

- [x] **`[P0-ECON-PG-01]` Resolved & Proven:** PostgreSQL idempotency check prevents duplicate balance updates after >200 ledger entries (`src/db/economyRepository.test.ts`).
- [x] **`[P1-DOS-WS-01]` Resolved & Proven:** Unauthenticated/invalid `/ws/siege` frames never trigger `S2C_FULL_SIEGE_SNAPSHOT` broadcasts (`src/server/serverIntegration.test.ts`).
- [x] **`[P1-RACE-01]` Resolved & Proven:** Per-commander async locking protects VIP activation, VIP stipends, hero summons, hero ascension, and node harvests; all `vipRoutes.ts` awaits handle errors cleanly without partial commits (`src/server/serverIntegration.test.ts`).
- [x] **`[P1-OBS-01]` Resolved & Proven:** `ServiceMonitor` and `PodMonitor` authenticate scrapes with `VOXEL_METRICS_TOKEN` (`src/server/infraReadiness.test.ts`).
- [x] **`[P1-PRIV-01]` Resolved & Proven:** `GET /api/online/account/export` returns complete PostgreSQL `economyAccount` balances and ledger entries (`src/server/serverIntegration.test.ts`).
- [x] **`[P1-SUPPLY-01]` Resolved & Proven:** `npm audit` and `bun audit` both report `0 vulnerabilities` with `package-lock.json` and `bun.lock` synchronized.
- [x] **`[P1-PERF-01]` Resolved & Proven:** `economyService.getAccount()` enforces bounded SQL `LIMIT $2`, in-memory tracking maps have `50,000`-entry TTL/FIFO caps, and `GET /api/online/status` is paginated (`src/server/serverIntegration.test.ts`).
- [ ] **External Staging Gate:** Verify `kustomize build k8s/overlays/staging`, real Firebase Rules Emulator suite in CI, and `npm run verify:e2e` against staging before production promotion.
