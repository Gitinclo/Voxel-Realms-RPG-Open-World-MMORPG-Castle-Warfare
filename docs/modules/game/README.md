# Functional Core Modules (`src/game/`)

**Module Count:** `41` | **Last Updated:** `2026-11-28`

All deterministic gameplay rules, cultivation BigInt formulas, siege netcode, anti-cheat evaluators, world causality, and procedural chunk algorithms live in `src/game/` with zero React/DOM coupling.

| Module                                                     |  LOC   | Exports | Co-Located Test |
| :--------------------------------------------------------- | :----: | :-----: | :-------------: |
| [`actionCombat.ts`](./actionCombat.md)                     | `987`  |  `41`   |       Yes       |
| [`adminModeration.ts`](./adminModeration.md)               | `721`  |  `25`   |       Yes       |
| [`androidDependencies.ts`](./androidDependencies.md)       | `217`  |   `7`   |       Yes       |
| [`antiCheat.ts`](./antiCheat.md)                           | `604`  |  `17`   |       Yes       |
| [`architectOptimization.ts`](./architectOptimization.md)   | `595`  |  `23`   |       Yes       |
| [`audio.ts`](./audio.md)                                   | `496`  |   `1`   |    Indirect     |
| [`avatarCloneShadow.ts`](./avatarCloneShadow.md)           | `539`  |  `22`   |       Yes       |
| [`clanDiplomacy.ts`](./clanDiplomacy.md)                   | `826`  |  `20`   |       Yes       |
| [`clanMath.ts`](./clanMath.md)                             | `550`  |  `19`   |       Yes       |
| [`cosmologicalTreeD3.ts`](./cosmologicalTreeD3.md)         | `754`  |   `9`   |       Yes       |
| [`cppEngine.ts`](./cppEngine.md)                           | `703`  |   `9`   |    Indirect     |
| [`cultivationMath.ts`](./cultivationMath.md)               | `2624` |  `34`   |       Yes       |
| [`dailyLogin.ts`](./dailyLogin.md)                         | `552`  |  `16`   |       Yes       |
| [`dailyMissions.ts`](./dailyMissions.md)                   | `957`  |  `26`   |       Yes       |
| [`economyLedger.ts`](./economyLedger.md)                   | `1423` |  `47`   |       Yes       |
| [`eula.ts`](./eula.md)                                     | `528`  |  `21`   |       Yes       |
| [`godModeCharacter.ts`](./godModeCharacter.md)             | `1621` |  `33`   |       Yes       |
| [`graphicsEngine.ts`](./graphicsEngine.md)                 | `887`  |  `29`   |       Yes       |
| [`heroSkins.ts`](./heroSkins.md)                           | `276`  |  `11`   |       Yes       |
| [`hudPlatformScale.ts`](./hudPlatformScale.md)             | `218`  |   `4`   |       Yes       |
| [`initialData.ts`](./initialData.md)                       | `1079` |  `16`   |    Indirect     |
| [`launchSchedule.ts`](./launchSchedule.md)                 |  `33`  |   `5`   |       Yes       |
| [`loreHistory.ts`](./loreHistory.md)                       | `1601` |  `32`   |       Yes       |
| [`marketplaceSparklineD3.ts`](./marketplaceSparklineD3.md) | `858`  |  `20`   |       Yes       |
| [`math.ts`](./math.md)                                     | `581`  |  `19`   |       Yes       |
| [`omniverse.ts`](./omniverse.md)                           | `3214` |  `44`   |       Yes       |
| [`openWorld3DEngine.ts`](./openWorld3DEngine.md)           | `1776` |  `50`   |       Yes       |
| [`proceduralWorld.ts`](./proceduralWorld.md)               | `3115` |  `11`   |       Yes       |
| [`releasePackaging.ts`](./releasePackaging.md)             | `130`  |  `11`   |       Yes       |
| [`serverAuth.ts`](./serverAuth.md)                         | `843`  |  `23`   |       Yes       |
| [`serverHardening.ts`](./serverHardening.md)               | `556`  |  `12`   |       Yes       |
| [`serverPersistence.ts`](./serverPersistence.md)           | `271`  |   `5`   |       Yes       |
| [`siegeNetProtocol.ts`](./siegeNetProtocol.md)             | `1343` |  `50`   |       Yes       |
| [`spatialAudioCues.ts`](./spatialAudioCues.md)             | `276`  |  `15`   |       Yes       |
| [`species.ts`](./species.md)                               | `769`  |  `11`   |       Yes       |
| [`systemValidation.ts`](./systemValidation.md)             | `872`  |   `4`   |       Yes       |
| [`troopTraining.ts`](./troopTraining.md)                   | `517`  |  `20`   |       Yes       |
| [`vipSubscription.ts`](./vipSubscription.md)               | `670`  |  `19`   |       Yes       |
| [`weather.ts`](./weather.md)                               | `216`  |   `7`   |       Yes       |
| [`worldAI.ts`](./worldAI.md)                               | `1389` |  `13`   |       Yes       |
| [`worldCausalityEngine.ts`](./worldCausalityEngine.md)     | `366`  |  `15`   |       Yes       |

---

[Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
