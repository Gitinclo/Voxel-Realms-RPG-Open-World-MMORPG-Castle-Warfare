# ADR 0003: Split Express 5 Backend into Domain Route Modules under src/server/routes/

- **Status:** `Accepted`
- **Date:** `2026-11-28`
- **Primary Source:** [`src/server/createApp.ts`](../../src/server/createApp.ts)
- **Related Source:** [`server.ts`](../../server.ts)

---

## Context

A monolithic `server.ts` makes OpenAPI parity checks, unit testing, and security middleware ordering brittle.

---

## Decision

Mount Express 5.3.0 via `createVoxelServerRuntime()` in `src/server/createApp.ts` and separate HTTP surfaces into 7 route modules (`health`, `auth`, `online`, `economy`, `privacy`, `admin`, `db`).

---

## Consequences

Enables in-memory integration testing (`src/server/serverIntegration.test.ts`) and 100% bidirectional OpenAPI route validation.

---

## Verification

- Verified continuously via `npm run validate` (`tsc --noEmit`, ESLint rules, Prettier, unit/integration tests, and Vite production build).

---

[Back to ADR Index](./README.md) | [Documentation Root](../README.md)
