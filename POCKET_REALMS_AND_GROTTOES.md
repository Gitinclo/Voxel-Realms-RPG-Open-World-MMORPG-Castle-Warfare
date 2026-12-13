# Pocket Realms, Secret Grottoes & 3D Spirit Vein Sanctuaries (`POCKET_REALMS_AND_GROTTOES.md`)

> **Project:** Voxel Realms RPG (`v1.5.0` · `2026-12-13`) · **Supreme Author:** [`creatergame31@gmail.com`](mailto:creatergame31@gmail.com)

Implemented across `src/game/cultivationMath.ts` (`ECOLOGICAL_REALM_ZONES`, `SECRET_REALM_TRIALS`, `runSecretRealmExpedition`), `src/components/CultivationWorldZonesPanel.tsx`, `src/game/cultivation3DVisuals.ts`, and `src/components/GameCanvas.tsx`.

---

## 1. Static Realm Zones & Realm-Suppressed Secret Realms

- **Ecological Realm Zones:** Tiered open-world regions across Mortal, Immortal, and Dao planes with ambient Qi density multipliers (`1.0x–24.0x`) and Dual-Axis pressure checks mitigated by Law Path comprehension. Switching zones dynamically tints the Three.js Spirit Vein Sanctuary crystal and scene fog.
- **Realm-Suppressed Secret Realms (`3D Grotto` Toggle):** Toggling `3D Grotto` inside `CultivationModal` (`World Zones` tab) activates `activePocketRealmId`, shifting the 3D WebGL viewport into an arcane indigo-violet atmospheric grotto and illuminating the composite **7-part PBR Spirit Vein Sanctuary & Portal Arch** (`createSpiritVeinSanctuaryLandmark`) at ground level (`y = 0`).

## 2. Pooled 3D Heavenly Tribulation VFX (`createHeavenlyTribulationVfxRig`)

- Breakthroughs crossing tribulation thresholds trigger `TribulationVisualEvent` from `CultivationModal` through `src/App.tsx` into `GameCanvas.tsx`, animating pooled zero-GC overhead storm clouds, jagged arc bolts, lightning light flashes, and a protective Qi barrier dome around the player without per-frame allocations.
- All Three.js geometries, materials, and instanced buffers dispose cleanly on `GameCanvas` unmount (`discipline.md`).
