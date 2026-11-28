# ADR 0006: Enforce Append-Only SHA-256 Hash-Chained Economy Ledger with Idempotency Keys

- **Status:** `Accepted`
- **Date:** `2026-11-28`
- **Primary Source:** [`src/game/economyLedger.ts`](../../src/game/economyLedger.ts)
- **Related Source:** [`src/server/economyService.ts`](../../src/server/economyService.ts)

---

## Context

Virtual MMORPG economies are prime targets for packet replay, race-condition duplication, and silent balance tampering.

---

## Decision

Seal every credit/debit entry with `prevHash -> entryHash` SHA-256 chaining and enforce `UNIQUE (commander_id, idempotency_key)` across both PostgreSQL and disk engines.

---

## Consequences

Provides cryptographic tamper detection and idempotent retry semantics for castle upgrades, troop purchases, and marketplace trades.

---

## Verification

- Verified continuously via `npm run validate` (`tsc --noEmit`, ESLint rules, Prettier, unit/integration tests, and Vite production build).

---

[Back to ADR Index](./README.md) | [Documentation Root](../README.md)
