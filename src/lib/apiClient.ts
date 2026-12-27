/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { AuthoritativeGameplayActionType, LedgerResourceKey } from '../game/economyLedger';
export type { LedgerResourceKey };

export type AuthoritativeCommandResult<TData> =
  | { ok: true; status: number; data: TData }
  | { ok: false; status: number; code?: string; error: string };

export interface CastleUpgradeCommandRequest {
  idempotencyKey: string;
  levels?: number;
}

export interface CastleUpgradeCommandResponse {
  ok: true;
  backend?: 'postgres' | 'disk';
  replayed: boolean;
  eventId: string;
  previousLevel: number;
  newLevel: number;
  levelsUpgraded?: number;
  castleLevel: number;
  balances: Record<LedgerResourceKey, string>;
  version: number;
}

export interface PurchaseTroopsCommandRequest {
  idempotencyKey: string;
  branch: 'shieldbearers' | 'shooters' | 'bombers';
  tier: number;
  quantity: number;
}

export interface PurchaseTroopsCommandResponse {
  ok: true;
  backend?: 'postgres' | 'disk';
  replayed: boolean;
  eventId: string;
  branch: 'shieldbearers' | 'shooters' | 'bombers';
  tier: number;
  quantity: number;
  newBranchTierCount: number;
  balances: Record<LedgerResourceKey, string>;
  version: number;
}

export interface MarketTradeCommandRequest {
  idempotencyKey: string;
  fromResource: LedgerResourceKey;
  toResource: LedgerResourceKey;
  inputAmountWire: string;
}

export interface MarketTradeCommandResponse {
  ok: true;
  backend?: 'postgres' | 'disk';
  replayed: boolean;
  eventId: string;
  fromResource: LedgerResourceKey;
  toResource: LedgerResourceKey;
  netOutputWire: string;
  taxAmountWire: string;
  balances: Record<LedgerResourceKey, string>;
  version: number;
}

export interface ClaimActionCommandRequest {
  idempotencyKey: string;
  actionType: AuthoritativeGameplayActionType;
  sectorId?: string;
  entityId?: string;
  occurredAtMs?: number;
}

export interface ClaimActionCommandResponse {
  ok: true;
  backend?: 'postgres' | 'disk';
  replayed: boolean;
  balances: Record<LedgerResourceKey, string>;
}

