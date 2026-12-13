# Voxel Realms RPG — Full-Spectrum 8-Pillar Technical Audit Report

> **Audit Configuration:** `PROJECT_STAGE = EARLY_MVP` · `AUDIT_MODE = READ_ONLY_AUDIT` · `TARGET_SCOPE = FULL_REPO` · `OUTPUT_FILE = AUDIT_REPORT.md`  
> **Audit Date:** `2026-12-12` (Workspace snapshot `v1.5.0`)  
> **Non-Mutation Guarantee:** Zero application source files, configurations, lockfiles, or Kubernetes manifests were modified during this audit. Only `AUDIT_REPORT.md` was written.

---

## 1. Executive Summary & 8-Pillar Scorecard

### Repository Fingerprint

| Attribute                   | Verified Value                                                                                                                                                                                                                        |
| :-------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Application**             | `voxel-realms-rpg` (`v1.5.0`), 3D Open-World MMORPG, Castle Warfare & Immortal Cultivation Prototype                                                                                                                                  |
| **Primary Stack**           | React `19.3.1`, Three.js `0.187.0`, TypeScript `7.0.2`, Vite `8.4.2`, Tailwind CSS `4.3.5`, Express `5.3.0`, Drizzle ORM `0.45.4`, PostgreSQL (`pg@8.23.1`), Firebase `13.4.0` / `firebase-admin@14.5.1`                              |
| **Native / Protocol Layer** | C++20 reference headers & unit tests (`cpp/`), OpenAPI `3.2.0` + `3.1.0` (`docs/openapi*.yaml`, 45 HTTP ops), AsyncAPI `3.0.0` (`docs/asyncapi.yaml`), FlatBuffers (`schemas/flatbuffers/`), gRPC `proto3` (`schemas/proto/`)         |
| **Workspace Scale**         | `185` TS/TSX files (`src/`, `server.ts`, `scripts/`), `57` test files (`308` tests), `103,971` LOC across `src/`, `server.ts`, `cpp/`, `scripts/`; `208` root `.md` files                                                             |
| **Runtime Observed**        | Node.js `v22.23.5` (`engines.node >=22.0.0`), npm `10.9.9`, Bun `1.4.5`, `g++` (C++20)                                                                                                                                                |
| **Static Hygiene Baseline** | `0` `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `dangerouslySetInnerHTML` / `innerHTML` / `eval(` / `window.alert` / `: any` in non-test code; `npm run validate` + `npm run verify:ops` + C++20 strict tests all exit `0` |

### Overall Launch / Readiness Verdict: **`BLOCKED`**

Although the repository has strong foundational engineering—strict TypeScript 7 (`0` suppressions), 308 passing automated tests (`89.85%` overall line coverage), fail-closed HMAC/Firebase session auth, and clean C++20 strict compilation—**live production launch is `BLOCKED`** by **1 Critical (`P0`) data-integrity/economy exploit** and **6 High (`P1`) security, concurrency, privacy, observability, supply-chain, and scalability defects** verified directly in the current codebase.

### Top 5 Systemic Risks

1. **`[P0-ECON-PG-01]` PostgreSQL Economy Silent Double-Credit / Idempotency Bypass After 200 Transactions:** `executeEconomyMutationWithPgLock` only hydrates the latest `200` ledger entries (`LIMIT 200`) into `idempotencyIndex`, ignores `rowCount === 0` on `INSERT ... ON CONFLICT DO NOTHING`, and unconditionally executes `UPDATE economy_accounts` + `COMMIT`. Replaying any older `idempotencyKey` mints currency again without writing a ledger entry, permanently breaking ledger-to-balance integrity.
2. **`[P1-DOS-WS-01]` Unauthenticated WebSocket Broadcast Amplification DoS (`/ws/siege`):** Sending a 2-byte `{}` frame from an unauthenticated socket bypasses command auth and unconditionally broadcasts a full ~25 KB `S2C_FULL_SIEGE_SNAPSHOT` to every peer in the sector (up to 80 full-sector broadcasts/sec per IP).
3. **`[P1-RACE-01]` Async TOCTOU Races & Partial-Failure Commits Across VIP & Progression Routes:** VIP activation, daily VIP stipends, hero summons, and node harvests read mutable state before `await ctx.economyService.mutateAccount(...)` without per-commander serialization; concurrent requests can double-debit, duplicate deterministic hero pulls, or double-harvest nodes, and `vipRoutes.ts` lacks `try/catch` around DB mutations.
4. **`[P1-OBS-01]` Production Prometheus Scraping Blinded (`401 Unauthorized`):** Production `GET /metrics` enforces `Authorization: Bearer <VOXEL_METRICS_TOKEN>`, but neither `k8s/base/service-monitor.yaml` nor `k8s/base/pod-monitor.yaml` configures authentication credentials—silencing all production alerts and `20Hz` tick telemetry.
5. **`[P1-PRIV-01]` + `[P1-SUPPLY-01]` Broken PostgreSQL DSAR Export & `bun.lock` High/Critical Drift:** `GET /api/online/account/export` ignores PostgreSQL economy records (`economyAccount: null` in Postgres mode), while `bun.lock` lags `package-lock.json` on `cross-spawn@7.0.6` (1 Critical, 2 High) and `ws@8.22.0` (1 High DoS).

### 8-Pillar Scorecard

_(Each finding is counted once under its primary pillar so totals match Section 3 exactly: **1 P0, 6 P1, 6 P2, 2 P3 = 15 findings**.)_

|  #  | Pillar                                          |    Status     |  P0   |  P1   |  P2   |  P3   | Key Evidence / Notes                                                                                                                                                                                                |
| :-: | :---------------------------------------------- | :-----------: | :---: | :---: | :---: | :---: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
|  1  | **Architecture & System Design**                |    **Red**    |   1   |   0   |   1   |   0   | `P0-ECON-PG-01` (Postgres ledger/balance split after 200 rows); `P2-ARCH-01` (split JSON/PG state, unused `realm_snapshots`, `Recreate` rollout downtime)                                                           |
|  2  | **Code Quality & Maintainability**              |    **Red**    |   0   |   1   |   1   |   0   | `P1-RACE-01` (async TOCTOU & uncaught VIP awaits); `P2-QUAL-01` (6 god-files >17.8k LOC, no TS/React ESLint, timeout-free raw `fetch`)                                                                              |
|  3  | **Security, Privacy & Supply Chain**            |    **Red**    |   0   |   3   |   1   |   1   | `P1-DOS-WS-01` (WS amplification), `P1-PRIV-01` (PG DSAR omission), `P1-SUPPLY-01` (`bun.lock` advisories); `P2-SEC-01` (Firestore client-writable stats); `P3-SEC-01` (44-bit guest ID, sync lock gap)             |
|  4  | **Testing, QA & Verification**                  |   **Amber**   |   0   |   0   |   1   |   0   | 308/308 tests pass (`89.85%` overall), but `wsGateway` (`8.15%`), `dbRoutes` (`13.31%`), `middleware/auth` (`27.45%`), and simulated `firestore.rules.test.ts` leave network/DB edges thinly covered (`P2-TEST-01`) |
|  5  | **Performance & Scalability**                   |   **Amber**   |   0   |   1   |   0   |   0   | `P1-PERF-01` (unbounded `SELECT` on `economy_ledger_entries`, unbounded in-memory `Set`/`Map`, unpaginated `/api/online/status`); Vite build clean (`1.86s`, `index.js` `220.67 kB` gzip)                           |
|  6  | **DevOps, Infrastructure & CI/CD**              |   **Amber**   |   0   |   0   |   1   |   1   | `P2-INFRA-01` (unpinned Docker/CI tags, Node 22 vs 26 skew, Cloud SQL proxy sidecar/port 5432 mismatch); `P3-INFRA-01` (duplicate root `k8s/*.yaml`); cross-impacted by `P1-OBS-01` & `P1-SUPPLY-01`                |
|  7  | **Documentation, DX & Onboarding**              |   **Amber**   |   0   |   0   |   1   |   0   | `P2-DOCS-01` (`208` root `.md` files, `AGENTS.md` 38 vs 45 ops drift, previously contradictory `AUDIT_REPORT.md`); `README.md` and `docs/openapi.yaml` are otherwise well-structured                                |
|  8  | **Data Integrity, Observability & Reliability** |    **Red**    |   0   |   1   |   0   |   0   | `P1-OBS-01` (401 Prometheus scrape blindness); cross-impacted by `P0-ECON-PG-01`, `P1-RACE-01`, `P1-PRIV-01`; `.bak` atomic disk failover verified clean                                                            |
|     | **TOTAL**                                       | **`BLOCKED`** | **1** | **6** | **6** | **2** | **15 verified findings**                                                                                                                                                                                            |

---

## 2. Verification & Command Log

Every command below was executed directly against the current workspace in read-only mode:

| Command                                                                                                                                                                                            | Exit Code | Key Output / Takeaway                                                                                                                                                                                                                                          |
| :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `node -v && npm -v && bun -v`                                                                                                                                                                      |    `0`    | Node `v22.23.5`, npm `10.9.9`, Bun `1.4.5`                                                                                                                                                                                                                     |
| `git rev-parse --is-inside-work-tree`                                                                                                                                                              |   `128`   | `fatal: not a git repository` (`.git` absent in container snapshot)                                                                                                                                                                                            |
| `for tool in docker kubectl kustomize cmake java g++ clang++; ...`                                                                                                                                 |    `0`    | `g++: YES`; `docker`, `kubectl`, `kustomize`, `cmake`, `java`, `clang++`: `NO`                                                                                                                                                                                 |
| Static signals scan (`grep` across `src/`, `server.ts`, `scripts/`)                                                                                                                                |    `0`    | `185` TS/TSX files, `57` test files, `103,971` LOC, `208` root `.md` files; `0` `@ts-ignore`/`eslint-disable`/`dangerouslySetInnerHTML`/`innerHTML`/`eval(`/`: any` in non-test code; `22` `localStorage` calls; `45` OpenAPI ops matching `45` Express routes |
| Hardcoded secret regex scan (`AIza...`, `sk-...`, `PRIVATE KEY`)                                                                                                                                   |    `0`    | `0` private secrets found; only public browser Firebase `apiKey` in `firebase-applet-config.json` (expected for Firebase Web SDK)                                                                                                                              |
| `npm run validate`                                                                                                                                                                                 |    `0`    | All 6 stages passed: `lockfile:verify`, `tsc --noEmit`, `lint:rules`, `prettier --check`, `308/308` tests (`26.7s`), `vite build` v8.4.2 (`1.86s`, `2424` modules)                                                                                             |
| `npm run verify:ops`                                                                                                                                                                               |    `0`    | Isolated live prod server passed exploit resistance, 200-req/50-concurrency load (`863 req/s`, `p50=32.1ms`, `p95=54.9ms`, `p99=59.8ms`), 50-peer 20Hz WS (`0` tick overruns), and SHA-256 `.bak` crash recovery                                               |
| `npm run test:coverage`                                                                                                                                                                            |    `0`    | `308/308` tests passed; overall coverage `89.85%` lines, `74.98%` branches, `91.66%` functions; exposed server/WS/DB/auth coverage gaps (`8.15%`–`50.70%`)                                                                                                     |
| `npm audit`                                                                                                                                                                                        |    `1`    | `1 low` vulnerability (`minimatch@11.0.9` — `GHSA-3924-r96c-gp9w`, pinned via `package.json:91` `overrides`); `0` moderate/high/critical in `package-lock.json`                                                                                                |
| `bun audit`                                                                                                                                                                                        |    `1`    | **`5` vulnerabilities (`1 critical`, `3 high`, `1 low`)** in `bun.lock`: `cross-spawn@7.0.6` (1 Crit, 2 High), `ws@8.22.0` (1 High DoS), `minimatch@11.0.9` (1 Low)                                                                                            |
| `g++ -std=c++20 -Wall -Wextra -Wpedantic -Werror -Wshadow -Wconversion -Wsign-conversion` on `cpp/engine_guardrail_test.cpp` & `cpp/engine_full_suite_test.cpp` (executed & temp binaries removed) |    `0`    | Zero warnings; `[PASS] C++20 Engine Suite: 10,000 AOI cohorts, 9232B delta vs 25616B snapshot, HDR10+ PQ, Android JNI, USB Guard, 1,000T Castle math OK`                                                                                                       |

### Explicitly `[UNVERIFIED]` Checks (Environment Limitations)

- **Git Commit History / Branch Hygiene:** `.git` directory is not present in the workspace container.
- **Docker Image Build & Container Vulnerability Scan (`trivy` / `grype`):** `docker` CLI is not installed in the container (`[STATIC-ONLY]` inspection of `Dockerfile` & `nginx.conf`).
- **Kubernetes Manifest Rendering (`kustomize build` / `kubeconform`):** `kubectl` and `kustomize` are not installed (`[STATIC-ONLY]` YAML inspection).
- **Live Cloud SQL PostgreSQL Integration & Migration Push (`drizzle-kit push`):** No live PostgreSQL instance is attached inside this read-only audit run (Postgres repository tests run against a mock `pg.Pool` client in `serverIntegration.test.ts` and `economyRepository.test.ts`).
- **Real Firebase Security Rules Emulator Execution:** `java` (JVM) is unavailable in the container; `npm run test:rules` validates a TypeScript simulation of `firestore.rules` rather than the Firebase Rules Emulator.
- **C++20 `CMake` / `clang++` Build:** `cmake` and `clang++` are absent (`g++` C++20 strict build verified both C++ test harnesses).
- **Live Browser E2E (`npm run verify:e2e`):** Not re-invoked in this read-only snapshot; previously verified passing (`6/6` Chromium checks, `0.00%–0.02%` visual diff) prior to this audit, so runtime browser behavior is marked `[STATIC-ONLY]` for this report unless re-run.

---

## 3. Evidence-Backed Findings Register

### Critical (`P0`)

#### `P0-ECON-PG-01` — PostgreSQL Economy Silent Double-Credit / Idempotency Bypass & Ledger-Balance Divergence After 200 Transactions

- **Pillar & Status:** Pillar 1 (Architecture & Data Integrity) / Pillar 3 (Security) / Pillar 8 (Reliability) · **`[VERIFIED]`**
- **Location:** `src/db/economyRepository.ts:101-104`, `src/db/economyRepository.ts:183-263` (`executeEconomyMutationWithPgLock`), `src/game/economyLedger.ts:435-446` (`applyAuthoritativeEconomyTransaction`)
- **Evidence & Failure / Exploit Path:**
  1. Inside `executeEconomyMutationWithPgLock` (`src/db/economyRepository.ts:183-191`), PostgreSQL hydration queries only the newest 200 rows:
     `SELECT ... FROM economy_ledger_entries WHERE commander_id = $1 ORDER BY seq DESC LIMIT 200`.
  2. `hydrateEconomyAccountFromPgRows` (`src/db/economyRepository.ts:101-104`) populates `account.idempotencyIndex` solely from those 200 rows.
  3. Once an active player surpasses 200 economy transactions, replaying any earlier `idempotencyKey` (transactions `1 .. N-200`) misses `account.idempotencyIndex` (`src/game/economyLedger.ts:435`), so `mutate(currentAccount)` re-executes the credit or debit and returns an updated `outcome.account.balances`.
  4. `src/db/economyRepository.ts:207-230` runs `INSERT INTO economy_ledger_entries (...) VALUES (...) ON CONFLICT (commander_id, idempotency_key) DO NOTHING` **without checking `insertResult.rowCount`**. PostgreSQL silently drops the duplicate ledger insert, yet **line 232 unconditionally runs `UPDATE economy_accounts SET balances_json = $3 ...`** and **line 263 executes `COMMIT`**.
- **Business / Technical Impact:** Any player with >200 ledger entries can replay historical reward/stipend/gather `idempotencyKey`s to mint unlimited diamonds/resources with zero audit trail in `economy_ledger_entries`, or suffer silent double-debits on retried purchases—permanently breaking balance-to-ledger reconciliation and the SHA-256 hash chain invariant.
- **Recommended Fix & Verification Test:**
  - Before invoking `mutate()` (or immediately on `INSERT`), check the unique constraint in PostgreSQL inside the `FOR UPDATE` transaction:
    1. Query `SELECT * FROM economy_ledger_entries WHERE commander_id = $1 AND idempotency_key = $2 LIMIT 1` (or capture `RETURNING seq` on `INSERT ... ON CONFLICT DO NOTHING`).
    2. If `rowCount === 0`, immediately `ROLLBACK` (do **not** run `UPDATE economy_accounts`) and return the existing ledger entry as an idempotent replay.
    3. Additionally, add a fast `idempotencyKey` parameter to `executeEconomyMutationWithPgLock` so pre-mutation lookup short-circuits without computing duplicate deltas.
  - **Verification Test:** Add a unit/integration test in `src/db/economyRepository.test.ts` with 205 seeded ledger entries that replays key `#1`, asserting `rowCount === 0` triggers `ROLLBACK`, `UPDATE economy_accounts` is never executed, and balances remain unchanged.

---

### High (`P1`)

#### `P1-DOS-WS-01` — Unauthenticated WebSocket Broadcast Amplification DoS on `/ws/siege`

- **Pillar & Status:** Pillar 3 (Security) / Pillar 5 (Performance) · **`[VERIFIED]`**
- **Location:** `src/server/wsGateway.ts:391-416`, `src/server/wsGateway.ts:486-608` (`attachSiegeWebSocketGateway`)
- **Evidence & Exploit Path:**
  - Unauthenticated clients may hold up to `MAX_UNAUTH_WS_PEERS_PER_IP = 4` concurrent WebSocket connections and send up to `20` frames/sec each (`80` frames/sec per IP).
  - When a client sends any valid JSON frame that is neither `C2S_TROOP_POSITION_CMD` nor `C2S_RALLY_ACTION_CMD` (for example, a 2-byte `{}` payload), `isMutatingCommand` (`lines 412-416`) evaluates to `false`, bypassing the authentication check at `lines 418-427`.
  - Execution skips both command branches and falls directly into **`line 601`**: `ctx.broadcastToSector(targetSector, { opcode: SiegeNetOpcode.S2C_FULL_SIEGE_SNAPSHOT, ... })`, broadcasting a full sector snapshot to **every connected peer in that sector** on every `{}` frame.
- **Business / Technical Impact:** A single unauthenticated IP can trigger `80 × N` full-sector JSON serializations and socket writes per second (where `N` = peers in sector), exhausting single-threaded Node.js CPU, event-loop `20Hz` tick budget, and egress bandwidth.
- **Recommended Fix & Verification Test:**
  - Track `let stateMutated = false;` and set it `true` only inside authenticated, accepted `C2S_TROOP_POSITION_CMD` / `C2S_RALLY_ACTION_CMD` handlers. Only call `ctx.broadcastToSector(...)` when `stateMutated` is `true`; return a compact `400` / ignored notice (or close after repeated invalid frames) for unknown opcodes.
  - **Verification Test:** Add a WebSocket integration test connecting 2 peers to sector `A1`, sending `{}` from an unauthenticated peer, and asserting the second peer receives `0` `S2C_FULL_SIEGE_SNAPSHOT` frames.

#### `P1-RACE-01` — Async TOCTOU Races & Partial-Failure State Corruption in VIP and Progression Routes

- **Pillar & Status:** Pillar 2 (Code Quality & Concurrency) / Pillar 3 (Security) / Pillar 8 (Reliability) · **`[VERIFIED]`**
- **Location:** `src/server/routes/vipRoutes.ts:199-318, 320-394`, `src/server/routes/progressionRoutes.ts:120-198, 255-315, 396-555`
- **Evidence & Failure / Exploit Path:**
  1. **Concurrent TOCTOU double-spend / double-harvest:** In `POST /api/online/vip/activate` (`vipRoutes.ts:199-266`), `POST /api/online/progression/hero-summon` (`progressionRoutes.ts:120-175`), and `POST /api/online/progression/gather-claim` (`progressionRoutes.ts:396-532`), the handler reads mutable state (`prevState`, `currentPity`, `lastGatherClaimAtByCommander`, `remainingCapacity`) synchronously, then yields on `await ctx.economyService.mutateAccount(...)` (PostgreSQL network round-trip), and only writes updated state afterward. Two simultaneous requests with distinct `idempotencyKey`s both pass preconditions on stale state—double-debiting VIP activations, duplicating identical deterministic hero pulls on the same pity counter, or double-harvesting a resource/diamond node before cooldown/depletion updates.
  2. **Uncaught DB errors & partial-failure corruption in `vipRoutes.ts`:** Unlike `economyRoutes.ts` and `progressionRoutes.ts`, `vipRoutes.ts` calls `await ctx.economyService.mutateAccount(...)` at lines `235`, `275`, and `351` without `try/catch`. In `POST /api/online/vip/stipend` (`lines 348-373`), `ctx.store.vipSubscriptions[session.commanderId] = claim.nextState` is committed **before** the 6-resource credit loop—so a transient PostgreSQL failure on resource #2 permanently marks the day's stipend claimed and forfeits resources #2–#6. Similarly, in `vip/activate` (`lines 274-297`), an error during instant-bonus credit leaves the player's diamonds debited and `processedEventIds` preventing clean retry.
- **Business / Technical Impact:** Players (or malicious clients) can exploit async concurrency under PostgreSQL mode to clone hero summons or over-harvest diamond nodes; conversely, transient DB blips during VIP purchases/stipends cause unrecoverable partial-commit customer support incidents.
- **Recommended Fix & Verification Test:**
  - Introduce a lightweight per-commander async lock/queue (`withCommanderLock(commanderId, fn)`) in `ServerRuntimeContext` wrapping composite state + `economyService.mutateAccount` operations in `vipRoutes.ts` and `progressionRoutes.ts`.
  - Wrap all `vipRoutes.ts` `mutateAccount` awaits in `try/catch` returning structured `503` JSON errors; commit `claim.nextState` only after all stipend credits succeed (or apply multi-resource stipend credits atomically in one transaction).
  - **Verification Test:** Add concurrent `Promise.all` tests for `gather-claim`, `hero-summon`, and `vip/activate` with a delayed mock `economyService` asserting only one request succeeds / serializes cleanly, plus a mid-loop stipend DB failure test asserting `lastStipendDateKey` is not persisted on failure.

#### `P1-OBS-01` — Production Prometheus Scraping Blinded (`401 Unauthorized`) by Missing Auth in `ServiceMonitor` & `PodMonitor`

- **Pillar & Status:** Pillar 8 (Observability & Reliability) / Pillar 6 (DevOps & K8s) · **`[VERIFIED]`**
- **Location:** `k8s/base/service-monitor.yaml:18-23`, `k8s/base/pod-monitor.yaml:20-29`, `k8s/base/external-secret.yaml:73-76`, `src/server/routes/healthRoutes.ts:21-27, 71-78`
- **Evidence & Failure Path:**
  - `src/server/routes/healthRoutes.ts:21-27, 71-78` requires `Authorization: Bearer <VOXEL_METRICS_TOKEN>` (or an admin session cookie) in production and returns `401 Unauthorized` otherwise.
  - `k8s/base/external-secret.yaml:73-76` syncs `VOXEL_METRICS_TOKEN` into the `voxel-realms-secrets` Kubernetes Secret.
  - However, neither `k8s/base/service-monitor.yaml` (`endpoints[0]`) nor `k8s/base/pod-monitor.yaml` (`podMetricsEndpoints[0]`) configures `authorization.credentials` (or `bearerTokenSecret`). Every Prometheus scrape in staging/production receives `401 Unauthorized`.
- **Business / Technical Impact:** Complete loss of production metrics (`voxel_ws_tick_overruns_total`, HTTP latency histograms, active peers, economy counters) and silent failure of the `Voxel20HzTickOverrunDetected` alert rule defined in `k8s/base/service-monitor.yaml`.
- **Recommended Fix & Verification Test:**
  - Add Prometheus Operator bearer authentication to both `k8s/base/service-monitor.yaml` and `k8s/base/pod-monitor.yaml`:
    ```yaml
    authorization:
      type: Bearer
      credentials:
        name: voxel-realms-secrets
        key: VOXEL_METRICS_TOKEN
    ```
  - Also update `src/server/routes/healthRoutes.ts:26` to use `ctx.securityConfig.isProduction` instead of `process.env.NODE_ENV !== 'production'` for runtime consistency.
  - **Verification Test:** Extend `src/server/infraManifests.test.ts` to assert both `ServiceMonitor` and `PodMonitor` reference `voxel-realms-secrets` / `VOXEL_METRICS_TOKEN`.

#### `P1-PRIV-01` — Incomplete DSAR Data Export in PostgreSQL Mode (`GET /api/online/account/export` Ignores Postgres Ledger)

- **Pillar & Status:** Pillar 3 (Security & Privacy) / Pillar 8 (Data Integrity) · **`[VERIFIED]`**
- **Location:** `src/server/routes/privacyRoutes.ts:30-37`, `src/server/economyService.ts:55-99`
- **Evidence & Failure Path:**
  - `GET /api/online/account/export` (`src/server/routes/privacyRoutes.ts:30-37`) builds the player's DSAR export synchronously using `ctx.store.economyAccounts?.[session.commanderId] ?? null`.
  - When `VOXEL_ECONOMY_BACKEND=postgres` (or `auto` with `SQL_*` configured, which is the production default), economy balances and ledger entries are persisted exclusively in PostgreSQL via `ctx.economyService`—not in `ctx.store.economyAccounts`.
  - Consequently, production DSAR exports return `economyAccount: null` (or stale pre-migration disk snapshots), omitting the player's financial/transaction history. _(Note: `DELETE /api/online/account` correctly invokes `deleteUserDataForUid`, which erases PostgreSQL economy tables cleanly.)_
- **Business / Technical Impact:** Violates GDPR Article 15 / CCPA right-of-access completeness for every production player using PostgreSQL economy persistence.
- **Recommended Fix & Verification Test:**
  - Make the `GET /api/online/account/export` handler `async` and fetch the authoritative account via `await ctx.economyService.getAccount(session.commanderId)` (wrapping in `try/catch` to return `503` rather than silently exporting incomplete data on DB outage).
  - **Verification Test:** Add a PostgreSQL-mode test in `src/server/serverIntegration.test.ts` verifying `GET /api/online/account/export` returns the live PostgreSQL `economyAccount` balances and ledger entries.

#### `P1-SUPPLY-01` — `bun.lock` Transitive Dependency Drift Exposes Critical & High Advisories (`cross-spawn@7.0.6`, `ws@8.22.0`) and Pinned `minimatch@11.0.9`

- **Pillar & Status:** Pillar 3 (Security & Supply Chain) / Pillar 6 (CI/CD) · **`[VERIFIED]`**
- **Location:** `bun.lock`, `package.json:91`
- **Evidence & Failure Path:**
  - `bun audit` reports **5 vulnerabilities (1 Critical, 3 High, 1 Low)**:
    - `cross-spawn@7.0.6` (`eslint > cross-spawn`): 1 Critical (`GHSA-ghv9-86vm-4v8m`) + 2 High (`GHSA-m6qr-m48x-3xhh`, `GHSA-w3gc-668g-rf8f`).
    - `ws@8.22.0` (`@google/genai > ws`): 1 High (`GHSA-37g9-w4hg-h9qr` — Memory exhaustion DoS via unbounded automatic pong responses in `<8.23.0`).
    - `minimatch@11.0.9`: 1 Low (`GHSA-3924-r96c-gp9w`).
  - Meanwhile `package-lock.json` already resolves safe `cross-spawn@7.1.2` and `ws@8.23.2`. `package.json:91` pins `"minimatch": "11.0.9"` in `overrides`, keeping the low advisory open in both `npm audit` and `bun audit`.
- **Business / Technical Impact:** Any contributor or CI job installing via Bun pulls vulnerable `ws@8.22.0` (DoS risk) and `cross-spawn@7.0.6`, and `bun audit` fails security gates.
- **Recommended Fix & Verification Test:**
  - Bump `"minimatch"` in `package.json` `overrides` (or relax to `"^11.0.10"` / patched version), run `npm run lockfile:regenerate && bun update --lockfile-only` (or regenerate `bun.lock` cleanly so `cross-spawn >= 7.1.2` and `ws >= 8.23.2` align across both lockfiles), and add `bun audit --audit-level=high` to `.github/workflows/security_audit.yml`.
  - **Verification Test:** Confirm both `npm audit --audit-level=low` and `bun audit --audit-level=high` exit `0`.

#### `P1-PERF-01` — Unbounded PostgreSQL Ledger Read on `GET /api/online/economy/balance`, Unbounded In-Memory Collections, and Unpaginated Commander List

- **Pillar & Status:** Pillar 5 (Performance & Scalability) · **`[VERIFIED]`**
- **Location:** `src/server/economyService.ts:87-94`, `src/server/routes/authRoutes.ts:110`, `src/server/routes/progressionRoutes.ts:97`, `src/server/routes/onlineRoutes.ts:43-56`
- **Evidence & Failure Path:**
  1. `src/server/economyService.ts:87-94` executes `SELECT ... FROM economy_ledger_entries WHERE commander_id = $1 ORDER BY seq ASC` with **no `LIMIT`**, loading every ledger row ever created for a commander into Node.js heap on every `GET /api/online/economy/balance` call (and on every server reload of balances).
  2. `issuedGuestIds = new Set<string>()` (`authRoutes.ts:110`) and `lastGatherClaimAtByCommander = new Map<string, number>()` (`progressionRoutes.ts:97`) never evict stale entries, leaking memory monotonically over long process uptimes (or under guest-session floods).
  3. `GET /api/online/status` (`onlineRoutes.ts:43-56`) serializes `Object.values(ctx.store.commanders)` without limit or pagination, growing payload size linearly with total lifetime commanders.
- **Business / Technical Impact:** Long-lived production pods degrade in p99 latency and eventually OOM under sustained player activity or guest-creation scraping.
- **Recommended Fix & Verification Test:**
  - Add `ORDER BY seq DESC LIMIT $2` (e.g., `50`–`200`, reversed in memory for display) to `economyService.getAccount()` and expose cursor pagination if full history is needed.
  - Replace unbounded `issuedGuestIds` / `lastGatherClaimAtByCommander` with bounded LRU/TTL caches (e.g., max `50,000` entries or TTL sweep matching session/cooldown windows).
  - Cap and paginate `GET /api/online/status` (`limit` default `50`, max `200`, sorted by `lastSeenAt` desc).
  - **Verification Test:** Add unit tests asserting `getAccount()` passes a `LIMIT` clause, bounded maps evict old entries beyond cap, and `/api/online/status` respects `limit` bounds.

---

### Medium (`P2`)

#### `P2-TEST-01` — Low Coverage on Network/DB/Auth Server Modules & Simulated-Logic Firestore Rules Tests

- **Pillar & Status:** Pillar 4 (Testing, QA & Verification) · **`[VERIFIED]`**
- **Location:** `src/server/wsGateway.ts` (`8.15%` lines), `src/server/routes/dbRoutes.ts` (`13.31%`), `src/middleware/auth.ts` (`27.45%`, `0%` functions), `src/server/routes/adminRoutes.ts` (`29.39%`), `src/server/routes/onlineRoutes.ts` (`31.60%`), `src/server/routes/authRoutes.ts` (`49.11%`), `src/server/routes/economyRoutes.ts` (`50.70%`), `firestore.rules.test.ts`
- **Evidence:** `npm run test:coverage` reports `89.85%` global line coverage primarily because pure `src/game/` math modules are heavily tested, masking severe coverage blind spots across HTTP/WS/DB/auth boundary handlers—directly enabling `P0-ECON-PG-01` and `P1-DOS-WS-01` to pass CI. Additionally, `firestore.rules.test.ts` tests a TypeScript re-implementation of rule helpers rather than executing `firestore.rules` in the real Firebase Rules Emulator.
- **Impact:** Regressions in WebSocket framing, Firebase token middleware, Cloud SQL `/api/db/*` endpoints, admin moderation routes, and real Firestore rule CEL syntax can slip past unit tests undetected.
- **Recommended Fix & Verification Test:** Add targeted HTTP/WS/middleware tests raising `wsGateway.ts`, `dbRoutes.ts`, `middleware/auth.ts`, and `adminRoutes.ts` above `75%` line/branch coverage, and run real `@firebase/rules-unit-testing` against the Firestore Emulator in `.github/workflows/ci.yml` (where Java is available).

#### `P2-SEC-01` — Client-Writable Authoritative Progression Fields & Partial Array Validation in `firestore.rules`

- **Pillar & Status:** Pillar 3 (Security) / Pillar 1 (Architecture) · **`[VERIFIED]`**
- **Location:** `firestore.rules:124-135` (`isValidCodexIdList`), `firestore.rules:326-341` (`users/{uid}/public/profile`), `firestore.rules:383-400` (`users/{uid}/saves/{saveId}`)
- **Evidence:**
  1. `isValidCodexIdList()` (`lines 124-135`) checks only `ids[0]` and `ids[ids.size() - 1]` (`size <= 64`), leaving interior elements `ids[1..62]` completely unvalidated (an authenticated user can inject arbitrary nested maps or oversized strings inside the array).
  2. Authenticated owners can directly write `castleLevel` (`0..100`), `cultivationRealmIndex` (`0..22`), and `garrisonTroopsWire` (up to 18 digits) to both `users/{uid}/public/profile` and `users/{uid}/saves/{saveId}`.
- **Impact:** Any signed-in player with a browser console can forge max-level (`castleLevel: 100`, `1,000T` troops) Firestore profiles and cloud saves without playing, undermining leaderboard/social integrity whenever Firestore state is surfaced.
- **Recommended Fix & Verification Test:** Move authoritative `public/profile` and competitive save writes behind server-side Admin SDK routes (making Firestore client rules read-only for progression stats), or validate bounded monotonic deltas server-side; for `isValidCodexIdList`, store codex unlocks as a bounded map or validate fixed-size keys / server-mediated writes. Verify with Firebase Rules Emulator tests.

#### `P2-QUAL-01` — Monolithic God-Files, Missing TypeScript/React ESLint Rules, and Timeout-Free Raw `fetch()` Calls

- **Pillar & Status:** Pillar 2 (Code Quality & Maintainability) · **`[VERIFIED]`**
- **Location:** `src/App.tsx` (`3,939` LOC), `src/game/omniverse.ts` (`3,213`), `src/game/proceduralWorld.ts` (`3,114`), `src/game/cultivationMath.ts` (`2,623`), `src/components/AdminConsoleModal.tsx` (`2,616`), `src/components/CultivationModal.tsx` (`2,376`); `eslint.config.js`; raw `fetch()` in `src/components/AdminConsoleModal.tsx`, `src/components/ClanTerritoryMap.tsx`, `src/lib/gmail.ts`, `src/hooks/useUsbJuiceJackGuard.ts`
- **Evidence:** Six files hold `>17,800` lines (~17% of the entire codebase), increasing merge-conflict and state-coupling risk. `eslint.config.js` configures **only** `@firebase/eslint-plugin-security-rules` on `firestore.rules`, so React hooks (`exhaustive-deps`), TypeScript lint rules, and accessibility lints do not run on any of the 185 TS/TSX files. Meanwhile, `18+` client `fetch()` calls bypass `src/lib/apiClient.ts` and omit `AbortSignal.timeout`.
- **Impact:** Slows onboarding/refactoring, risks subtle stale-closure bugs in React 19 hooks, and allows hung network calls to stall modal UI states indefinitely.
- **Recommended Fix & Verification Test:** Add `typescript-eslint` + `eslint-plugin-react-hooks` to `eslint.config.js`, route raw `fetch()` calls through `apiClient.ts` (or attach `AbortSignal.timeout(15_000)`), and continue extracting cohesive hooks/subcomponents from `src/App.tsx` and `AdminConsoleModal.tsx`.

#### `P2-ARCH-01` — Split Persistence Architecture (`online_realm_state.json` vs. Cloud SQL), Unused `realm_snapshots` Table, and `Recreate` Rollout Downtime

- **Pillar & Status:** Pillar 1 (Architecture) / Pillar 6 (DevOps) · **`[VERIFIED]`**
- **Location:** `k8s/base/deployment.yaml:13-22`, `k8s/overlays/production/patches/deployment-patch.yaml`, `src/db/schema.ts:124` (`realmSnapshots`), `src/server/createApp.ts`
- **Evidence:** Production deployment intentionally pins `replicas: 1` with `strategy.type: Recreate` over a `ReadWriteOnce` PVC—correctly avoiding split-brain for `EARLY_MVP`, but guaranteeing full service downtime on every rollout and capping horizontal scaling at 1 pod. Only `economy_accounts` / `economy_ledger_entries` and `/api/db/*` tables live in Cloud SQL; `vipSubscriptions`, `heroesByCommander`, `moderatedPlayers`, `supportTickets` (admin route), `chargeSafeLocks`, and `leaderboardEntries` still live in pod-local `online_realm_state.json`. Meanwhile, `realm_snapshots` (`src/db/schema.ts:124`) is defined in PostgreSQL schema and checked by `migrationCheck.test.ts`, but zero runtime files read or write it.
- **Impact:** Every deploy drops all active `/ws/siege` players; moving to `replicas >= 2` later requires migrating the remaining JSON-backed domains into PostgreSQL and replacing `ctx.store` mutations with shared persistence.
- **Recommended Fix & Verification Test:** For Beta/GA (Phase B/C), persist VIP subscriptions, heroes, moderation, charge-safe locks, and leaderboards in Cloud SQL (leveraging or removing the unused `realm_snapshots` table), then switch to `RollingUpdate` with `replicas >= 2` and Redis Pub/Sub WS fan-out.

#### `P2-INFRA-01` — Unpinned Floating Docker/CI Tool Tags, Node 22 vs. 26 Skew, and Missing Cloud SQL Proxy Sidecar vs. NetworkPolicy

- **Pillar & Status:** Pillar 6 (DevOps, Infrastructure & CI/CD) · **`[VERIFIED]`**
- **Location:** `Dockerfile:12, 34, 48`, `.github/workflows/ci.yml:32, 91, 146`, `k8s/base/redis.yaml:37, 104`, `k8s/base/deployment.yaml`, `k8s/base/networkpolicy.yaml:75-80`
- **Evidence:**
  1. `Dockerfile` uses floating tags (`node:26-alpine`, `nginx:1.31-alpine`) without immutable `@sha256:` digests; `ci.yml:146` installs `npm install -g @playwright/cli` without a version pin.
  2. CI and Docker target Node `26`, while local development (`package.json` `engines.node >=22.0.0`, workspace container `v22.23.5`) runs Node `22`.
  3. `k8s/base/networkpolicy.yaml:75-80` permits egress only to TCP `443`, `3307` (Cloud SQL Auth Proxy), and `8080` (Redis REST)—blocking direct PostgreSQL TCP `5432`—yet neither `k8s/base/deployment.yaml` nor `k8s/overlays/production/patches/deployment-patch.yaml` defines a `cloud-sql-proxy` sidecar container (`CLOUD_SQL_INSTANCE_CONNECTION_NAME` is configured in `config-patch.yaml` without a consumer in the pod spec).
- **Impact:** Non-reproducible container/CI builds and a high likelihood of immediate PostgreSQL connection failure (`ECONNREFUSED` / network timeout) on first GKE deployment unless the Cloud SQL Auth Proxy sidecar is added or private-IP `5432` egress is explicitly allowed.
- **Recommended Fix & Verification Test:** Pin base images by `@sha256:` digest and `@playwright/cli@<exact>`, align `.nvmrc` / CI / Docker Node versions, and add the `gcr.io/cloud-sql-connectors/cloud-sql-proxy` sidecar container (listening on `127.0.0.1:5432`, egressing TCP `3307`) to `k8s/base/deployment.yaml`.

#### `P2-DOCS-01` — Root Markdown Sprawl (`208` Files), `AGENTS.md` Operation Count Drift, and Prior `AUDIT_REPORT.md` Self-Contradiction

- **Pillar & Status:** Pillar 7 (Documentation, DX & Onboarding) · **`[VERIFIED]`**
- **Location:** Repository root (`208` `.md` files), `AGENTS.md:274, 281`, prior `AUDIT_REPORT.md`
- **Evidence:** `208` markdown files sit directly in the repository root (many legacy design drafts with spaces in filenames such as `in-game- economy -marketplace.md`), diluting navigation for engineers and AI agents. `AGENTS.md:274, 281` still lists `38 Express 5 HTTP operations` and omits `progressionRoutes.ts` and `usbGuardRoutes.ts` (live Express + `docs/openapi.yaml` have `45` operations). Prior `AUDIT_REPORT.md` was self-contradictory (top header claimed `READY / 0 P0 / 0 P1` while lower sections still contained old `P0`/`P1` findings; replaced cleanly by this fresh report).
- **Impact:** Causes contributor and AI-agent confusion over canonical architecture specs versus historical design notes.
- **Recommended Fix & Verification Test:** Archive non-canonical design notes under `docs/archive/` (leaving only canonical root files like `README.md`, `AGENTS.md`, `AUDIT_REPORT.md`, `DEPLOYMENT.md`, `SECURITY.md`, `EULA.md`, `LEGAL.md`, `LICENSE.md`, `CHANGELOG.md`) and update `AGENTS.md` Section 10 to reflect all 45 live HTTP operations across 10 route modules.

---

### Low (`P3`)

#### `P3-SEC-01` — Reduced Guest ID Entropy (`44 bits`), Missing Charge-Safe Check on `POST /api/online/sync`, and Raw `NODE_ENV` Check in `healthRoutes.ts`

- **Pillar & Status:** Pillar 3 (Security) · **`[VERIFIED]`**
- **Location:** `src/server/routes/authRoutes.ts:154`, `src/server/routes/onlineRoutes.ts:58-70`, `src/server/routes/healthRoutes.ts:26`
- **Evidence:**
  1. `authRoutes.ts:154` generates guest IDs with `crypto.randomUUID().slice(0, 12)`, which includes the hyphen at index 8—leaving only 11 hex characters (`44` bits of entropy).
  2. `POST /api/online/sync` mutates commander state without checking `ctx.requireChargeSafeUnlocked(req, res, session.commanderId)` (unlike economy, VIP, and progression routes).
  3. `healthRoutes.ts:26` checks `process.env.NODE_ENV !== 'production'` directly rather than `ctx.securityConfig.isProduction`.
- **Recommended Fix & Verification Test:** Replace `.slice(0, 12)` with `crypto.randomBytes(12).toString('hex')` (`96` bits), enforce `requireChargeSafeUnlocked` on `/api/online/sync` if lock-mode should freeze state sync, and read `ctx.securityConfig.isProduction` in `healthRoutes.ts`.

#### `P3-INFRA-01` — Duplicate Legacy `k8s/*.yaml` Manifests Outside `k8s/base/`

- **Pillar & Status:** Pillar 6 (DevOps & Infrastructure) · **`[VERIFIED]`**
- **Location:** `k8s/external-secret.yaml`, `k8s/networkpolicy.yaml`, `k8s/pod-monitor.yaml`, `k8s/service-monitor.yaml` vs. `k8s/base/*`
- **Evidence:** Four manifests exist both at `k8s/*.yaml` and inside `k8s/base/*.yaml` (referenced by Kustomize overlays).
- **Recommended Fix & Verification Test:** Delete the duplicate root `k8s/*.yaml` copies (or replace with a pointer in `k8s/README.md`) so Kustomize `k8s/base/` + `k8s/overlays/*` is the single source of truth.

---

## 4. Cross-Layer Risk & Hotspot Map

### End-to-End Trace & Contract Mismatches

| User / System Flow                  | Frontend / Caller                                         | API / WS / Rules Boundary                             | Persistence / Infra Layer                                                     | Verified Mismatch / Gap                                                                                                                                                                   |
| :---------------------------------- | :-------------------------------------------------------- | :---------------------------------------------------- | :---------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Economy Mutation (>200 Tx)**      | `src/lib/apiClient.ts` → `/api/online/economy/*`          | `economyRoutes.ts` → `economyService.ts`              | `src/db/economyRepository.ts` (`economy_accounts` + `economy_ledger_entries`) | **`P0-ECON-PG-01`:** Hydrates only 200 rows; `ON CONFLICT DO NOTHING` ignores `rowCount === 0` while `UPDATE economy_accounts` still commits.                                             |
| **VIP Activate & Daily Stipend**    | `src/hooks/useDailySystems.ts` (`hasServerSession` wired) | `src/server/routes/vipRoutes.ts`                      | `ctx.store.vipSubscriptions` (JSON) + `economyService` (PG/Disk)              | **`P1-RACE-01`:** Concurrent requests race across async `mutateAccount()`; missing `try/catch`; stipend state written before 6-resource credit loop.                                      |
| **Hero Summon & Node Gather**       | `src/App.tsx` → `/api/online/progression/*`               | `src/server/routes/progressionRoutes.ts`              | `ctx.store` (JSON) + `economyService` (PG/Disk)                               | **`P1-RACE-01`:** Pity/cooldown/node capacity read before `await mutateAccount()`, enabling concurrent duplicate pulls/harvests; `lastGatherClaimAtByCommander` unbounded (`P1-PERF-01`). |
| **20Hz Real-Time Siege WS**         | `src/components/GameCanvas.tsx` → `/ws/siege`             | `src/server/wsGateway.ts`                             | In-memory sector peers + `20Hz` loop                                          | **`P1-DOS-WS-01`:** Unauthenticated `{}` frame falls through to `line 601` and broadcasts full snapshot to entire sector (`8.15%` test coverage).                                         |
| **DSAR Privacy Export (GDPR/CCPA)** | Account export action                                     | `GET /api/online/account/export` (`privacyRoutes.ts`) | `ctx.store.economyAccounts` (Disk) vs. PostgreSQL `economy_accounts`          | **`P1-PRIV-01`:** Reads disk store synchronously; returns `economyAccount: null` in Postgres mode (while `DELETE` properly clears Postgres).                                              |
| **Production Telemetry & Alerts**   | Prometheus Operator                                       | `GET /metrics` (`healthRoutes.ts`)                    | `ServiceMonitor` & `PodMonitor` (`k8s/base/`)                                 | **`P1-OBS-01`:** Server requires `Bearer VOXEL_METRICS_TOKEN`; K8s monitors send no auth → 100% `401` scrape failures.                                                                    |
| **GKE Pod → Cloud SQL PostgreSQL**  | `src/db/index.ts` (`SQL_HOST`)                            | `k8s/base/networkpolicy.yaml`                         | `k8s/base/deployment.yaml` + `config-patch.yaml`                              | **`P2-INFRA-01`:** `NetworkPolicy` allows TCP `3307` (Cloud SQL Auth Proxy) and blocks `5432`, but no `cloud-sql-proxy` sidecar exists in `deployment.yaml`.                              |
| **Firebase Cloud Profile & Saves**  | `src/lib/firestore.ts` (omits `vipRank` on update)        | `firestore.rules`                                     | Cloud Firestore                                                               | **`P2-SEC-01`:** Rules still permit client writes to `castleLevel`, `cultivationRealmIndex`, `garrisonTroopsWire`, and unvalidated middle array entries in `isValidCodexIdList`.          |

### Codebase Hotspots (Churn / Size / Risk)

| File                                     |   LOC   |    Coverage (Lines)    | Primary Risk                                                                |
| :--------------------------------------- | :-----: | :--------------------: | :-------------------------------------------------------------------------- |
| `src/App.tsx`                            | `3,939` |     N/A (UI root)      | Massive state hub; high regression blast radius (`P2-QUAL-01`)              |
| `src/game/omniverse.ts`                  | `3,213` |        `97.9%`         | Monolithic lore/cosmology kernel (`P2-QUAL-01`)                             |
| `src/game/proceduralWorld.ts`            | `3,114` |        `95.6%`         | Dense terrain/voxel generation module (`P2-QUAL-01`)                        |
| `src/components/AdminConsoleModal.tsx`   | `2,616` |        N/A (UI)        | Huge admin surface + raw timeout-free `fetch()` (`P2-QUAL-01`)              |
| `src/server/wsGateway.ts`                |  `662`  |      **`8.15%`**       | Live unauthenticated amplification DoS (`P1-DOS-WS-01`, `P2-TEST-01`)       |
| `src/db/economyRepository.ts`            |  `303`  |        `91.4%`         | Silent double-credit after 200 rows (`P0-ECON-PG-01`)                       |
| `src/server/routes/vipRoutes.ts`         |  `551`  |        `84.8%`         | Async TOCTOU + uncaught awaits + partial stipend commit (`P1-RACE-01`)      |
| `src/server/routes/progressionRoutes.ts` |  `583`  |        `82.3%`         | Async TOCTOU on summons/gather + unbounded map (`P1-RACE-01`, `P1-PERF-01`) |
| `src/server/routes/dbRoutes.ts`          |  `222`  |      **`13.31%`**      | Thin test coverage across PostgreSQL REST CRUD endpoints (`P2-TEST-01`)     |
| `src/middleware/auth.ts`                 |  `51`   | **`27.45%`** (`0%` fn) | Untested Firebase ID-token Express middleware (`P2-TEST-01`)                |

### Documentation vs. Reality Drift

| Document                                            | Claimed State                                                              | Verified Codebase Reality                                                                                                                   |
| :-------------------------------------------------- | :------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------ |
| `AGENTS.md` (`lines 274, 281`)                      | "38 Express 5 HTTP operations" across 8 route modules                      | **45** Express 5 HTTP operations across **10** route modules (`progressionRoutes.ts` and `usbGuardRoutes.ts` added since table was written) |
| Prior `AUDIT_REPORT.md`                             | Header claimed `READY (0 P0 / 0 P1)` while body listed old `P0`/`P1` items | Superseded by this fresh report (`BLOCKED`: `1 P0`, `6 P1`, `6 P2`, `2 P3`)                                                                 |
| `k8s/overlays/production/patches/config-patch.yaml` | Configures `CLOUD_SQL_INSTANCE_CONNECTION_NAME` for Cloud SQL Proxy        | `k8s/base/deployment.yaml` does not mount a `cloud-sql-proxy` sidecar container (`P2-INFRA-01`)                                             |
| `src/db/schema.ts` vs. `README.md`                  | Declares `realm_snapshots` table alongside 7 core tables                   | `realm_snapshots` is never read or written by runtime server code (`P2-ARCH-01`)                                                            |
| `README.md` (`line 33`)                             | "PII export/delete verified across JSON, PostgreSQL & Firestore"           | `DELETE` clears PostgreSQL, but `GET /api/online/account/export` omits PostgreSQL economy data (`P1-PRIV-01`)                               |

---

## 5. Sequenced Remediation Roadmap

### Phase A — Fix Before Launch (`EARLY_MVP` Blockers — All `P0` & `P1`)

1. **Fix `P0-ECON-PG-01`:** Enforce database-level idempotency check (`SELECT` before `mutate()` + verify `INSERT ... ON CONFLICT DO NOTHING` `rowCount === 1`, rolling back and returning replay on `0`) inside `src/db/economyRepository.ts`.
2. **Fix `P1-DOS-WS-01`:** Guard `ctx.broadcastToSector(...)` in `src/server/wsGateway.ts` behind `if (stateMutated)` so unauthenticated/invalid frames never trigger sector broadcasts.
3. **Fix `P1-RACE-01`:** Add per-commander async mutex serialization around composite mutations in `vipRoutes.ts` and `progressionRoutes.ts`, wrap all `vipRoutes.ts` `mutateAccount` calls in `try/catch`, and commit stipend state only after all resource credits succeed.
4. **Fix `P1-PRIV-01`:** Make `GET /api/online/account/export` async and load authoritative economy data via `await ctx.economyService.getAccount(session.commanderId)`.
5. **Fix `P1-OBS-01`:** Add `authorization.credentials` (`voxel-realms-secrets` / `VOXEL_METRICS_TOKEN`) to `k8s/base/service-monitor.yaml` and `k8s/base/pod-monitor.yaml`, and switch `healthRoutes.ts:26` to `ctx.securityConfig.isProduction`.
6. **Fix `P1-SUPPLY-01`:** Update `minimatch` override in `package.json`, sync `bun.lock` so `cross-spawn >= 7.1.2` and `ws >= 8.23.2`, and enforce `bun audit --audit-level=high` in CI.
7. **Fix `P1-PERF-01`:** Add `LIMIT` to `economyService.getAccount()`, bound `issuedGuestIds` and `lastGatherClaimAtByCommander` with LRU/TTL eviction, and paginate `GET /api/online/status`.

### Phase B — First 30 Days (Beta Stability, Security Hardening & Coverage)

1. **Fix `P2-INFRA-01` & `P3-INFRA-01`:** Add `cloud-sql-proxy` sidecar to `k8s/base/deployment.yaml`, pin Docker base images by `@sha256:` digest and `@playwright/cli` by exact version, align Node LTS version across local/CI/Docker, and delete duplicate root `k8s/*.yaml` files.
2. **Fix `P2-TEST-01`:** Raise test coverage on `wsGateway.ts`, `dbRoutes.ts`, `middleware/auth.ts`, `adminRoutes.ts`, and `onlineRoutes.ts` above `75%`, and run real Firebase Rules Emulator tests in CI.
3. **Fix `P2-SEC-01` & `P3-SEC-01`:** Lock down client-writable progression stats and `isValidCodexIdList` in `firestore.rules`; upgrade guest IDs to 96-bit `crypto.randomBytes(12).toString('hex')` and align Charge-Safe checks on `/api/online/sync`.
4. **Fix `P2-DOCS-01`:** Archive legacy root `.md` design notes into `docs/archive/` and update `AGENTS.md` Section 10 to all 45 live HTTP operations.

### Phase C — Post-Traction Hardening (Multi-Pod Scale & Codebase Ergonomics)

1. **Fix `P2-ARCH-01`:** Migrate remaining `online_realm_state.json` domains (`vipSubscriptions`, `heroesByCommander`, `moderatedPlayers`, `supportTickets`, `chargeSafeLocks`, `leaderboardEntries`) to PostgreSQL, resolve/remove unused `realm_snapshots`, and transition Kubernetes from `replicas: 1 / Recreate` to `replicas >= 2 / RollingUpdate` with Redis Pub/Sub WS fan-out.
2. **Fix `P2-QUAL-01`:** Enable `typescript-eslint` + `eslint-plugin-react-hooks` across `src/`, add timeouts to remaining raw `fetch()` calls, and split `src/App.tsx` and `AdminConsoleModal.tsx` into modular slices.

### Agent-Ready Fix Batches

|                           Batch                            | Findings Covered                                          | Exact Target Files                                                                                                                                                                                                                                                                                                       | Acceptance Criteria / Verification                                                                                                                                                                                              |
| :--------------------------------------------------------: | :-------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
|          **Batch 1 (Economy & Concurrency Core)**          | `P0-ECON-PG-01`, `P1-RACE-01`, `P1-PERF-01`               | `src/db/economyRepository.ts`, `src/server/economyService.ts`, `src/server/createApp.ts`, `src/server/routes/vipRoutes.ts`, `src/server/routes/progressionRoutes.ts`, `src/server/routes/authRoutes.ts`, `src/server/routes/onlineRoutes.ts`, `src/db/economyRepository.test.ts`, `src/server/serverIntegration.test.ts` | Replay of transaction `#1` after 205 entries triggers `ROLLBACK` with zero `UPDATE`; concurrent `Promise.all` VIP/summon/gather tests serialize with zero double-spend; `getAccount()` uses `LIMIT`; `npm run validate` passes. |
|        **Batch 2 (WS DoS, Privacy & Supply Chain)**        | `P1-DOS-WS-01`, `P1-PRIV-01`, `P1-SUPPLY-01`, `P3-SEC-01` | `src/server/wsGateway.ts`, `src/server/routes/privacyRoutes.ts`, `src/server/routes/healthRoutes.ts`, `src/server/routes/onlineRoutes.ts`, `package.json`, `package-lock.json`, `bun.lock`, `.github/workflows/security_audit.yml`, `src/server/serverIntegration.test.ts`                                               | Unauth `{}` WS frame yields `0` sector broadcasts; Postgres DSAR export returns non-null `economyAccount`; `npm audit` and `bun audit --audit-level=high` exit `0`; `wsGateway.ts` coverage >70%.                               |
| **Batch 3 (K8s Observability, Cloud SQL Proxy & Hygiene)** | `P1-OBS-01`, `P2-INFRA-01`, `P3-INFRA-01`, `P2-DOCS-01`   | `k8s/base/service-monitor.yaml`, `k8s/base/pod-monitor.yaml`, `k8s/base/deployment.yaml`, `Dockerfile`, `.github/workflows/ci.yml`, `AGENTS.md`, `src/server/infraManifests.test.ts` (delete duplicate `k8s/*.yaml`)                                                                                                     | `ServiceMonitor` & `PodMonitor` authenticate via `VOXEL_METRICS_TOKEN`; `cloud-sql-proxy` sidecar wired; Docker tags digest-pinned; `AGENTS.md` reflects 45 ops; `npm run validate && npm run verify:ops` pass.                 |
| **Batch 4 (Firestore Rules, ESLint & Coverage Expansion)** | `P2-TEST-01`, `P2-SEC-01`, `P2-QUAL-01`                   | `firestore.rules`, `firestore.rules.test.ts`, `eslint.config.js`, `src/middleware/auth.test.ts`, `src/server/routes/dbRoutes.test.ts`, `src/components/AdminConsoleModal.tsx`, `src/lib/gmail.ts`                                                                                                                        | `wsGateway`/`dbRoutes`/`middleware/auth`/`adminRoutes` >75% coverage; real Firebase Rules Emulator green in CI; TS/React ESLint green; `AbortSignal.timeout` on all client fetches.                                             |

---

## 6. Pre-Launch / Release Sign-Off Gate

- [ ] **`[P0-ECON-PG-01]` Resolved & Proven:** PostgreSQL idempotency check prevents duplicate balance updates after >200 ledger entries, verified by automated regression test.
- [ ] **`[P1-DOS-WS-01]` Resolved & Proven:** Unauthenticated/invalid `/ws/siege` frames never trigger `S2C_FULL_SIEGE_SNAPSHOT` broadcasts, verified by multi-peer WebSocket test.
- [ ] **`[P1-RACE-01]` Resolved & Proven:** Per-commander async locking protects VIP activation, VIP stipends, hero summons, and node harvests; all `vipRoutes.ts` awaits handle errors cleanly without partial commits.
- [ ] **`[P1-OBS-01]` Resolved & Proven:** `ServiceMonitor` and `PodMonitor` authenticate with `VOXEL_METRICS_TOKEN` and return `200 OK` scrapes against production-mode `/metrics`.
- [ ] **`[P1-PRIV-01]` Resolved & Proven:** `GET /api/online/account/export` returns complete PostgreSQL `economyAccount` balances and ledger entries when `VOXEL_ECONOMY_BACKEND=postgres`.
- [ ] **`[P1-SUPPLY-01]` Resolved & Proven:** `npm audit --audit-level=high` and `bun audit --audit-level=high` both exit `0` with `package-lock.json` and `bun.lock` synchronized.
- [ ] **`[P1-PERF-01]` Resolved & Proven:** `economyService.getAccount()` enforces bounded SQL `LIMIT`, in-memory tracking maps have TTL/LRU caps, and `GET /api/online/status` is paginated.
- [ ] **Infrastructure Connectivity Verified:** Staging GKE rollout passes with `cloud-sql-proxy` sidecar (or explicit private-IP PostgreSQL egress) and real `kustomize build` validation.
- [ ] **Full Validation Gate Green:** `npm run validate`, `npm run verify:ops`, `npm run verify:e2e`, real Firebase Rules Emulator test suite, and strict C++20 tests all exit `0`.
