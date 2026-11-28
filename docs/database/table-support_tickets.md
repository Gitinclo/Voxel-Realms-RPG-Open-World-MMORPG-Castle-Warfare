# PostgreSQL Table: `support_tickets`

- **Drizzle Export:** `supportTickets` in [`src/db/schema.ts`](../../src/db/schema.ts)
- **Database Engine:** Cloud SQL PostgreSQL + Drizzle ORM
- **Last Updated:** `2026-11-28`

---

## Purpose

Tracks player support tickets, moderation appeals, bug reports, and ticket lifecycle status.

---

## Column Specification

| Column       | PostgreSQL Type | Constraints               | Description                                   |
| :----------- | :-------------- | :------------------------ | :-------------------------------------------- |
| `id`         | `serial`        | `PRIMARY KEY`             | Ticket numeric ID                             |
| `user_id`    | `integer`       | `NOT NULL FK(users.id)`   | Submitting user ID                            |
| `category`   | `text`          | `NOT NULL`                | Ticket classification category                |
| `subject`    | `text`          | `NOT NULL`                | Short ticket summary                          |
| `message`    | `text`          | `NOT NULL`                | Full ticket body                              |
| `status`     | `text`          | `NOT NULL DEFAULT 'open'` | Workflow state (`open`, `resolved`, `closed`) |
| `created_at` | `timestamp`     | `DEFAULT now()`           | Submission timestamp                          |

---

## Relationships & Privacy

- **Relations:** N:1 FK `user_id -> users.id`.
- **DSR / Privacy Handling:** Exported in DSAR package and scrubbed/deleted on DSR erasure.

---

## Verification

```bash
npx tsx --test src/db/economyRepository.test.ts src/db/migrationCheck.test.ts
```

---

[Back to Database Schema Index](./README.md) | [Documentation Root](../README.md)
