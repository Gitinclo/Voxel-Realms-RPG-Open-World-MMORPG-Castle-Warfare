# ADR 0019: Provide Self-Service GDPR/CCPA DSAR Export and Multi-Store Erasure Receipts

- **Status:** `Accepted`
- **Date:** `2026-11-28`
- **Primary Source:** [`src/server/routes/privacyRoutes.ts`](../../src/server/routes/privacyRoutes.ts)
- **Related Source:** [`GDPR_COMPLIANCE.md`](../../GDPR_COMPLIANCE.md)

---

## Context

Global MMORPG launches require verifiable player data portability and Right-to-Erasure workflows.

---

## Decision

Expose authenticated `GET /api/online/account/export` and `DELETE /api/online/account`, clearing memory, atomic disk, and PostgreSQL stores, revoking active sessions, and returning a structured multi-store receipt.

---

## Consequences

Automates privacy compliance and is verified end-to-end inside the Vertical Slice integration test.

---

## Verification

- Verified continuously via `npm run validate` (`tsc --noEmit`, ESLint rules, Prettier, unit/integration tests, and Vite production build).

---

[Back to ADR Index](./README.md) | [Documentation Root](../README.md)
