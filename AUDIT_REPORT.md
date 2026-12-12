# 7-Domain Engineering Audit Report (`AUDIT_REPORT.md`)

> **Project:** Voxel Realms RPG (`v1.5.0`)
> **Last Audited:** `12/12/2026`
> **Audit Scope:** Full-Stack TypeScript `7.0.2` / React `19.3.1` / Vite `8.3.8` / Three.js `0.187.0` / Express `5.3.0` / Cloud SQL PostgreSQL (Drizzle ORM `0.45.4`) / Cloud Firestore Rules / Native C++20 Android NDK (`cpp/`) / Docker, Nginx & Kubernetes (`k8s/`) / GitHub Actions CI/CD

---

## Executive Summary of Remediations (`12/12/2026`)

| ID  | Domain          | Severity | Issue Identified                                                                                                                                                            | Resolution Applied                                                                                                                                                                                                           | Verification                                                   |
| :-- | :-------------- | :------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------- |
| A1  | Security / Deps | High     | Transitive `websocket-driver@0.7.5` (under `firebase`) flagged with 5 high-severity DoS advisories.                                                                         | Pinned `"websocket-driver": "0.8.3"` in `package.json` overrides and regenerated cross-platform `package-lock.json` & `bun.lock`.                                                                                            | `npm audit --omit=dev --audit-level=high` → **0 vulns**        |
| A2  | Security / Edge | High     | `nginx.conf` production CSP still permitted `'unsafe-inline' 'unsafe-eval'` in `script-src`.                                                                                | Removed `'unsafe-inline'` and `'unsafe-eval'` from all `script-src` directives in `nginx.conf` to match `src/server/securityHeaders.ts`.                                                                                     | `src/server/securityHeaders.test.ts`                           |
| A3  | Security / Auth | High     | `POST /api/online/vip/webhook` silently reused `sessionSecret` when `VOXEL_VIP_WEBHOOK_SECRET` unset.                                                                       | Injected `vipWebhookSecret` via `ServerContext` and enforced fail-closed `503` in production if missing or equal to `sessionSecret`.                                                                                         | `src/server/serverIntegration.test.ts`                         |
| A4  | Game Integrity  | High     | `hero-ascend` trusted client `rarity`/`currentStar`; `gather-claim` allowed `2.0x` weather & raw IDs; `leaderboard/sync` trusted arbitrary `castleLevel`.                   | Anchored `hero-ascend` strictly to server roster + `INITIAL_HEROES` (`404` otherwise); validated `nodeId` regex & capped weather to `1.5x`; clamped non-staff leaderboard `castleLevel`/power to authoritative server state. | `src/server/serverIntegration.test.ts`                         |
| A5  | Privacy / DSR   | High     | `GET /api/online/account/export` and `DELETE /api/online/account` omitted hero roster, pity, nodes, leaderboard, and PostgreSQL economy tables.                             | Extended DSR export/erasure to cover all memory/disk progression & leaderboard maps and deleted `economy_ledger_entries` + `economy_accounts` in `deleteUserDataForUid()`.                                                   | `src/server/serverIntegration.test.ts`                         |
| A6  | Access Control  | Medium   | `src/server/routes/dbRoutes.ts` trusted unverified `req.user.role` JWT claims; `firestore.rules` leaderboard `list` lacked explicit `!= null` & `>= 1` limit guard.         | Restricted `isPrivilegedCloudRole` to authoritative DB `users.role` only; tightened `firestore.rules` leaderboard `allow list` and deployed rules via Firebase RPC.                                                          | `npm run lint:rules`, `firestore.rules.test.ts`                |
| A7  | Data Integrity  | Medium   | `src/db/users.ts` truncated `cultivationRealmIndex` at `15` (schema is `0..22`) and allowed `vipTier` up to `15` (schema is `0..3`).                                        | Aligned `upsertCommanderProfileForUid` bounds to `cultivationRealmIndex` `0..22` and `vipTier` `0..3`.                                                                                                                       | `tsc --noEmit` & `npm test`                                    |
| A8  | Runtime / C++20 | Medium   | `wsGateway.ts` ran `Buffer.concat` before checking `MAX_WS_RX_BUFFER_BYTES`; `AndroidJniBridge.hpp` lacked upper caps on `maxCohorts` and `aoiRadius`.                      | Added pre-concat size guard in `wsGateway.ts` (`1009` close) and `kMaxCohorts = 65536` / `kMaxAoiRadius = 8` clamping in `cpp/AndroidJniBridge.hpp`.                                                                         | `g++ -std=c++20 -Wall -Wextra -Werror` suite                   |
| A9  | Deploy / Docs   | Low      | `k8s/base/external-secret.yaml` lacked `VOXEL_ENCRYPTION_KEY_RING` & `VOXEL_VIP_WEBHOOK_SECRET`; `AUDIT_REPORT.md`, `README.md`, and `AGENTS.md` had stale counts/versions. | Synced both ExternalSecret manifests and aligned `AUDIT_REPORT.md`, `README.md`, and `AGENTS.md` with verified live counts (`9` route modules, `43` HTTP ops, `299` tests).                                                  | `src/server/infraReadiness.test.ts`, `openapiContract.test.ts` |

