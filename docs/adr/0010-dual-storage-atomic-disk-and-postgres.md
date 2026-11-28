# ADR 0010: Support Crash-Safe Atomic Disk Persistence with SHA-256 .bak Failover

- **Status:** `Accepted`
- **Date:** `2026-11-28`
- **Primary Source:** [`src/game/serverPersistence.ts`](../../src/game/serverPersistence.ts)
- **Related Source:** [`src/server/storeFactory.ts`](../../src/server/storeFactory.ts)

---

## Context

Local developers, CI integration tests, and single-container demos need reliable persistence even when Cloud SQL credentials are not configured.

---

## Decision

Write state atomically via temp-file rename with SHA-256 checksums and `.bak` recovery in `serverPersistence.ts`, transparently promoting to PostgreSQL whenever `SQL_*` env vars are present.

---

## Consequences

Zero-friction local onboarding (`npm run dev`) without sacrificing production ACID guarantees.

---

## Verification

- Verified continuously via `npm run validate` (`tsc --noEmit`, ESLint rules, Prettier, unit/integration tests, and Vite production build).

---

[Back to ADR Index](./README.md) | [Documentation Root](../README.md)
