# Architecture Decision Records (ADRs)

**Total ADRs:** `21` | **Template:** [`./TEMPLATE.md`](./TEMPLATE.md) | **Last Updated:** `2026-11-28`

|                             ADR                              | Title                                                                               |   Status   | Primary Source                        |
| :----------------------------------------------------------: | :---------------------------------------------------------------------------------- | :--------: | :------------------------------------ |
|      [`0001`](./0001-record-architecture-decisions.md)       | Record Architecture Decisions & Functional Core Separation                          | `Accepted` | `src/game/`                           |
|         [`0002`](./0002-threejs-bvh-voxel-engine.md)         | Use Three.js 0.187 with three-mesh-bvh 0.10.0 for Open-World Voxel Terrain          | `Accepted` | `src/game/openWorld3DEngine.ts`       |
|        [`0003`](./0003-express-5-modular-routing.md)         | Split Express 5 Backend into Domain Route Modules under src/server/routes/          | `Accepted` | `src/server/createApp.ts`             |
|       [`0004`](./0004-hmac-sha256-session-cookies.md)        | Issue HMAC-SHA256 Signed HttpOnly Session Cookies with Server-Side Revocation       | `Accepted` | `src/game/serverAuth.ts`              |
|     [`0005`](./0005-cloud-sql-postgresql-drizzle-orm.md)     | Adopt Cloud SQL PostgreSQL with Drizzle ORM for ACID Persistence                    | `Accepted` | `src/db/schema.ts`                    |
|       [`0006`](./0006-hash-chained-economy-ledger.md)        | Enforce Append-Only SHA-256 Hash-Chained Economy Ledger with Idempotency Keys       | `Accepted` | `src/game/economyLedger.ts`           |
|   [`0007`](./0007-rfc6455-20hz-siege-websocket-gateway.md)   | Implement Zero-Dependency RFC 6455 20Hz /ws/siege WebSocket Gateway                 | `Accepted` | `src/server/wsGateway.ts`             |
|      [`0008`](./0008-openapi-3-2-with-3-1-fallback.md)       | Author Primary HTTP Contract in OpenAPI 3.2.0 with Automated 3.1.0 Downlevel Copy   | `Accepted` | `docs/openapi.yaml`                   |
|     [`0009`](./0009-four-layer-mmorpg-protocol-stack.md)     | Standardize Four-Layer MMORPG Protocol Stack (FlatBuffers, AsyncAPI, gRPC, OpenAPI) | `Accepted` | `src/server/protocolStackContract.ts` |
|  [`0010`](./0010-dual-storage-atomic-disk-and-postgres.md)   | Support Crash-Safe Atomic Disk Persistence with SHA-256 .bak Failover               | `Accepted` | `src/game/serverPersistence.ts`       |
| [`0011`](./0011-bigint-cultivation-and-economy-precision.md) | Use Arbitrary-Precision BigInt Wire Strings for Cultivation and Treasury Math       | `Accepted` | `src/game/cultivationMath.ts`         |
|     [`0012`](./0012-lazy-modal-code-splitting-vite-8.md)     | Lazy-Load Feature Modals and Split Vendor Chunks in Vite 8                          | `Accepted` | `vite.config.ts`                      |
|   [`0013`](./0013-fail-closed-secrets-and-csp-headers.md)    | Enforce Fail-Closed Production Secrets and Environment-Aware CSP Headers            | `Accepted` | `src/server/securityHeaders.ts`       |
|   [`0014`](./0014-firestore-dirty-dozen-security-rules.md)   | Validate Firestore Security Rules via ESLint and Automated Rule Tests               | `Accepted` | `firestore.rules`                     |
|  [`0015`](./0015-deterministic-seeded-procedural-chunks.md)  | Use Deterministic Seeded Procedural Generation for 256x256 Voxel Chunks             | `Accepted` | `src/game/proceduralWorld.ts`         |
|   [`0016`](./0016-cross-platform-lockfile-verification.md)   | Enforce Cross-Platform Lockfile Integrity for npm and Bun                           | `Accepted` | `scripts/regenerate-lockfile.mjs`     |
|       [`0017`](./0017-action-combat-state-machine.md)        | Model Action Combat Combos, Dodges, and Stamina as a Pure State Machine             | `Accepted` | `src/game/actionCombat.ts`            |
|    [`0018`](./0018-world-causality-and-weather-engine.md)    | Decouple World Causality, Karma Events, and Dynamic Weather Simulation              | `Accepted` | `src/game/worldCausalityEngine.ts`    |
|    [`0019`](./0019-self-service-dsar-and-dsr-erasure.md)     | Provide Self-Service GDPR/CCPA DSAR Export and Multi-Store Erasure Receipts         | `Accepted` | `src/server/routes/privacyRoutes.ts`  |
|      [`0020`](./0020-rbac-multi-tier-admin-console.md)       | Enforce Server-Authoritative RBAC Across Admin Console and Cosmological Controls    | `Accepted` | `src/server/routes/adminRoutes.ts`    |
|  [`0021`](./0021-cpp20-flatbuffers-native-upgrade-path.md)   | Maintain C++20 Guardrails and FlatBuffers Binary Schemas for High-CCU Shards        | `Proposed` | `cpp/VoxelRealmsGuardrails.hpp`       |

---

[Back to Documentation Root](../README.md)