---

## 1. Architecture & Modularity

- **Client Runtime:** React `19.3.1` + Vite `8.3.8` + Tailwind CSS `4.3.5` with `React.lazy` / `Suspense` modal chunk splitting (`src/App.tsx`), explicit vendor chunk groups (`vite.config.ts`), and separated domain hooks (`src/hooks/`).
- **3D Spatial Pipeline:** Dual-scale WebGL2 engine combining walkable open-world voxel chunk streaming (`src/game/openWorld3DEngine.ts`, `src/components/GameCanvas.tsx`) with a 1,000,000 km BRBGW spherical planet orbital engine (`src/game/planetaryBrbgwEngine.ts`, `src/components/OrbitalPlanetOverlay.tsx`) bridged via orthonormal TBN surface anchor frames and 64-bit IEEE-754 Relative-to-Eye (RTE) offsets, plus HDR10+ adaptive tone-mapping presets.
- **Authoritative Server:** Modular Express `5.3.0` runtime (`src/server/createApp.ts` + **9** domain route modules under `src/server/routes/`) paired with a custom RFC 6455 20Hz WebSocket gateway (`src/server/wsGateway.ts`) and dual-backend economy/persistence layer (`disk` atomic SHA-256 `.bak` failover or `postgres` `SELECT ... FOR UPDATE`).
- **Native C++20 Android Engine (`cpp/`):** Header-only SoA ECS (`VoxelEngineCore.hpp`), spatial AOI + quantized bitmasked delta framing (`VoxelNetFramework.hpp`), Vulkan HDR10+ PQ tone-mapping & ADPF thermal scaling (`AndroidHdr10Renderer.hpp`), Castle 0–100 / T1–T20 128-bit progression kernel (`ProgressionEconomyKernel.hpp`), and bounded JNI bridge (`AndroidJniBridge.hpp`).

## 2. Code Quality & Static Typing

