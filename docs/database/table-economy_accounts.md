# PostgreSQL Table: `economy_accounts`

- **Drizzle Export:** `economyAccounts` in [`src/db/schema.ts`](../../src/db/schema.ts)
- **Database Engine:** Cloud SQL PostgreSQL + Drizzle ORM
- **Last Updated:** `2026-11-28`

---

## Purpose

Authoritative PostgreSQL commander economy wallet using `SELECT ... FOR UPDATE` row-level locking and optimistic `version` checks for multi-instance ACID safety.

---

## Column Specification

| Column                     | PostgreSQL Type | Constraints            | Description                                                 |
| :------------------------- | :-------------- | :--------------------- | :---------------------------------------------------------- |
| `id`                       | `serial`        | `PRIMARY KEY`          | Surrogate primary key                                       |
| `commander_id`             | `text`          | `NOT NULL UNIQUE`      | Unique commander account key                                |
| `castle_level`             | `integer`       | `NOT NULL DEFAULT 1`   | Authoritative castle level for upgrade cost validation      |
| `balances_json`            | `jsonb`         | `NOT NULL`             | Map of resource key -> wire BigInt string balance           |
| `troops_json`              | `jsonb`         | `NOT NULL`             | Nested map of troop class -> tier -> count                  |
| `total_tax_collected_wire` | `text`          | `NOT NULL DEFAULT '0'` | Cumulative BigInt marketplace tax wire string               |
| `last_action_claim_json`   | `jsonb`         | `NOT NULL`             | Per-action cooldown timestamps (ms) preventing claim replay |
| `version`                  | `integer`       | `NOT NULL DEFAULT 1`   | Monotonic optimistic concurrency counter                    |
| `updated_at`               | `timestamp`     | `DEFAULT now()`        | Last committed transaction timestamp                        |

---

## Relationships & Privacy

- **Relations:** 1:N with `economy_ledger_entries` via `commander_id`.
- **DSR / Privacy Handling:** Exported via `GET /api/online/account/export` and removed during DSR erasure.

---

## Verification

```bash
npx tsx --test src/db/economyRepository.test.ts src/db/migrationCheck.test.ts
```

---

[Back to Database Schema Index](./README.md) | [Documentation Root](../README.md)
