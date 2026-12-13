# Dual Cultivation, Dao Companionship & Lineage Bonds (`DUAL_CULTIVATION_AND_BONDS.md`)

> **Project:** Voxel Realms RPG (`v1.5.0` · `2026-12-13`) · **Supreme Author:** [`creatergame31@gmail.com`](mailto:creatergame31@gmail.com)

Cooperative cultivation resonance mechanics, Sect hierarchy integration, Master–Disciple inheritance, and Guild/Alliance pact multipliers implemented across `src/game/sectHierarchySystem.ts`, `src/game/cultivationMath.ts`, `src/components/SectHierarchyBondTab.tsx`, and `POST /api/online/progression/sect-action`.

---

## 1. Dual Cultivation & Dao Companion Resonance (`src/game/sectHierarchySystem.ts`)

- **Bonded Dao Companions:** Select among **Su Qinghe (`苏清禾`)**, **Lin Xuan (`林玄`)**, and **Ye Ling (`叶灵`)** inside `ClanModal.tsx` (`Sect & Dual Bond` tab).
- **Resonance Leveling (`Lv. 1–10`):** Completing Dual Cultivation sessions grants affinity XP, Sect Contribution (`+25`), and passive Qi/Soul/Mind resonance bonuses (`calculateSectAndBondBonuses`) wired directly into `src/App.tsx`, capped by the cultivator's current Sect Rank ceiling (`dualBondMaxLevel`).

## 2. Master–Disciple & Sect Transmission (`src/game/cultivationMath.ts`)

- **Proximity Resonance & Taxation (`5%–20%`):** Masters nurture disciples for shared Spirit Stone revenue and passive resonance.
- **Skill Scroll Transmission:** Senior cultivators imprint learned skills onto tradable Jade Scrolls (`createTransmissionSkillScroll`).

## 3. Consent, Safety & Authoritative Persistence

- Companion pairing and Sect actions are synchronized via idempotent `POST /api/online/progression/sect-action` calls (`src/server/routes/progressionRoutes.ts`) under HMAC session + Charge-Safe Lockdown enforcement.
- Harassment or exploitation violates `COMMUNITY_GUIDELINES.md` and escalates to Admin review (`creatergame31@gmail.com`).
