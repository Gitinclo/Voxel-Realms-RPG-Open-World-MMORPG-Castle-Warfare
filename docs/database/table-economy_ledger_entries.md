# PostgreSQL Table: `economy_ledger_entries`

- **Drizzle Export:** `economyLedgerEntries` in [`src/db/schema.ts`](../../src/db/schema.ts)
- **Database Engine:** Cloud SQL PostgreSQL + Drizzle ORM
- **Last Updated:** `2026-11-28`

---

## Purpose

Append-only SHA-256 hash-chained financial audit log with database-enforced `UNIQUE (commander_id, idempotency_key)` preventing duplicate mint or spend race conditions.

---

## Column Specification

| Column               | PostgreSQL Type | Constraints                                  | Description                                  |
| :------------------- | :-------------- | :------------------------------------------- | :------------------------------------------- |
| `id`                 | `serial`        | `PRIMARY KEY`                                | Surrogate primary key                        |
| `commander_id`       | `text`          | `NOT NULL FK(economy_accounts.commander_id)` | Target commander wallet                      |
| `seq`                | `integer`       | `NOT NULL`                                   | Per-commander monotonic sequence number      |
| `tx_id`              | `text`          | `NOT NULL UNIQUE`                            | Globally unique transaction UUID             |
| `event_id`           | `text`          | `NOT NULL`                                   | Originating gameplay or API event identifier |
| `idempotency_key`    | `text`          | `NOT NULL (UNIQUE with commander_id)`        | Client/server deduplication token            |
| `resource`           | `text`          | `NOT NULL`                                   | Affected currency or resource key            |
| `direction`          | `text`          | `NOT NULL`                                   | Ledger entry direction (`credit` or `debit`) |
| `amount_wire`        | `text`          | `NOT NULL`                                   | Unsigned BigInt wire amount                  |
| `balance_after_wire` | `text`          | `NOT NULL`                                   | Resulting BigInt wire balance after commit   |
| `reason`             | `text`          | `NOT NULL`                                   | Auditable business reason code               |
| `prev_hash`          | `text`          | `NOT NULL`                                   | Previous entry SHA-256 digest                |
| `entry_hash`         | `text`          | `NOT NULL`                                   | Computed SHA-256 digest sealing this entry   |
| `created_at_iso`     | `text`          | `NOT NULL`                                   | UTC ISO-8601 ledger commit timestamp         |

---

## Relationships & Privacy

- **Relations:** N:1 FK `commander_id -> economy_accounts.commander_id`; unique index `economy_ledger_cmdr_idem_uidx`.
- **DSR / Privacy Handling:** Ledger integrity verified via prevHash -> entryHash chaining; subject records purged or tombstoned per DSR policy.

---

## Verification

```bash
npx tsx --test src/db/economyRepository.test.ts src/db/migrationCheck.test.ts
```

---

[Back to Database Schema Index](./README.md) | [Documentation Root](../README.md)
