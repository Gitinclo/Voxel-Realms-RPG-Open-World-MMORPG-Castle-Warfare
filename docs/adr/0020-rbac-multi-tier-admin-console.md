# ADR 0020: Enforce Server-Authoritative RBAC Across Admin Console and Cosmological Controls

- **Status:** `Accepted`
- **Date:** `2026-11-28`
- **Primary Source:** [`src/server/routes/adminRoutes.ts`](../../src/server/routes/adminRoutes.ts)
- **Related Source:** [`src/game/adminModeration.ts`](../../src/game/adminModeration.ts)

---

## Context

Admin actions (bans, ticket resolution, imperial decrees, species rebirth approvals) must never rely on client-side UI hiding alone.

---

## Decision

Verify signed operator roles server-side on every `/api/admin/*` route and record immutable moderation audit trails.

---

## Consequences

Prevents privilege escalation from modified clients while keeping live-ops tooling responsive inside `AdminConsoleModal.tsx`.

---

## Verification

- Verified continuously via `npm run validate` (`tsc --noEmit`, ESLint rules, Prettier, unit/integration tests, and Vite production build).

---

[Back to ADR Index](./README.md) | [Documentation Root](../README.md)