export function createDeterministicEventId(prefix: string, entropy?: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'evt';
  const suffix =
    entropy?.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) ||
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${cleanPrefix}-${suffix}`;
}

const DEFAULT_API_TIMEOUT_MS = 15_000;
const RETRYABLE_GET_STATUSES = new Set([502, 503, 504]);

function createRequestTimeoutSignal(
  timeoutMs: number = DEFAULT_API_TIMEOUT_MS
): AbortSignal | undefined {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return AbortSignal.timeout(timeoutMs);
  }
  return undefined;
}

export async function getAuthoritativeJson<TRes>(
  url: string,
  fetchImpl: typeof fetch = fetch,
  maxRetries: number = 2
): Promise<AuthoritativeCommandResult<TRes>> {
  let attempt = 0;
  while (true) {
    try {
      const response = await fetchImpl(url, {
        method: 'GET',
        credentials: 'include',
        signal: createRequestTimeoutSignal(),
      });
      if (RETRYABLE_GET_STATUSES.has(response.status) && attempt < maxRetries) {
        attempt += 1;
        await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** (attempt - 1)));
        continue;
      }
      const parsed = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        code?: string;
        error?: string;
      };
      if (!response.ok || parsed.ok === false) {
        return {
          ok: false,
          status: response.status,
          code: parsed.code,
          error: parsed.error || `Authoritative query failed with HTTP ${response.status}.`,
        };
      }
      return {
        ok: true,
        status: response.status,
        data: parsed as TRes,
      };
    } catch (err) {
      if (attempt < maxRetries) {
        attempt += 1;
        await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** (attempt - 1)));
        continue;
      }
      return {
        ok: false,
        status: 0,
        error: err instanceof Error ? err.message : 'Network error executing authoritative query.',
      };
    }
  }
}

async function postAuthoritativeJson<TReq, TRes>(
  url: string,
  payload: TReq,
  fetchImpl: typeof fetch = fetch
): Promise<AuthoritativeCommandResult<TRes>> {
  try {
    const response = await fetchImpl(url, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: createRequestTimeoutSignal(),
    });
    const parsed = (await response.json().catch(() => ({}))) as {
      ok?: boolean;
      code?: string;
      error?: string;
    };
    if (!response.ok || parsed.ok === false) {
      return {
        ok: false,
        status: response.status,
        code: parsed.code,
        error: parsed.error || `Authoritative command failed with HTTP ${response.status}.`,
      };
    }
    return {
      ok: true,
      status: response.status,
      data: parsed as TRes,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err instanceof Error ? err.message : 'Network error executing authoritative command.',
    };
  }
}

export const authoritativeEconomyClient = {
  upgradeCastle(
    req: CastleUpgradeCommandRequest,
    fetchImpl?: typeof fetch
  ): Promise<AuthoritativeCommandResult<CastleUpgradeCommandResponse>> {
    return postAuthoritativeJson('/api/online/economy/castle-upgrade', req, fetchImpl);
  },

  purchaseTroops(
    req: PurchaseTroopsCommandRequest,
    fetchImpl?: typeof fetch
  ): Promise<AuthoritativeCommandResult<PurchaseTroopsCommandResponse>> {
    return postAuthoritativeJson('/api/online/economy/purchase-troops', req, fetchImpl);
  },

  marketTrade(
    req: MarketTradeCommandRequest,
    fetchImpl?: typeof fetch
  ): Promise<AuthoritativeCommandResult<MarketTradeCommandResponse>> {
    return postAuthoritativeJson('/api/online/economy/market-trade', req, fetchImpl);
  },

  claimGameplayAction(
    req: ClaimActionCommandRequest,
    fetchImpl?: typeof fetch
  ): Promise<AuthoritativeCommandResult<ClaimActionCommandResponse>> {
    return postAuthoritativeJson('/api/online/economy/claim-action', req, fetchImpl);
  },
};

export interface GuildWarSnapshotPayload {
  beacons: import('../game/guildWarSystem').SpiritBeaconState[];
  recentRallies: import('../game/guildWarSystem').GuildWarRallyRecord[];
  tacticalPings: import('../game/guildWarSystem').GuildTacticalPing[];
  standings: import('../game/guildWarSystem').GuildWarAllianceStanding[];
  updatedAtIso: string;
}

export interface GuildWarStateResponse {
  ok: true;
  activeSector: import('../game/siegeNetProtocol').TerritorySectorCode;
  guildWar: GuildWarSnapshotPayload;
}

export interface GuildWarRallyRequest {
  idempotencyKey: string;
  sector?: import('../game/siegeNetProtocol').TerritorySectorCode;
  targetId: string;
  targetName: string;
  targetLevel: number;
  isWorldBoss: boolean;
  isRallyMode: boolean;
  weather: import('../game/weather').WeatherType;
  allianceTag?: string;
  heroAttackBonusPct?: number;
  heroDefenseBonusPct?: number;
  vipRallyBonusPct?: number;
  shieldbearersCommitted: string;
  shootersCommitted: string;
  bombersCommitted: string;
}

export interface GuildWarRallyResponse {
  ok: true;
  replayed: boolean;
  rally: import('../game/guildWarSystem').GuildWarRallyRecord;
  balances: Record<LedgerResourceKey, string>;
  guildWar: GuildWarSnapshotPayload;
}

export interface GuildTacticalActionRequest {
  action: 'capture_beacon' | 'tactical_ping';
  idempotencyKey: string;
  beaconId?: string;
  sector?: import('../game/siegeNetProtocol').TerritorySectorCode;
  pingKind?: import('../game/guildWarSystem').TacticalPingKind;
  x?: number;
  z?: number;
  note?: string;
  allianceTag?: string;
}

export interface GuildTacticalActionResponse {
  ok: true;
  replayed: boolean;
  action: 'capture_beacon' | 'tactical_ping';
  beacon?: import('../game/guildWarSystem').SpiritBeaconState;
  ping?: import('../game/guildWarSystem').GuildTacticalPing;
  warScoreDelta?: number;
  balances?: Record<LedgerResourceKey, string>;
  guildWar: GuildWarSnapshotPayload;
}

export const authoritativeGuildWarClient = {
  fetchWarState(
    fetchImpl?: typeof fetch
  ): Promise<AuthoritativeCommandResult<GuildWarStateResponse>> {
    return getAuthoritativeJson('/api/online/guild/war-state', fetchImpl);
  },

  launchWarRally(
    req: GuildWarRallyRequest,
    fetchImpl?: typeof fetch
  ): Promise<AuthoritativeCommandResult<GuildWarRallyResponse>> {
    return postAuthoritativeJson('/api/online/guild/war-rally', req, fetchImpl);
  },

  submitTacticalAction(
    req: GuildTacticalActionRequest,
    fetchImpl?: typeof fetch
  ): Promise<AuthoritativeCommandResult<GuildTacticalActionResponse>> {
    return postAuthoritativeJson('/api/online/guild/tactical-action', req, fetchImpl);
  },
};

export interface DungeonArenaSnapshotPayload {
  seasonId: string;
  seasonName: string;
  dungeons: import('../game/dungeonArenaSystem').BiomeDungeonDefinition[];
  arenaLandmark: import('../game/dungeonArenaSystem').PvpArenaLandmark;
  ladder: import('../game/dungeonArenaSystem').ArenaLadderEntry[];
  recentMatches: import('../game/dungeonArenaSystem').PvpArenaMatchOutcome[];
  recentRaids: import('../game/dungeonArenaSystem').DungeonRaidOutcome[];
  updatedAtIso: string;
}

export interface ArenaStateResponse {
  ok: true;
  activeSector: import('../game/siegeNetProtocol').TerritorySectorCode;
  arena: DungeonArenaSnapshotPayload;
}

export interface DungeonRaidEncounterRequest {
  idempotencyKey: string;
  dungeonId: string;
  partySize: import('../game/dungeonArenaSystem').DungeonPartySize;
  weather: import('../game/weather').WeatherType;
  allianceTag?: string;
  heroAttackBonusPct?: number;
  shieldbearersCommitted: string;
  shootersCommitted: string;
  bombersCommitted: string;
}

export interface DungeonRaidEncounterResponse {
  ok: true;
  replayed: boolean;
  raid: import('../game/dungeonArenaSystem').DungeonRaidOutcome;
  balances: Record<LedgerResourceKey, string>;
  arena: DungeonArenaSnapshotPayload;
}

export interface PvpArenaDuelRequest {
  idempotencyKey: string;
  mode: import('../game/dungeonArenaSystem').PvpArenaMode;
  opponentTier: import('../game/dungeonArenaSystem').PvpOpponentTier;
  allianceTag?: string;
  heroAttackBonusPct?: number;
  troopsCommitted: string;
}

export interface PvpArenaDuelResponse {
  ok: true;
  replayed: boolean;
  match: import('../game/dungeonArenaSystem').PvpArenaMatchOutcome;
  ladderEntry?: import('../game/dungeonArenaSystem').ArenaLadderEntry;
  balances: Record<LedgerResourceKey, string>;
  arena: DungeonArenaSnapshotPayload;
}

export interface GuildTournamentResponse {
  ok: true;
  tournament: import('../game/dungeonArenaSystem').SeasonalTournamentSnapshot;
}

export interface AllianceDiplomacyRequest {
  idempotencyKey: string;
  actorAllianceTag?: string;
  targetAllianceTag: string;
  treatyKind: import('../game/dungeonArenaSystem').DiplomacyTreatyKind;
}

export interface AllianceDiplomacyResponse {
  ok: true;
  replayed: boolean;
  treaty: import('../game/dungeonArenaSystem').AllianceDiplomacyTreaty;
  tournament: import('../game/dungeonArenaSystem').SeasonalTournamentSnapshot;
}

export const authoritativeDungeonArenaClient = {
  fetchArenaState(
    fetchImpl?: typeof fetch
  ): Promise<AuthoritativeCommandResult<ArenaStateResponse>> {
    return getAuthoritativeJson('/api/online/arena/state', fetchImpl);
  },

  launchDungeonRaid(
    req: DungeonRaidEncounterRequest,
    fetchImpl?: typeof fetch
  ): Promise<AuthoritativeCommandResult<DungeonRaidEncounterResponse>> {
    return postAuthoritativeJson('/api/online/raid/encounter', req, fetchImpl);
  },

  launchArenaDuel(
    req: PvpArenaDuelRequest,
    fetchImpl?: typeof fetch
  ): Promise<AuthoritativeCommandResult<PvpArenaDuelResponse>> {
    return postAuthoritativeJson('/api/online/arena/duel', req, fetchImpl);
  },

  fetchTournamentState(
    fetchImpl?: typeof fetch
  ): Promise<AuthoritativeCommandResult<GuildTournamentResponse>> {
    return getAuthoritativeJson('/api/online/guild/tournament', fetchImpl);
  },

  enactDiplomacyTreaty(
    req: AllianceDiplomacyRequest,
    fetchImpl?: typeof fetch
  ): Promise<AuthoritativeCommandResult<AllianceDiplomacyResponse>> {
    return postAuthoritativeJson('/api/online/guild/diplomacy', req, fetchImpl);
  },
};

export interface SecretRealmsSnapshotPayload {
  realms: import('../game/secretRealmsAuctionSystem').SecretRealmDefinition[];
  recentDelves: import('../game/secretRealmsAuctionSystem').SecretRealmDelveOutcome[];
  vaultItems: import('../game/secretRealmsAuctionSystem').CommanderVaultItem[];
  updatedAtIso: string;
}

export interface SecretRealmsStateResponse {
  ok: true;
  activeSector: import('../game/siegeNetProtocol').TerritorySectorCode;
  secretRealms: SecretRealmsSnapshotPayload;
}

export interface SecretRealmDelveRequest {
  idempotencyKey: string;
  realmId: import('../game/secretRealmsAuctionSystem').SecretRealmId;
  weather: import('../game/weather').WeatherType;
  allianceTag?: string;
  heroAttackBonusPct?: number;
  troopsCommitted: string;
  cultivationRealmIndex?: number;
}

export interface SecretRealmDelveResponse {
  ok: true;
  replayed: boolean;
  delve: import('../game/secretRealmsAuctionSystem').SecretRealmDelveOutcome;
  balances: Record<LedgerResourceKey, string>;
  secretRealms: SecretRealmsSnapshotPayload;
}

export interface AuctionListingsResponse {
  ok: true;
  escrowLevyBps: number;
  listings: import('../game/secretRealmsAuctionSystem').AuctionHouseListing[];
  vaultItems: import('../game/secretRealmsAuctionSystem').CommanderVaultItem[];
  updatedAtIso: string;
}

export interface AuctionCreateListingRequest {
  idempotencyKey: string;
  vaultItemId?: string;
  itemName?: string;
  category?: import('../game/secretRealmsAuctionSystem').AuctionItemCategory;
  rarity?: import('../game/secretRealmsAuctionSystem').AuctionItemRarity;
  inscribedEffect?: string;
  currency: import('../game/secretRealmsAuctionSystem').AuctionCurrency;
  priceWire: string;
  allianceTag?: string;
}

export interface AuctionCreateListingResponse {
  ok: true;
  replayed: boolean;
  listing: import('../game/secretRealmsAuctionSystem').AuctionHouseListing;
  listings: import('../game/secretRealmsAuctionSystem').AuctionHouseListing[];
  vaultItems: import('../game/secretRealmsAuctionSystem').CommanderVaultItem[];
}

export interface AuctionBuyoutRequest {
  idempotencyKey: string;
  listingId: string;
}

export interface AuctionBuyoutResponse {
  ok: true;
  replayed: boolean;
  listing: import('../game/secretRealmsAuctionSystem').AuctionHouseListing;
  acquiredItem?: import('../game/secretRealmsAuctionSystem').CommanderVaultItem;
  balances: Record<LedgerResourceKey, string>;
  listings: import('../game/secretRealmsAuctionSystem').AuctionHouseListing[];
  vaultItems: import('../game/secretRealmsAuctionSystem').CommanderVaultItem[];
}

export interface ImmortalAssemblySnapshotPayload {
  landmark: import('../game/secretRealmsAuctionSystem').ImmortalAssemblyLandmark;
  cycleId: string;
  eventName: string;
  eventSubtitle: string;
  globalTributePoints: number;
  activeYieldBonusPct: number;
  milestones: import('../game/secretRealmsAuctionSystem').AssemblyMilestoneTier[];
  leaderboard: import('../game/secretRealmsAuctionSystem').AssemblyContributorEntry[];
  updatedAtIso: string;
}

export interface ImmortalAssemblyStateResponse {
  ok: true;
  assembly: ImmortalAssemblySnapshotPayload;
}

export interface ImmortalAssemblyContributeRequest {
  idempotencyKey: string;
  resource: import('../game/secretRealmsAuctionSystem').AssemblyContributionResource;
  amountWire: string;
  allianceTag?: string;
}

export interface ImmortalAssemblyContributeResponse {
  ok: true;
  replayed: boolean;
  tributePointsAdded: number;
  rewardDiamondsWire: string;
  balances: Record<LedgerResourceKey, string>;
  assembly: ImmortalAssemblySnapshotPayload;
}

export const authoritativeSecretRealmsClient = {
  fetchState(
    fetchImpl?: typeof fetch
  ): Promise<AuthoritativeCommandResult<SecretRealmsStateResponse>> {
    return getAuthoritativeJson('/api/online/secret-realms/state', fetchImpl);
  },

  launchDelve(
    req: SecretRealmDelveRequest,
    fetchImpl?: typeof fetch
  ): Promise<AuthoritativeCommandResult<SecretRealmDelveResponse>> {
    return postAuthoritativeJson('/api/online/secret-realms/delve', req, fetchImpl);
  },
};

export const authoritativeAuctionClient = {
  fetchListings(
    fetchImpl?: typeof fetch
  ): Promise<AuthoritativeCommandResult<AuctionListingsResponse>> {
    return getAuthoritativeJson('/api/online/auction/listings', fetchImpl);
  },

  createListing(
    req: AuctionCreateListingRequest,
    fetchImpl?: typeof fetch
  ): Promise<AuthoritativeCommandResult<AuctionCreateListingResponse>> {
    return postAuthoritativeJson('/api/online/auction/list', req, fetchImpl);
  },

  buyoutListing(
    req: AuctionBuyoutRequest,
    fetchImpl?: typeof fetch
  ): Promise<AuthoritativeCommandResult<AuctionBuyoutResponse>> {
    return postAuthoritativeJson('/api/online/auction/buyout', req, fetchImpl);
  },
};

export const authoritativeAssemblyClient = {
  fetchState(
    fetchImpl?: typeof fetch
  ): Promise<AuthoritativeCommandResult<ImmortalAssemblyStateResponse>> {
    return getAuthoritativeJson('/api/online/assembly/state', fetchImpl);
  },

  contribute(
    req: ImmortalAssemblyContributeRequest,
    fetchImpl?: typeof fetch
  ): Promise<AuthoritativeCommandResult<ImmortalAssemblyContributeResponse>> {
    return postAuthoritativeJson('/api/online/assembly/contribute', req, fetchImpl);
  },
};
