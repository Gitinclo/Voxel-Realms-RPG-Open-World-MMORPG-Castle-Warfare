# Cloud SQL PostgreSQL Schema Reference

**Table Count:** `7` | **Schema Source:** [`src/db/schema.ts`](../../src/db/schema.ts) | **Last Updated:** `2026-11-28`

All relational tables managed via Drizzle ORM (`src/db/drizzle.config.ts`) for Cloud SQL PostgreSQL persistence and ACID economy ledger enforcement.

| Table                                                         | Drizzle Symbol         | Columns | Purpose                                                                                            |
| :------------------------------------------------------------ | :--------------------- | :-----: | :------------------------------------------------------------------------------------------------- |
| [`users`](./table-users.md)                                   | `users`                |   `7`   | Canonical user account registry mapping Firebase UID (`uid`) and email to RBAC `role` and displ... |
| [`commander_profiles`](./table-commander_profiles.md)         | `commanderProfiles`    |  `13`   | Stores persistent commander progression, alliance tag, castle level, cultivation realm index, V... |
| [`realm_saves`](./table-realm_saves.md)                       | `realmSaves`           |   `5`   | Stores versioned full-state serialized JSON snapshots (`snapshot_json`) of a commander realm fo... |
| [`support_tickets`](./table-support_tickets.md)               | `supportTickets`       |   `7`   | Tracks player support tickets, moderation appeals, bug reports, and ticket lifecycle status....    |
| [`economy_accounts`](./table-economy_accounts.md)             | `economyAccounts`      |   `9`   | Authoritative PostgreSQL commander economy wallet using `SELECT ... FOR UPDATE` row-level locki... |
| [`economy_ledger_entries`](./table-economy_ledger_entries.md) | `economyLedgerEntries` |  `14`   | Append-only SHA-256 hash-chained financial audit log with database-enforced `UNIQUE (commander_... |
| [`realm_snapshots`](./table-realm_snapshots.md)               | `realmSnapshots`       |   `7`   | Stores crash-safe multi-region realm sector snapshots sealed with SHA-256 integrity checksums f... |

---

[Back to Documentation Root](../README.md)
