# Module Reference: `economyRepository.ts`

- **Source File:** [`src/db/economyRepository.ts`](../../../src/db/economyRepository.ts)
- **Architectural Layer:** Cloud SQL PostgreSQL & Drizzle ORM (`src/db/`)
- **Lines of Code:** `282`
- **Exported Symbols:** `8`
- **Last Updated:** `2026-11-28`

---

## Overview

Minimal PostgreSQL client/pool contract compatible with `pg.Pool` / `pg.PoolClient` so transactional locking (`BEGIN ... SELECT ... FOR UPDATE ... COMMIT`) and optimistic concurrency retries can be verified deterministically in unit tests without needing a live DB.

---

## Exported API Surface

| Symbol                             | Kind        | Defined At |
| :--------------------------------- | :---------- | :--------- |
| `PgQueryableClient`                | `interface` | Line 17    |
| `PgTransactionalPool`              | `interface` | Line 25    |
| `EconomyAccountRow`                | `interface` | Line 29    |
| `EconomyLedgerRow`                 | `interface` | Line 40    |
| `TransactionalMutationOutcome`     | `interface` | Line 56    |
| `OptimisticConcurrencyError`       | `class`     | Line 64    |
| `hydrateEconomyAccountFromPgRows`  | `function`  | Line 78    |
| `executeEconomyMutationWithPgLock` | `function`  | Line 136   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- _(None — leaf module with zero internal relative imports)_

---

## Verification & Quality Gates

- **Unit Test Suite:** [`src/db/economyRepository.test.ts`](../../../src/db/economyRepository.test.ts)
- **Run Targeted Test:** `npx tsx --test src/db/economyRepository.test.ts`
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
