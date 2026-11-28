# PostgreSQL Table: `users`

- **Drizzle Export:** `users` in [`src/db/schema.ts`](../../src/db/schema.ts)
- **Database Engine:** Cloud SQL PostgreSQL + Drizzle ORM
- **Last Updated:** `2026-11-28`

---

## Purpose

Canonical user account registry mapping Firebase UID (`uid`) and email to RBAC `role` and display metadata.

---

## Column Specification

| Column         | PostgreSQL Type | Constraints                             | Description                                         |
| :------------- | :-------------- | :-------------------------------------- | :-------------------------------------------------- |
| `id`           | `serial`        | `PRIMARY KEY`                           | Auto-increment surrogate key                        |
| `uid`          | `text`          | `NOT NULL UNIQUE`                       | External Firebase / player unique identifier        |
| `email`        | `text`          | `NOT NULL`                              | Account contact email                               |
| `display_name` | `text`          | `NOT NULL DEFAULT 'Sovereign Vanguard'` | Public commander display name                       |
| `role`         | `text`          | `NOT NULL DEFAULT 'player'`             | RBAC role (`player`, `moderator`, `admin`, `owner`) |
| `created_at`   | `timestamp`     | `DEFAULT now()`                         | Account creation timestamp                          |
| `updated_at`   | `timestamp`     | `DEFAULT now()`                         | Last profile modification timestamp                 |

---

## Relationships & Privacy

- **Relations:** 1:1 with `commander_profiles`, 1:1 with `realm_saves`, 1:N with `support_tickets`.
- **DSR / Privacy Handling:** Anonymized or deleted via `DELETE /api/online/account` with multi-store DSR receipt.

---

## Verification

```bash
npx tsx --test src/db/economyRepository.test.ts src/db/migrationCheck.test.ts
```

---

[Back to Database Schema Index](./README.md) | [Documentation Root](../README.md)
