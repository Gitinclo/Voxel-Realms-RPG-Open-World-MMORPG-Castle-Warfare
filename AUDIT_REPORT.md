# 7-Domain Engineering Audit Report (`AUDIT_REPORT.md`)

> **Project:** Voxel Realms RPG (`v1.5.0`)
> **Audit Scope:** Full-Stack TypeScript / React 19 / Three.js / Express 5 / Cloud SQL / Firestore Rules

---

## 1. Architecture & Modularity

- **Client Runtime:** React 19 + Vite 6 + Tailwind CSS v4 with lazy-loaded modal chunks (`src/App.tsx`) and separated domain hooks (`src/hooks/`).
- **3D Spatial Pipeline:** Dual-scale 3D engine combining walkable open-world voxel chunk streaming (`src/game/openWorld3DEngine.ts`, `src/components/GameCanvas.tsx`) with a 1,000,000 km BRBGW spherical planet orbital engine (`src/game/planetaryBrbgwEngine.ts`, `src/components/OrbitalPlanetOverlay.tsx`) bridged via orthonormal TBN surface anchor frames and 64-bit IEEE-754 Relative-to-Eye (RTE) offsets.
- **Authoritative Server:** Modular Express 5 runtime (`src/server/createApp.ts` + 8 domain route modules under `src/server/routes/`) paired with an RFC 6455 20Hz WebSocket gateway (`src/server/wsGateway.ts`).

## 2. Code Quality & Static Typing

- **Strict TypeScript:** Verified via `tsc --noEmit` (`npm run lint`) with top-level ESM imports and explicit domain types across gameplay, economy, crypto, and VIP state machines.
- **Deterministic Formatting:** Enforced repository-wide via Prettier (`npm run format:check`) and `.gitattributes` LF normalization + Git LFS rules for binary 3D/media assets.
- **Integer Economy & Pricing:** Resource math uses `BigInt` (`src/game/math.ts`) and VIP subscription pricing uses integer minor units (`monthlyPriceCents` / `annualPriceCents` in `src/game/vipSubscription.ts`) to prevent floating-point drift.

## 3. Security, Cryptography & Access Control

- **2026 AES-256-GCM Versioned Envelope (`src/game/cryptoEnvelope.ts`):** Versioned wire format `[0x01][KeyID:4B][Nonce:12B][Ciphertext][AuthTag:16B]` (`base64url`) with `HKDF-SHA256` domain separation, AAD context binding, multi-Key-ID rotation, and zeroed derived key buffers.
- **Encrypted Persistence & DSAR Export:** `AtomicRealmPersistence` writes `schemaVersion: 3` AES-256-GCM envelopes when `VOXEL_ENCRYPTION_KEY_RING` is configured, migrating `v1`/`v2` saves cleanly; `GET /api/online/account/export?encrypted=true` supports encrypted user data exports.
- **VIP Entitlement Hardening:** Server-authoritative 8-state lifecycle (`FREE`..`REVOKED`), raw-body HMAC-SHA256 webhook verification with 5-minute replay protection (`src/server/routes/vipRoutes.ts`), and `firestore.rules` preventing non-admin clients from self-elevating `vipRank` or writing `/users/{userId}/entitlements/vip`.
- **Runtime Defense-in-Depth (`src/game/serverHardening.ts`, `src/server/coordinationStore.ts`):** Outbound URL private-network guard blocking loopback, RFC1918, link-local, and cloud metadata endpoints (`REDIS_REST_URL`), automatic PII/token log redaction, and SHA-256 hash-chained security audit logs.

## 4. Testing & Automated Verification

- **Runner:** Node.js built-in `node:test` + `tsx --test` executing all unit, integration, contract, and Firestore rules suites (`npm test`).
- **Key Verified Suites:**
  - `src/game/cryptoEnvelope.test.ts` (AES-256-GCM round-trips, key rotation, `v2`->`v3` persistence migration, tamper rejection, outbound URL guard, PII redaction, audit hash-chain).
  - `src/game/vipStateMachine.test.ts` (8-state transitions, idempotency replay, monotonic timestamps, non-destructive downgrade, integer minor-unit pricing, webhook verification).
  - `src/game/planetaryBrbgwEngine.test.ts` (64-bit RTE precision, TBN orthonormality, seamless cube-sphere edges, quadtree `>= 36,000 px/km²` density, bounded LRU GPU cache eviction, mesh builder disposal).
  - `src/server/openapiContract.test.ts`, `src/server/protocolStackContract.test.ts`, `src/server/serverIntegration.test.ts`, and `firestore.rules.test.ts`.

## 5. Performance & WebGL / GPU Memory Hygiene

- **Adaptive Rendering:** Software-WebGL detection (`isSoftwareGl`) switches to `afterDraw` pacing and disables costly post-processing/shadow maps automatically on SwiftShader/llvmpipe while preserving full PBR + HDR EffectComposer on hardware GPUs.
- **GPU Lifecycle & Memory Safety:** Both `GameCanvas.tsx` and `OrbitalPlanetOverlay.tsx` attach `webglcontextlost`/`webglcontextrestored` handlers, release chunks/tiles and `renderer.renderLists` on `document.hidden` (`visibilitychange`), bound tile caches (`GpuLruTileCache`, max 512), and invoke full `.dispose()` cleanup on unmount.

## 6. Deployment & Operations

- **Environment Hygiene:** All secrets (`VOXEL_SESSION_SECRET`, `VOXEL_ENCRYPTION_KEY_RING`, `VOXEL_VIP_WEBHOOK_SECRET`, `REDIS_REST_URL`, `DATABASE_URL`) are sourced strictly from server environment variables and documented with safe dummy examples in `.env.example`.
- **Health & Readiness:** Dedicated `/healthz`, `/readyz`, `/metrics`, and `/api/ops/readiness` endpoints support container probes and fail-closed production startup guards.

## 7. Documentation & API Contracts

- **100% Bidirectional Contract Parity:** All 38 live Express 5 HTTP operations are synchronized across `docs/openapi.yaml` (OpenAPI `3.2.0`), `docs/openapi.3.1.yaml` (OpenAPI `3.1.0` fallback), and `AGENTS.md` Section 10, verified automatically on every test run.
- **Multi-Layer Protocol Specs:** AsyncAPI `3.0.0` (`docs/asyncapi.yaml`), FlatBuffers (`schemas/flatbuffers/voxel_siege_protocol.fbs`), gRPC `proto3` (`schemas/proto/voxel_realm_internal.proto`), and `CRYPTOGRAPHY_SPEC.md` remain aligned with live source modules.
