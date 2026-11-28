# Guide: Local Development Workflow & Environment Setup

- **Primary Implementation:** [`server.ts`](../../server.ts)
- **Companion File:** [`.env.example`](../../.env.example)
- **Last Updated:** `2026-11-28`

---

## Overview

Step-by-step developer handbook covering `npm install`, `.env.example`, Express+Vite port 3000 startup, and Cloud SQL vs atomic-disk modes.

---

## Key Architecture & Invariants

1. **Deterministic Core:** All rules and calculations live in pure TypeScript modules under `src/game/` with zero DOM dependencies.
2. **Authoritative Boundaries:** Any progression, currency, or moderation mutation is validated server-side via `src/server/routes/*` and recorded with idempotency keys.
3. **Continuous Verification:** Covered by `npm run validate` (type-check, rules lint, formatting, unit/contract/integration tests, and production bundle build).

---

## Related References

- [Module Reference Hub](../modules/README.md)
- [HTTP API Operations Catalog](../api/operations/README.md)
- [Architecture Decision Records](../adr/README.md)
- [Documentation Root](../README.md)
