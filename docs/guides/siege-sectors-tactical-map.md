# Guide: Siege Sectors (A1–C3) Tactical Map & Netcode Guide

- **Primary Implementation:** [`src/game/siegeNetProtocol.ts`](../../src/game/siegeNetProtocol.ts)
- **Companion File:** [`src/game/siegeNetProtocol.test.ts`](../../src/game/siegeNetProtocol.test.ts)
- **Last Updated:** `2026-11-28`

---

## Overview

Explains the 3x3 siege sector topology (`A1`–`C3`), cohort commands, keyframe sync, and 20Hz `/ws/siege` delta packets.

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
