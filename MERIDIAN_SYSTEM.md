# 🌀 Qi Meridian Flow, 20 Acupoints & Grand Cycle (`MERIDIAN_SYSTEM.md`)

> **Project:** Voxel Realms RPG (`v1.5.0` · `2026-12-13`) · **Supreme Author:** [`creatergame31@gmail.com`](mailto:creatergame31@gmail.com)

Implemented in `src/game/cultivationDeepSystems.ts` (`MERIDIAN_NODES`, `unblockMeridianNode`, `calculateMeridianBonuses`) and visualized with an interactive SVG diagram in `src/components/CultivationLineageMeridianPanel.tsx`:

- **20 Sequential Acupoints:** **12 Primary Meridians** (`正经十二脉`, indices `0–11`) plus **8 Extraordinary Vessels** (`奇经八脉`, `Ren Mai`, `Du Mai`, `Chong Mai`, `Dai Mai`, `Yin/Yang Qiao`, `Yin/Yang Wei`, indices `12–19`).
- **Two-Stage Awakening:** Each node progresses sequentially from `locked` → `unblocked` → `perfected` (`+50%` node bonus) using Spirit Stones.
- **Grand Heavenly Cycle Completion:** Unblocking all 20 nodes grants an additional `+40%` Qi generation rate and `+12%` breakthrough stability wired directly into `src/App.tsx`.
