# PostgreSQL Table: `realm_saves`

- **Drizzle Export:** `realmSaves` in [`src/db/schema.ts`](../../src/db/schema.ts)
- **Database Engine:** Cloud SQL PostgreSQL + Drizzle ORM
- **Last Updated:** `2026-11-28`

---

## Purpose

Stores versioned full-state serialized JSON snapshots (`snapshot_json`) of a commander realm for cloud save synchronization.

---

## Column Specification

| Column          | PostgreSQL Type | Constraints                    | Description                         |
| :-------------- | :-------------- | :----------------------------- | :---------------------------------- |
| `id`            | `serial`        | `PRIMARY KEY`                  | Surrogate primary key               |
| `user_id`       | `integer`       | `NOT NULL UNIQUE FK(users.id)` | Owning user account ID              |
| `snapshot_json` | `text`          | `NOT NULL`                     | Serialized realm snapshot payload   |
| `version`       | `integer`       | `NOT NULL DEFAULT 1`           | Optimistic concurrency save version |
| `updated_at`    | `timestamp`     | `DEFAULT now()`                | Last cloud save write timestamp     |

---

## Relationships & Privacy

- **Relations:** 1:1 unique FK `user_id -> users.id`.
- **DSR / Privacy Handling:** Included in DSAR export and deleted on `DELETE /api/online/account`.

---

## Verification

```bash
npx tsx --test src/db/economyRepository.test.ts src/db/migrationCheck.test.ts
```

---

[Back to Database Schema Index](./README.md) | [Documentation Root](../README.md)
