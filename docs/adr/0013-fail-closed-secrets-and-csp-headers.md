# ADR 0013: Enforce Fail-Closed Production Secrets and Environment-Aware CSP Headers

- **Status:** `Accepted`
- **Date:** `2026-11-28`
- **Primary Source:** [`src/server/securityHeaders.ts`](../../src/server/securityHeaders.ts)
- **Related Source:** [`src/game/serverHardening.ts`](../../src/game/serverHardening.ts)

---

## Context

Running production servers with fallback dev secrets or permissive `unsafe-eval` CSP directives creates critical RCE and session-forgery risks.

---

## Decision

Refuse production startup if secret policies fail, enforce strict production CSP (removing `unsafe-eval` and locking `frame-ancestors`), and validate `VOXEL_TRUST_PROXY` with safe loopback fallback.

---

## Consequences

Strong defense-in-depth verified by `src/server/securityHeaders.test.ts` and `src/game/serverHardening.test.ts`.

---

## Verification

- Verified continuously via `npm run validate` (`tsc --noEmit`, ESLint rules, Prettier, unit/integration tests, and Vite production build).

---

[Back to ADR Index](./README.md) | [Documentation Root](../README.md)
