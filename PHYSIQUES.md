# 💪 Stature Scaling & Innate Body Physiques (`PHYSIQUES.md`)

> **Project:** Voxel Realms RPG (`v1.5.0` · `2026-12-13`) · **Supreme Author:** [`creatergame31@gmail.com`](mailto:creatergame31@gmail.com)

Implemented across `src/game/proceduralWorld.ts` (`bodyScale` species geometry) and `src/game/cultivationDeepSystems.ts` (`INNATE_PHYSIQUE_SPECS`, `temperInnatePhysique`, `calculateHeritageBonuses`):

- **4 Innate Physiques (Tiers 1–9):**
  - `iron_meridian_body` (**Iron-Bone Meridian Physique · 铁骨经脉体**): Stabilizes 12 Primary Meridians and fortification resilience.
  - `vajra_titan_body` (**Vajra Titan Sacred Body · 金刚圣体**): High-mitigation vanguard frame (`+24%` base Body defense, `+22%` fortification HP).
  - `azure_lotus_dao_body` (**Azure Lotus Dao Physique · 青莲道体**): Maximizes Qi throughput (`+24%` base Qi flow) for Alchemy and Dual Cultivation.
  - `starlight_astral_body` (**Starlight Astral Physique · 星辰灵体**): Balances Soul/Mind sanctuary endurance against Heart Demons.
- **UI & Persistence:** Attuned and tempered inside `src/components/CultivationLineageMeridianPanel.tsx` and surfaced in `CultivationModal.tsx`.
