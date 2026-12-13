# 🌱 Elemental Spirit Roots & Aptitude Multipliers (`SPIRIT_ROOTS.md`)

> **Project:** Voxel Realms RPG (`v1.5.0` · `2026-12-13`) · **Supreme Author:** [`creatergame31@gmail.com`](mailto:creatergame31@gmail.com)

Implemented in `src/game/cultivationDeepSystems.ts` (`SPIRIT_ROOT_SPECS`, `SPIRIT_ROOT_GRADE_MULT`, `purifySpiritRoot`, `calculateHeritageBonuses`) and `src/components/CultivationLineageMeridianPanel.tsx`:

- **8 Elemental Spirit Roots:** `lightning`, `void`, `fire`, `water`, `earth`, `ice`, `wood`, and `chaos`, each linking favored weather (`Clear`, `Rain`, `Snow`, `Storm` via `src/game/weather.ts`) to a `1.40x–1.65x` Qi absorption multiplier and Tribulation Lightning resistance (`10%–22%`).
- **5 Root Purity Grades:** `Mortal Mixed` (`0%+`), `True Element` (`45%+`), `Heavenly Single` (`72%+`), `Mutant Sacred` (`88%+`), and `Primordial Chaos` (`96%+`), refinable using Spirit Stones inside the **Lineage & Meridians** tab of `CultivationModal.tsx`.
- **Passive & Active Wiring:** `calculateHeritageBonuses()` feeds both the 1Hz passive Qi absorption loop and active Meditation bursts in `src/App.tsx`, while Fire/Wood roots also boost Alchemy Cauldron purity.