- **Strict TypeScript (`7.0.2`):** Verified via `tsc --noEmit` (`npm run lint`) with `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, and top-level ESM imports across client, server, database, and tests.
- **Deterministic Formatting & Lockfiles:** Enforced repository-wide via Prettier `3.10.1` (`npm run format:check`), `.gitattributes` LF normalization + Git LFS rules, and cross-platform `npm run lockfile:verify` (`package-lock.json` + `bun.lock`).
- **Lossless Arithmetic:** All trillion-scale troop capacities (up to `1,000T`), treasury balances, and leaderboard combat power ratings use `BigInt` (`src/game/math.ts`, `src/game/progressionSystem.ts`); VIP prices use integer minor units (`src/game/vipSubscription.ts`).

## 3. Security, Cryptography & Access Control

- **Zero Production Dependency Advisories:** `npm audit --omit=dev --audit-level=high` passes with **0 vulnerabilities** (`websocket-driver@0.8.3` override verified).
- **2026 AES-256-GCM Versioned Envelope (`src/game/cryptoEnvelope.ts`):** Versioned wire format `[0x01][KeyID:4B][Nonce:12B][Ciphertext][AuthTag:16B]` (`base64url`) with `HKDF-SHA256` domain separation, AAD context binding, multi-Key-ID rotation, and zeroed derived key buffers.
- **Strict Key Separation & Edge Headers:** `POST /api/online/vip/webhook` fails closed in production unless a dedicated `VOXEL_VIP_WEBHOOK_SECRET` (distinct from `VOXEL_SESSION_SECRET`) is configured; both Express (`src/server/securityHeaders.ts`) and Nginx (`nginx.conf`) remove `'unsafe-inline'` and `'unsafe-eval'` from production `script-src`.
- **Authoritative Progression, RBAC & Complete DSR:** Hero summoning/ascension, resource node harvesting, and leaderboard standings enforce server-side authority and anti-cheat clamping; `dbRoutes.ts` verifies privileged roles strictly from the authoritative PostgreSQL `users.role` column; GDPR/DSR export and deletion cover commander profiles, economy ledgers (disk + PostgreSQL), VIP subscriptions, hero rosters/pity, resource nodes, leaderboard standings, and support tickets.
- **Firestore Security Rules (`firestore.rules`):** Default-deny safety net across all 7 blueprint collections, email verification enforcement, server timestamp verification, VIP anti-elevation gates, and bounded leaderboard list queries (`request.query.limit != null && >= 1 && <= 100`), linted with `@firebase/eslint-plugin-security-rules` (0 errors) and deployed live.

## 4. Testing & Automated Verification

- **Automated Test Suite:** `299` passing tests across `56` test files (`npm test`, `0` failures) covering gameplay math, anti-cheat, AES-256-GCM crypto, VIP 8-state machine, BRBGW planetary engine, OpenAPI `3.2.0`/`3.1.0` bidirectional route parity, AsyncAPI/FlatBuffers/gRPC protocol contracts, infrastructure readiness, security headers, full HTTP/WS server integration, and Firestore rules.
- **Native C++20 Verification:** `cpp/engine_full_suite_test.cpp` and `cpp/engine_guardrail_test.cpp` compile and pass with `g++ -std=c++20 -O2 -Wall -Wextra -Werror` (10,000 concurrent AOI cohorts, bitmasked deltas, HDR10+ PQ curve, bounded JNI bridge, and 1,000T Castle scaling).

## 5. Performance & WebGL / GPU Memory Hygiene

- **Adaptive WebGL2 Rendering:** Software-WebGL detection (`isSoftwareGl`) switches to `afterDraw` pacing and disables heavy post-processing/shadow maps automatically on software renderers while preserving full PBR + HDR EffectComposer on hardware GPUs.
- **GPU & Network Memory Safety:** Both `GameCanvas.tsx` and `OrbitalPlanetOverlay.tsx` attach `webglcontextlost`/`webglcontextrestored` handlers, release `renderer.renderLists` when hidden (`visibilitychange`), bound tile caches (`GpuLruTileCache`, max 512), and invoke full `.dispose()` cleanup on unmount. `wsGateway.ts` enforces pre-concatenation `MAX_WS_RX_BUFFER_BYTES` (64 KiB) rejection and slow-consumer backpressure disconnects (256 KiB).

## 6. Deployment & Operations

- **Container & Cluster Hardening:** Multi-stage `Dockerfile` (`runner` Node 26 Alpine non-root `node`, `nginx-runner` UID `10001`, `e2e-runner` Playwright Chromium) and Kustomize manifests (`k8s/base/` + `staging`/`production` overlays) enforce `runAsNonRoot`, `readOnlyRootFilesystem`, dropped capabilities, `PodDisruptionBudget`, `HorizontalPodAutoscaler`, default-deny `NetworkPolicy`, and GCP Secret Manager sync via `ExternalSecret` (including `VOXEL_ENCRYPTION_KEY_RING` and `VOXEL_VIP_WEBHOOK_SECRET`).
- **Observability & Fail-Closed Boot:** `/healthz`, `/api/health`, `/readyz`, `/metrics` (Prometheus), and `/api/ops/readiness` support Kubernetes probes and 4-hour `k6`/`Artillery` soak verification (`loadtest/`).

## 7. Documentation & API Contracts

- **100% Bidirectional API Parity:** All **43** live Express 5 HTTP operations across **9** route modules are synchronized across `docs/openapi.yaml` (`3.2.0`), `docs/openapi.3.1.yaml` (`3.1.0` fallback), and `AGENTS.md` Section 10, verified automatically on every `npm test` / `npm run validate`.
- **Multi-Layer Protocol Specs:** AsyncAPI `3.0.0` (`docs/asyncapi.yaml`), FlatBuffers (`schemas/flatbuffers/voxel_siege_protocol.fbs`), gRPC `proto3` (`schemas/proto/voxel_realm_internal.proto`), `CRYPTOGRAPHY_SPEC.md`, and `README.md` are aligned with live source modules and verified build/test metrics.
