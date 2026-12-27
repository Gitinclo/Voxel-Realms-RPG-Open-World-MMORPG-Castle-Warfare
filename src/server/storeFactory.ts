/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { INITIAL_MODERATED_PLAYERS, INITIAL_SUPPORT_TICKETS } from '../game/adminModeration';
import {
  ALL_TERRITORY_SECTORS,
  AuthoritativeSiegeSectorState,
  TerritorySectorCode,
  createInitialAuthoritativeSiegeSectorState,
} from '../game/siegeNetProtocol';
import type { PersistedMultiRegionStore } from './types';
import { createInitialGuildWarState } from '../game/guildWarSystem';
import { createInitialDungeonArenaState } from '../game/dungeonArenaSystem';
import { createInitialSecretRealmAuctionState } from '../game/secretRealmsAuctionSystem';

export function isValidPersistedStore(raw: unknown): raw is PersistedMultiRegionStore {
  if (!raw || typeof raw !== 'object') return false;
  const parsed = raw as Partial<PersistedMultiRegionStore>;
  return Boolean(
    parsed.sectors &&
    typeof parsed.sectors === 'object' &&
    parsed.sectors.B2 &&
    typeof parsed.activeSector === 'string' &&
    Array.isArray(parsed.moderatedPlayers)
  );
}

export function createDefaultStore(): PersistedMultiRegionStore {
  const sectors = {} as Record<TerritorySectorCode, AuthoritativeSiegeSectorState>;
  for (const sector of ALL_TERRITORY_SECTORS) {
    sectors[sector] = createInitialAuthoritativeSiegeSectorState(sector);
  }

  const nowIso = new Date().toISOString();
  return {
    primaryClusterId: 'us-east-solara-1',
    activeSector: 'B2',
    lastDiskFlushIso: nowIso,
    sectors,
    commanders: {
      'player-commander-01': {
        commanderId: 'player-commander-01',
        commanderName: 'Sovereign Vanguard',
        email: 'player01@voxelrealms.example',
        allianceTag: 'SOL',
        castleLevel: 12,
        cultivationRealmIndex: 2,
        vipTier: 0,
        karma: 50,
        garrisonTroopsWire: '250000',
        discoveredCodexCount: 4,
        preferredRegion: 'us-east-solara-1',
        updatedAtIso: nowIso,
      },
    },
    moderatedPlayers: [...INITIAL_MODERATED_PLAYERS],
    supportTickets: [...INITIAL_SUPPORT_TICKETS],
    securityAuditLog: [],
    activeDecrees: [],
    speciesSwitchGlobalApproved: false,
    economyAccounts: {},
    vipSubscriptions: {},
    heroPityByCommander: {},
    heroesByCommander: {},
    resourceNodeStateByCommander: {},
    chargeSafeLocks: {},
    craftingStatesByCommander: {},
    sectStatesByCommander: {},
    guildWarState: createInitialGuildWarState(nowIso),
    dungeonArenaState: createInitialDungeonArenaState(nowIso),
    secretRealmAuctionState: createInitialSecretRealmAuctionState(nowIso),
    leaderboardEntries: {
      'sovereign-han-jue': {
        commanderId: 'sovereign-han-jue',
        commanderName: 'Han Jue',
        clanTag: 'DAO',
        castleLevel: 100,
        powerWire: '985000000000000',
        monstersSlain: 4820,
        rankTier: 'Sovereign',
        updatedAtIso: nowIso,
      },
      'sovereign-aurelia': {
        commanderId: 'sovereign-aurelia',
        commanderName: 'Empress Aurelia',
        clanTag: 'SOL',
        castleLevel: 94,
        powerWire: '142500000000000',
        monstersSlain: 3190,
        rankTier: 'Sovereign',
        updatedAtIso: nowIso,
      },
      'warlord-drake': {
        commanderId: 'warlord-drake',
        commanderName: 'Kaelen Ironcrown',
        clanTag: 'VALOR',
        castleLevel: 76,
        powerWire: '1840000000000',
        monstersSlain: 1750,
        rankTier: 'Sovereign',
        updatedAtIso: nowIso,
      },
      'player-commander-01': {
        commanderId: 'player-commander-01',
        commanderName: 'Sovereign Vanguard',
        clanTag: 'SOL',
        castleLevel: 12,
        powerWire: '45800000',
        monstersSlain: 92,
        rankTier: 'Commander',
        updatedAtIso: nowIso,
      },
    },
  };
}
