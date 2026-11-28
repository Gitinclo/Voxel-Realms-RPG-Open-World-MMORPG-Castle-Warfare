# PostgreSQL Table: `commander_profiles`

- **Drizzle Export:** `commanderProfiles` in [`src/db/schema.ts`](../../src/db/schema.ts)
- **Database Engine:** Cloud SQL PostgreSQL + Drizzle ORM
- **Last Updated:** `2026-11-28`

---

## Purpose

Stores persistent commander progression, alliance tag, castle level, cultivation realm index, VIP tier, karma, BigInt wire garrison troops, preferred region, and active siege sector.

---

## Column Specification

| Column                    | PostgreSQL Type | Constraints                             | Description                                   |
| :------------------------ | :-------------- | :-------------------------------------- | :-------------------------------------------- |
| `id`                      | `serial`        | `PRIMARY KEY`                           | Surrogate primary key                         |
| `user_id`                 | `integer`       | `NOT NULL UNIQUE FK(users.id)`          | Owning user account ID                        |
| `commander_name`          | `text`          | `NOT NULL DEFAULT 'Sovereign Vanguard'` | In-game commander handle                      |
| `alliance_tag`            | `text`          | `NOT NULL DEFAULT 'SOL'`                | 3-4 char clan/alliance tag                    |
| `castle_level`            | `integer`       | `NOT NULL DEFAULT 1`                    | Current citadel upgrade level                 |
| `cultivation_realm_index` | `integer`       | `NOT NULL DEFAULT 0`                    | Zero-indexed cultivation breakthrough tier    |
| `vip_tier`                | `integer`       | `NOT NULL DEFAULT 0`                    | Active VIP progression tier                   |
| `karma`                   | `integer`       | `NOT NULL DEFAULT 0`                    | Righteous/demonic world causality karma score |
| `garrison_troops_wire`    | `text`          | `NOT NULL DEFAULT '0'`                  | Serialized BigInt garrison troop strength     |
| `discovered_codex_count`  | `integer`       | `NOT NULL DEFAULT 0`                    | Unlocked lore/codex entry count               |
| `preferred_region`        | `text`          | `NOT NULL DEFAULT 'us-east-solara-1'`   | Target regional shard identifier              |
| `active_sector`           | `text`          | `NOT NULL DEFAULT 'B2'`                 | Current 3x3 siege grid sector code            |
| `updated_at`              | `timestamp`     | `DEFAULT now()`                         | Last sync timestamp                           |

---

## Relationships & Privacy

- **Relations:** N:1 unique FK `user_id -> users.id`.
- **DSR / Privacy Handling:** Exported by `GET /api/online/account/export` and purged on DSR account deletion.

---

## Verification

```bash
npx tsx --test src/db/economyRepository.test.ts src/db/migrationCheck.test.ts
```

---

[Back to Database Schema Index](./README.md) | [Documentation Root](../README.md)
