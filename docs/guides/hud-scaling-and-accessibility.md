# Guide: Responsive HUD Platform Scaling & Accessibility Guide

- **Primary Implementation:** [`src/game/hudPlatformScale.ts`](../../src/game/hudPlatformScale.ts)
- **Companion File:** [`src/components/GameHUD.tsx`](../../src/components/GameHUD.tsx)
- **Last Updated:** `2026-11-28`

---

## Overview

Details viewport breakpoint scaling across desktop, tablet, and mobile screens plus keyboard navigation and contrast guardrails.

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
