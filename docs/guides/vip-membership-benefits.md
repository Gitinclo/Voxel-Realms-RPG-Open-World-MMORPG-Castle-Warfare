# Guide: VIP Tiers, Progression Perks & Guardrails

- **Primary Implementation:** [`src/game/vipSubscription.ts`](../../src/game/vipSubscription.ts)
- **Companion File:** [`src/components/VipSubscriptionModal.tsx`](../../src/components/VipSubscriptionModal.tsx)
- **Last Updated:** `2026-11-28`

---

## Overview

Details VIP progression milestones, QoL bonuses, and strict anti-pay-to-win balance boundaries (`BALANCE_PHILOSOPHY.md`).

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
