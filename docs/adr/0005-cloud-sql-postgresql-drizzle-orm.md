# ADR 0005: Adopt Cloud SQL PostgreSQL with Drizzle ORM for ACID Persistence

- **Status:** `Accepted`
- **Date:** `2026-11-28`
- **Primary Source:** [`src/db/schema.ts`](../../src/db/schema.ts)
- **Related Source:** [`src/db/index.ts`](../../src/db/index.ts)

---

## Context

Multi-instance MMORPG economy and player progression require relational foreign keys, row-level locking, and type-safe SQL migrations.

---

## Decision

Provision Cloud SQL PostgreSQL (`asia-southeast1`) managed via Drizzle ORM (`src/db/schema.ts`, 7 tables) with `SELECT ... FOR UPDATE` transactions in `src/db/economyRepository.ts`.

---

## Consequences

Eliminates split-brain wallet double-spend races while preserving an automatic atomic-disk fallback for local offline development.

---

## Verification

- Verified continuously via `npm run validate` (`tsc --noEmit`, ESLint rules, Prettier, unit/integration tests, and Vite production build).

---

[Back to ADR Index](./README.md) | [Documentation Root](../README.md)
