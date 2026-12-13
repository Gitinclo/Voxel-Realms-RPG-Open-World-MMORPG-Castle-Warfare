# 🏯 Sect Hierarchy, Pavilion Vault & Clan Alliances (`SECT_HIERARCHY.md`)

> **Project:** Voxel Realms RPG (`v1.5.0` · `2026-12-13`) · **Supreme Author:** [`creatergame31@gmail.com`](mailto:creatergame31@gmail.com)

Implemented across `src/game/sectHierarchySystem.ts` (`SECT_RANK_LADDER`, `donateToSectVault`, `claimSectVaultMaterials`, `attemptSectRankPromotion`), `src/components/SectHierarchyBondTab.tsx` inside `ClanModal.tsx`, `src/game/clanMath.ts`, and `POST /api/online/progression/sect-action`:

- **6-Tier Sect Rank Ladder:** `Outer Disciple (外门弟子)` → `Inner Disciple (内门弟子)` → `Core Disciple (核心弟子)` → `Pavilion Elder (内阁长老)` → `Supreme Grand Elder (太上长老)` → `Sect Patriarch (宗门老祖)`, granting `+5%` to `+75%` Sect Qi Aura, expanded Vault requisitions, and higher Dual Cultivation caps.
- **Pavilion Vault & Missions:** Members complete Sect contribution missions, donate Spirit Stones to strengthen communal Vault reserves, and requisition Spirit Herbs, Beast Cores, and Astral Ores for the Crafting Pavilion.
- **Clan Diplomacy & 9-Sector Wars:** Paired with `ClanDiplomacyTab.tsx` and `/ws/siege` across Sectors `A1`–`C3`.
