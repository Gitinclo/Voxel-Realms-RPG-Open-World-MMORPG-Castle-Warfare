# ADR 0004: Issue HMAC-SHA256 Signed HttpOnly Session Cookies with Server-Side Revocation

- **Status:** `Accepted`
- **Date:** `2026-11-28`
- **Primary Source:** [`src/game/serverAuth.ts`](../../src/game/serverAuth.ts)
- **Related Source:** [`src/server/routes/authRoutes.ts`](../../src/server/routes/authRoutes.ts)

---

## Context

Browser MMORPG clients need XSS-resistant session transport that works seamlessly across REST and `/ws/siege` upgrades.

---

## Decision

Sign `voxel_session` cookies using fail-closed HMAC-SHA256 secrets (`VOXEL_SESSION_SECRET`) with `HttpOnly`, `SameSite`, and server-side revocation backed by `InMemory` or `REDIS_REST_URL`.

---

## Consequences

Immediate logout invalidation against replayed tokens; production boots fail closed if default weak secrets are detected.

---

## Verification

- Verified continuously via `npm run validate` (`tsc --noEmit`, ESLint rules, Prettier, unit/integration tests, and Vite production build).

---

[Back to ADR Index](./README.md) | [Documentation Root](../README.md)
