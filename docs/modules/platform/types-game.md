# Module Reference: `game.ts`

- **Source File:** [`src/types/game.ts`](../../../src/types/game.ts)
- **Architectural Layer:** Shared Domain Types (`src/types/`)
- **Lines of Code:** `611`
- **Exported Symbols:** `55`
- **Last Updated:** `2026-11-28`

---

## Overview

Implements the `game.ts` module within the **Shared Domain Types (`src/types/`)** layer of Voxel Realms RPG (React hooks, Firebase/Firestore/API clients, OAuth helpers, and core TypeScript domain models).

---

## Exported API Surface

| Symbol                       | Kind        | Defined At |
| :--------------------------- | :---------- | :--------- |
| `TroopType`                  | `type`      | Line 6     |
| `HeroRarity`                 | `type`      | Line 8     |
| `ResourceType`               | `type`      | Line 10    |
| `TroopTierInfo`              | `interface` | Line 12    |
| `CoreCharacterSpeciesId`     | `type`      | Line 30    |
| `CharacterSpeciesId`         | `type`      | Line 42    |
| `CharacterAppearance`        | `interface` | Line 45    |
| `Hero`                       | `interface` | Line 64    |
| `ResourceNode`               | `interface` | Line 87    |
| `MonsterAIBehaviorState`     | `type`      | Line 100   |
| `MonsterMovementPolicy`      | `type`      | Line 110   |
| `MonsterComplexityBracketId` | `type`      | Line 117   |
| `MonsterAttackPattern`       | `interface` | Line 124   |
| `MonsterEnvInteraction`      | `interface` | Line 137   |
| `WaypointCoord`              | `interface` | Line 151   |
| `MonsterTarget`              | `interface` | Line 156   |
| `NPCRole`                    | `type`      | Line 185   |
| `NPCAIBehaviorState`         | `type`      | Line 187   |
| `NPCDirective`               | `type`      | Line 199   |
| `NPCTradeOffer`              | `interface` | Line 202   |
| `NPC`                        | `interface` | Line 212   |
| `Quest`                      | `interface` | Line 236   |
| `WorldAIEventLog`            | `interface` | Line 251   |
| `ClanRole`                   | `type`      | Line 261   |
| `ClanEmblem`                 | `interface` | Line 263   |
| `ClanPermissions`            | `interface` | Line 282   |
| `ClanVault`                  | `interface` | Line 293   |
| `ClanBuff`                   | `interface` | Line 303   |
| `ClanWarOutpost`             | `interface` | Line 320   |
| `ClanWarState`               | `interface` | Line 329   |
| `ClanCoopBoss`               | `interface` | Line 346   |
| `ClanChatMessage`            | `interface` | Line 359   |
| `ClanLeaderboardEntry`       | `interface` | Line 371   |
| `ClanDiplomaticStance`       | `type`      | Line 387   |
| `ClanTreatyProposalType`     | `type`      | Line 389   |
| `ClanDiplomaticRelation`     | `interface` | Line 391   |
| `ClanDiplomaticProposal`     | `interface` | Line 400   |
| `ClanDiplomaticLogAction`    | `type`      | Line 413   |
| `ClanDiplomaticLogEntry`     | `interface` | Line 424   |
| `ClanDiplomacyState`         | `interface` | Line 435   |
| `Clan`                       | `interface` | Line 441   |
| `ClanMember`                 | `interface` | Line 469   |
| `ActiveRally`                | `interface` | Line 481   |
| `LeaderboardEntry`           | `interface` | Line 497   |
| `GameResources`              | `interface` | Line 508   |
| `PlayerTroopRoster`          | `interface` | Line 517   |
| `COSMIC_LIMITS`              | `const`     | Line 531   |
| `InfiniteCollection`         | `interface` | Line 541   |
| `Universe`                   | `interface` | Line 547   |
| `Multiverse`                 | `interface` | Line 555   |
| `Megaverse`                  | `interface` | Line 563   |
| `Omniverse`                  | `interface` | Line 571   |
| `Overvoid`                   | `interface` | Line 579   |
| `OblivionDomainState`        | `interface` | Line 590   |
| `WhitePageRoot`              | `interface` | Line 600   |

---

## Dependency Profile

### External Packages

- _(None — zero external package imports)_

### Internal Relative Imports

- _(None — leaf module with zero internal relative imports)_

---

## Verification & Quality Gates

- **Unit Test Suite:** Covered indirectly by integration and type-check gates (`npm run validate`)
- **Type Check:** `npm run lint` (`tsc --noEmit`)
- **Full Repository Gate:** `npm run validate`

---

[Back to Section Index](./README.md) | [Back to Modules Hub](../README.md) | [Documentation Root](../../README.md)
