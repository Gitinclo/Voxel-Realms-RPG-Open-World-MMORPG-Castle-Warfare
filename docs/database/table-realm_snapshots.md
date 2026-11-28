# PostgreSQL Table: `realm_snapshots`

- **Drizzle Export:** `realmSnapshots` in [`src/db/schema.ts`](../../src/db/schema.ts)
- **Database Engine:** Cloud SQL PostgreSQL + Drizzle ORM
- **Last Updated:** `2026-11-28`

---

## Purpose

Stores crash-safe multi-region realm sector snapshots sealed with SHA-256 integrity checksums for fast cold-start recovery.

---

## Column Specification

| Column            | PostgreSQL Type | Constraints          | Description                         |
| :---------------- | :-------------- | :------------------- | :---------------------------------- |
| `id`              | `serial`        | `PRIMARY KEY`        | Surrogate primary key               |
| `cluster_id`      | `text`          | `NOT NULL`           | Logical cluster/shard identifier    |
| `sector_code`     | `text`          | `NOT NULL UNIQUE`    | Siege world sector code (`A1`–`C3`) |
| `snapshot_json`   | `jsonb`         | `NOT NULL`           | Serialized sector world snapshot    |
| `checksum_sha256` | `text`          | `NOT NULL`           | SHA-256 tamper-detection checksum   |
| `version`         | `integer`       | `NOT NULL DEFAULT 1` | Snapshot format & sequence version  |
| `updated_at`      | `timestamp`     | `DEFAULT now()`      | Last snapshot checkpoint timestamp  |

---

## Relationships & Privacy

- **Relations:** Standalone keyed by unique `sector_code` and `cluster_id`.
- **DSR / Privacy Handling:** System infrastructure state (contains no direct player PII).

---

## Verification

```bash
npx tsx --test src/db/economyRepository.test.ts src/db/migrationCheck.test.ts
```

---

[Back to Database Schema Index](./README.md) | [Documentation Root](../README.md)
