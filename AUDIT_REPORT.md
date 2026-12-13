# Voxel Realms RPG — Full-Spectrum 8-Pillar Technical Audit Report (Post-Phase A & Phase B Remediation)

> **Audit Configuration:** `PROJECT_STAGE = EARLY_MVP` · `TARGET_SCOPE = FULL_REPO` · `OUTPUT_FILE = AUDIT_REPORT.md`  
> **Audit & Remediation Date:** `2026-12-13` (Workspace snapshot `v1.5.0`)  
> **Remediation Summary:** All **1 Critical (`P0`)**, **6 High (`P1`)** Phase A launch blockers, and **4 Medium (`P2`)** Phase B hardening targets (`P2-SEC-01`, `P2-TEST-01`, `P2-INFRA-01`, and the client fetch-timeout slice of `P2-QUAL-01`) have been implemented, deployed (including live Firestore Rules deployment), and verified (`320/320` tests passing, `91.46%` line coverage, `npm run validate`, `npm run verify:ops`, `npm audit` `0` vulns, `bun audit` `0` vulns).

---

## 1. Executive Summary & 8-Pillar Scorecard

### Repository Fingerprint

| Attribute                   | Verified Value                                                                                                                                                                                                                |
| :-------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Application**             | `voxel-realms-rpg` (`v1.5.0`), 3D Open-World MMORPG, Castle Warfare & Immortal Cultivation Prototype                                                                                                                          |
| **Primary Stack**           | React `19.3.1`, Three.js `0.187.0`, TypeScript `7.0.2`, Vite `8.4.2`, Tailwind CSS `4.3.5`, Express `5.3.0`, Drizzle ORM `0.45.4`, PostgreSQL (`pg@8.23.1`), Firebase `13.4.0` / `firebase-admin@14.5.1`                      |
| **Native / Protocol Layer** | C++20 reference headers & unit tests (`cpp/`), OpenAPI `3.2.0` + `3.1.0` (`docs/openapi*.yaml`, 45 HTTP ops), AsyncAPI `3.0.0` (`docs/asyncapi.yaml`), FlatBuffers (`schemas/flatbuffers/`), gRPC `proto3` (`schemas/proto/`) |
| **Workspace Scale**         | `188` TS/TSX files (`src/`, `server.ts`, `scripts/`), `60` test files (`320` tests, `91.46%` line coverage / `93.14%` function coverage), `105,000+` LOC; `208` root `.md` files                                              |
| **Runtime Observed**        | Node.js `v22.23.5` (`engines.node >=22.0.0`), npm `10.9.9`, Bun `1.4.5`, `g++` (C++20)                                                                                                                                        |
| **Static Hygiene Baseline** | `0` `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `dangerouslySetInnerHTML` / `innerHTML` / `eval(` / `window.alert` / `: any` in non-test code; `npm audit` `0` vulns; `bun audit` `0` vulns                        |

### Overall Launch / Readiness Verdict: **`CONDITIONAL PASS` (0 P0 / 0 P1 Open)**

All Phase A launch blockers and Phase B security/test/CI/timeout hardening tasks are **remediated and regression-tested**. Remaining items are strictly long-horizon Phase C architectural refactors (`P2-ARCH-01`, `P2-QUAL-01` file splitting/TS ESLint, `P2-DOCS-01` root markdown archival, `P3-INFRA-01` standalone `k8s/*.yaml` consolidation) plus external staging verification (`kustomize build`, real Firebase Rules Emulator in CI, and live Cloud SQL check).

### 8-Pillar Scorecard (Open Findings Only)

|  #  | Pillar                                          |         Status         | Open P0 | Open P1 | Open P2 | Open P3 | Verified Fixes / Remaining Phase C Items                                                                                                                                                                            |
| :-: | :---------------------------------------------- | :--------------------: | :-----: | :-----: | :-----: | :-----: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
|  1  | **Architecture & System Design**                |       **Amber**        |    0    |    0    |    1    |    0    | **Fixed:** `P0-ECON-PG-01`. **Phase C:** `P2-ARCH-01` (migrate remaining JSON domains to PG before multi-replica `RollingUpdate`)                                                                                   |
|  2  | **Code Quality & Maintainability**              |       **Amber**        |    0    |    0    |    1    |    0    | **Fixed:** `P1-RACE-01`, `AbortSignal.timeout(15_000)` on all raw client `fetch()` calls. **Phase C:** `P2-QUAL-01` (god-file modularization & TS/React ESLint)                                                     |
|  3  | **Security, Privacy & Supply Chain**            |       **Green**        |    0    |    0    |    0    |    0    | **Fixed:** `P1-DOS-WS-01`, `P1-PRIV-01`, `P1-SUPPLY-01`, `P3-SEC-01`, `P2-SEC-01` (hardened & deployed `firestore.rules` with bounded progression deltas, monotonic save versions, and multi-point codex ID checks) |
|  4  | **Testing, QA & Verification**                  |       **Green**        |    0    |    0    |    0    |    0    | **Fixed:** `P2-TEST-01` (`320/320` tests pass; `auth.ts` `100%`, `adminRoutes.ts` `100%`, `dbRoutes.ts` `89.71%`, overall `91.46%` lines). Real Firebase Emulator remains an external CI staging check              |
|  5  | **Performance & Scalability**                   |       **Green**        |    0    |    0    |    0    |    0    | **Fixed:** `P1-PERF-01` (bounded SQL `LIMIT $2`, 50k TTL/FIFO caps, paginated `/api/online/status`). Vite build & `verify:ops` pass cleanly                                                                         |
|  6  | **DevOps, Infrastructure & CI/CD**              |       **Green**        |    0    |    0    |    0    |    1    | **Fixed:** `P1-OBS-01`, `P1-SUPPLY-01`, `P2-INFRA-01` (`@playwright/cli@0.1.26` pinned across Dockerfile & all 4 workflows; `bun audit` added to `security_audit.yml`). **Phase C:** `P3-INFRA-01`                  |
|  7  | **Documentation, DX & Onboarding**              |       **Amber**        |    0    |    0    |    1    |    0    | `AGENTS.md` matches all 45 HTTP ops. **Phase C:** `P2-DOCS-01` (`208` root `.md` files archival under `docs/archive/`)                                                                                              |
|  8  | **Data Integrity, Observability & Reliability** |       **Green**        |    0    |    0    |    0    |    0    | **Fixed:** `P0-ECON-PG-01`, `P1-RACE-01`, `P1-OBS-01`, `P1-PRIV-01`; `.bak` atomic failover & Prometheus Bearer auth verified                                                                                       |
|     | **TOTAL OPEN**                                  | **`CONDITIONAL PASS`** |  **0**  |  **0**  |  **3**  |  **1**  | **12 findings/slices resolved & verified; 4 non-blocking Phase C items remaining**                                                                                                                                  |

---

## 2. Verification & Command Log (Post-Phase B)

| Command                                    | Exit Code | Key Output / Takeaway                                                                                                                                             |
| :----------------------------------------- | :-------: | :---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run lint:rules && npm run test:rules` |    `0`    | `@firebase/eslint-plugin-security-rules` clean (`0` errors/warnings); hardened `firestore.rules` deployed live via `DeployRules` RPC                              |
| `npm run test:coverage`                    |    `0`    | **`320/320` tests pass** (`0` failures); `auth.ts` `100.00%`, `adminRoutes.ts` `100.00%`, `dbRoutes.ts` `89.71%`, overall **`91.46%` lines / `93.14%` functions** |
| `npm run validate`                         |    `0`    | All 6 stages passed: `lockfile:verify`, `tsc --noEmit`, `lint:rules`, `prettier --check`, `320/320` tests, `vite build` v8.4.2                                    |
| `npm run verify:ops`                       |    `0`    | Isolated live production server passed exploit resistance, 200-req/50-concurrency load, 50-peer 20Hz WS (`0` tick overruns), and SHA-256 `.bak` recovery          |
| `npm audit --audit-level=high`             |    `0`    | **`found 0 vulnerabilities`**                                                                                                                                     |
| `bun audit --audit-level=high`             |    `0`    | **`No vulnerabilities found`**                                                                                                                                    |

### Explicitly `[UNVERIFIED]` Checks (Environment Limitations)

- **Git Commit History / Branch Hygiene:** `.git` directory is not present in the workspace container.
- **Docker Build & Container Scan:** `docker` CLI is unavailable in the container (`[STATIC-ONLY]`).
- **Kubernetes Rendering (`kustomize build`):** `kubectl` and `kustomize` are unavailable in the container (`infraReadiness.test.ts` validates manifest assertions).
- **Live Cloud SQL Push & Real Firebase Rules Emulator:** No live PostgreSQL instance or JVM is attached inside this container; execute in staging CI.

---

## 3. Evidence-Backed Findings Register

### Resolved in Phase A (Verified Fixed)

- **`[FIXED] P0-ECON-PG-01` — PostgreSQL Economy Silent Double-Credit / Idempotency Bypass After 200 Transactions:** Fixed in `src/db/economyRepository.ts` (`executeEconomyMutationWithPgLock`) with `insertRes.rowCount === 0` detection, historical row hydration, `ROLLBACK` before balance mutation, and exact replay. Verified in `src/db/economyRepository.test.ts`.
- **`[FIXED] P1-DOS-WS-01` — Unauthenticated WebSocket Broadcast Amplification DoS:** Fixed in `src/server/wsGateway.ts` by broadcasting `S2C_FULL_SIEGE_SNAPSHOT` only on authenticated state mutations and unicasting on sector switches. Verified in `src/server/serverIntegration.test.ts`.
- **`[FIXED] P1-RACE-01` — Async TOCTOU Races & Partial-Failure State Corruption in VIP & Progression Routes:** Fixed via per-commander async lock queue `ctx.withCommanderLock` (`src/server/types.ts`, `src/server/createApp.ts`) across `vipRoutes.ts` and `progressionRoutes.ts` with `try/catch` (`503`) and post-ledger state commits. Verified in `src/server/serverIntegration.test.ts`.
- **`[FIXED] P1-OBS-01` — Production Prometheus Scraping Blinded (`401 Unauthorized`):** Added `VOXEL_METRICS_TOKEN` Bearer auth to `k8s/base/service-monitor.yaml`, `k8s/service-monitor.yaml`, `k8s/base/pod-monitor.yaml`, and `k8s/pod-monitor.yaml`; aligned `healthRoutes.ts` on `ctx.securityConfig.isProduction`. Verified in `src/server/infraReadiness.test.ts`.
- **`[FIXED] P1-PRIV-01` — Incomplete DSAR Data Export in PostgreSQL Mode:** Updated `GET /api/online/account/export` (`src/server/routes/privacyRoutes.ts`) to load authoritative PostgreSQL economy state via `ctx.economyService.getAccount()`. Verified in `src/server/serverIntegration.test.ts`.
- **`[FIXED] P1-SUPPLY-01` — `bun.lock` Transitive Dependency Drift & `minimatch` Override:** Synced `package.json` `overrides`, `package-lock.json`, and `bun.lock`. Both `npm audit` and `bun audit` report `0 vulnerabilities`.
- **`[FIXED] P1-PERF-01` — Unbounded PostgreSQL Ledger Scan, Unbounded In-Memory Collections, and Unpaginated Commander List:** Enforced `LIMIT $2` in `economyService.getAccount()`, 50k TTL/FIFO caps on `issuedGuestIds` and `lastGatherClaimAtByCommander`, and pagination on `GET /api/online/status`.
- **`[FIXED] P3-SEC-01` — Guest ID Entropy, Charge-Safe Sync Lock & `NODE_ENV` Consistency:** Upgraded guest IDs to 96-bit `crypto.randomBytes(12).toString('hex')` and enforced `requireChargeSafeUnlocked` on `POST /api/online/sync`.

### Resolved in Phase B (Verified Fixed)

- **`[FIXED] P2-SEC-01` — Hardened `firestore.rules` Bounded Progression, Save Version Monotonicity & Multi-Point Codex ID Validation:** Added `isValidCodexId` (`^[a-zA-Z0-9_\-]+$`, `1..64` chars) validating first, middle (`ids[ids.size() / 2]`), and last elements in `isValidCodexIdList`; enforced non-admin initial caps (`castleLevel <= 15`, `cultivationRealmIndex <= 5`, `version == 1`) and monotonic bounded update deltas (`+5` castle, `+2` realm, `+16` codex count, `version == existing().version + 1`) while preserving `isAdmin()` overrides; aligned `sanitizeCodexIds` in `src/lib/firestore.ts`; added adversarial tests in `firestore.rules.test.ts`; linted cleanly (`npm run lint:rules`) and deployed live via `DeployRules` RPC.
- **`[FIXED] P2-TEST-01` — Server/DB/Auth Coverage Expansion:** Added `src/middleware/auth.test.ts` (`auth.ts` `27.45% -> 100.00%`), `src/server/routes/dbRoutes.test.ts` (`dbRoutes.ts` `13.31% -> 89.71%`), and `src/server/routes/adminRoutes.test.ts` (`adminRoutes.ts` `29.39% -> 100.00%`), raising total suite coverage to `320/320` passing tests and `91.46%` line coverage.
- **`[FIXED] P2-INFRA-01` — Pinned `@playwright/cli` & CI `bun audit` Parity:** Pinned `@playwright/cli@0.1.26` in `Dockerfile`, `.github/workflows/ci.yml`, `.github/workflows/build.yml`, `.github/workflows/release-gates.yml`, and `.github/workflows/release.yml`, and added `oven-sh/setup-bun@v2` + `bun audit --audit-level=high` to `.github/workflows/security_audit.yml`.
- **`[PARTIALLY FIXED] P2-QUAL-01` — Client Fetch Timeout Hygiene:** Attached explicit `15_000`ms `AbortSignal.timeout` guards to all raw `fetch()` calls in `src/components/ClanTerritoryMap.tsx`, `src/hooks/useUsbJuiceJackGuard.ts`, and `src/components/AdminConsoleModal.tsx` (`src/lib/gmail.ts` already enforced `AbortSignal.timeout(15_000)`).

### Remaining Phase C Backlog (Non-Blocking Architectural / Refactor Items)

1. **`[P2-ARCH-01]` Split Persistence (`online_realm_state.json` vs. Cloud SQL) & `Recreate` Rollout Downtime:** Migrate remaining JSON-backed domains (`vipSubscriptions`, `heroesByCommander`, `moderatedPlayers`, `supportTickets`, `chargeSafeLocks`, `leaderboardEntries`) to PostgreSQL before moving from `replicas: 1 / Recreate` to `replicas >= 2 / RollingUpdate`.
2. **`[P2-QUAL-01]` God-File Modularization & TS/React ESLint Rules:** Split monolithic files (`src/App.tsx`, `AdminConsoleModal.tsx`, `omniverse.ts`, `proceduralWorld.ts`) and add `typescript-eslint` + `eslint-plugin-react-hooks` to `eslint.config.js`.
3. **`[P2-DOCS-01]` Root Markdown Sprawl (`208` Root `.md` Files):** Archive historical root design drafts under `docs/archive/` while updating cross-links and preserving canonical root docs.
4. **`[P3-INFRA-01]` Duplicate Standalone `k8s/*.yaml` Copies Outside `k8s/base/`:** Kept in exact parity via `infraReadiness.test.ts`; consolidate onto Kustomize `k8s/base/` + `k8s/overlays/*` when standalone apply workflows are retired.

---

## 4. Pre-Launch / Release Sign-Off Gate

- [x] **Phase A (`P0` & `P1`) Launch Blockers:** All 8 findings resolved, verified, and covered by automated regression tests.
- [x] **Phase B (`P2-SEC-01`, `P2-TEST-01`, `P2-INFRA-01`, Client Timeouts):** Hardened & deployed Firestore rules, expanded auth/DB/admin test coverage (`89.7%–100%`), pinned Playwright CLI across CI/Docker, added CI `bun audit`, and enforced 15s `AbortSignal.timeout` on raw client fetches.
- [ ] **External Staging Gate:** Verify `kustomize build k8s/overlays/staging`, real Firebase Rules Emulator suite in CI, and `npm run verify:e2e` against staging before production promotion.
