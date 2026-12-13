# ⚗️ Alchemy Cauldron, Talismans & Artifact Forging (`ALCHEMY_AND_PILLS.md`)

> **Project:** Voxel Realms RPG (`v1.5.0` · `2026-12-13`) · **Supreme Author:** [`creatergame31@gmail.com`](mailto:creatergame31@gmail.com)

Implemented in `src/game/cultivationDeepSystems.ts` (`CRAFTING_RECIPES`, `evaluateCraftPreview`, `executeCraftRecipe`, `socketSpiritStoneIntoArtifact`, `forageCraftingMaterials`), `src/components/CultivationCraftingPavilionPanel.tsx`, and authoritative endpoint `POST /api/online/progression/craft`:

- **Three Crafting Disciplines:**
  - **Alchemy Cauldron:** Refines Qi Condensation, Jade Marrow Foundation, and Dragon-Tiger Golden Core pills from Spirit Herbs, Beast Cores, and Astral Ores, scaled by cauldron Flame Focus and Fire/Wood Root & Vermilion Phoenix bonuses.
  - **Talisman Inscription:** Scribes timed multi-charge Thunder Ward, Myriad Sword, and Spirit-Gathering talismans boosting Qi density, breakthrough rate, and combat attack.
  - **Artifact Forging & Socketing:** Forges equippable Weapons, Armor, and Relics with rarity/purity scaling and Spirit Stone sockets (`+5% ATK`, `+4% DEF`, `+4% Qi` per socket).
- **Authoritative Server Sync:** Authenticated crafting dispatches idempotent `POST /api/online/progression/craft` requests under Charge-Safe Lockdown enforcement (`src/server/routes/progressionRoutes.ts`).
