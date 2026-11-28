# Gameplay, World & Engineering Guides

**Guide Count:** `21` | **Last Updated:** `2026-11-28`

Deep-dive handbooks grounded directly in the Voxel Realms RPG codebase.

| Guide                                                                                             | Primary Source                             | Companion File                            |
| :------------------------------------------------------------------------------------------------ | :----------------------------------------- | :---------------------------------------- |
| [Playable Species & Rebirth Compendium](./species-compendium.md)                                  | `src/game/species.ts`                      | `src/game/species.test.ts`                |
| [Omniverse Realms & Dimensional Atlas](./omniverse-realms-atlas.md)                               | `src/game/omniverse.ts`                    | `src/game/omniverse.test.ts`              |
| [Siege Sectors (A1–C3) Tactical Map & Netcode Guide](./siege-sectors-tactical-map.md)             | `src/game/siegeNetProtocol.ts`             | `src/game/siegeNetProtocol.test.ts`       |
| [Troop Classes, Tiers & Barracks Training Guide](./troop-units-and-barracks.md)                   | `src/game/troopTraining.ts`                | `src/components/TroopBarracksModal.tsx`   |
| [Hero Skins, Visual Loadouts & Cosmetic Entitlements](./hero-skins-and-cosmetics.md)              | `src/game/heroSkins.ts`                    | `src/components/HeroModal.tsx`            |
| [Action Combat Combos, Stamina & Dodge I-Frames Guide](./action-combat-mechanics.md)              | `src/game/actionCombat.ts`                 | `src/components/ActionCombatOverlay.tsx`  |
| [World Causality, Karma Ripples & Sovereign Decrees](./world-causality-system.md)                 | `src/game/worldCausalityEngine.ts`         | `src/game/worldCausalityEngine.test.ts`   |
| [Dynamic Weather Cycles & Environmental Hazards](./dynamic-weather-and-hazards.md)                | `src/game/weather.ts`                      | `src/components/WeatherModal.tsx`         |
| [Four-Path Cultivation & BigInt Breakthrough Math](./cultivation-progression-guide.md)            | `src/game/cultivationMath.ts`              | `src/components/CultivationModal.tsx`     |
| [Clan Diplomacy, Treaties & Territory Warfare](./clan-diplomacy-and-warfare.md)                   | `src/game/clanDiplomacy.ts`                | `src/components/ClanDiplomacyTab.tsx`     |
| [Castle Fortifications & Citadel Upgrade Economics](./castle-fortification-upgrades.md)           | `src/components/CastleModal.tsx`           | `src/server/routes/economyRoutes.ts`      |
| [Commodity Marketplace, Taxes & Sparkline Analytics](./commodity-marketplace-trading.md)          | `src/game/marketplaceSparklineD3.ts`       | `src/components/MarketplaceModal.tsx`     |
| [Daily Login Streaks & Mission Claim Cooldowns](./daily-login-and-missions.md)                    | `src/game/dailyMissions.ts`                | `src/game/dailyLogin.ts`                  |
| [VIP Tiers, Progression Perks & Guardrails](./vip-membership-benefits.md)                         | `src/game/vipSubscription.ts`              | `src/components/VipSubscriptionModal.tsx` |
| [World AI Director & Procedural Event Scheduling](./world-ai-director-events.md)                  | `src/game/worldAI.ts`                      | `src/components/WorldAIDirectorModal.tsx` |
| [Avatar Clone Shadow & Mirror Projection Mechanics](./avatar-clone-shadow-system.md)              | `src/game/avatarCloneShadow.ts`            | `src/game/avatarCloneShadow.test.ts`      |
| [Spatial Audio Cues & Web Audio Synthesis Guide](./spatial-audio-soundscape.md)                   | `src/game/spatialAudioCues.ts`             | `src/hooks/useSpatialAudioCues.ts`        |
| [256x256 Voxel Chunk Streaming & Debug Overlay Guide](./chunk-grid-streaming-and-debug.md)        | `src/components/ChunkGridDebugOverlay.tsx` | `src/App.tsx`                             |
| [Responsive HUD Platform Scaling & Accessibility Guide](./hud-scaling-and-accessibility.md)       | `src/game/hudPlatformScale.ts`             | `src/components/GameHUD.tsx`              |
| [Local Development Workflow & Environment Setup](./local-development-workflow.md)                 | `server.ts`                                | `.env.example`                            |
| [Testing, Contract Parity & Pre-Commit Validation Playbook](./testing-and-validation-playbook.md) | `package.json`                             | `src/game/systemValidation.ts`            |

---

[Back to Documentation Root](../README.md)
