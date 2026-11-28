# Guide: Daily Login Streaks & Mission Claim Cooldowns

- **Primary Implementation:** [`src/game/dailyMissions.ts`](../../src/game/dailyMissions.ts)
- **Companion File:** [`src/game/dailyLogin.ts`](../../src/game/dailyLogin.ts)
- **Last Updated:** `2026-11-28`

---

## Overview

Explains daily check-in calendars, rotating mission objectives, and server-side cooldown enforcement (`last_action_claim_json`).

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
