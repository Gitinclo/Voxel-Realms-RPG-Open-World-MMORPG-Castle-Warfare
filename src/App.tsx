/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import confetti from 'canvas-confetti';
import { useAuth } from './contexts/AuthContext';
import {
  publishGlobalLeaderboardEntry,
  subscribeToCommanderSave,
  subscribeToGlobalLeaderboard,
  syncUserAccountDocuments,
} from './lib/firestore';
import {
  CharacterAppearance,
  Clan,
  ClanMember,
  ClanRole,
  ClanEmblem,
  ClanBuff,
  ClanChatMessage,
  ClanDiplomacyState,
  ClanLeaderboardEntry,
  ClanTreatyProposalType,
  GameResources,
  Hero,
  LeaderboardEntry,
  MonsterTarget,
  NPC,
  NPCDirective,
  NPCTradeOffer,
  PlayerTroopRoster,
  Quest,
  ResourceNode,
  ResourceType,
  TroopType,
  WorldAIEventLog,
} from './types/game';
import {
  INITIAL_CLAN,
  INITIAL_CLAN_MEMBERS,
  INITIAL_CLAN_CHAT,
  INITIAL_CLAN_LEADERBOARD,
  INITIAL_HEROES,
  INITIAL_LEADERBOARD,
  INITIAL_MONSTERS,
  INITIAL_NPCS,
  INITIAL_RESOURCE_NODES,
  INITIAL_TROOPS,
} from './game/initialData';
import {
  calculateCastleTroopCapacity,
  calculateMultiplicativePowerRating,
  formatBigInt,
  getCastleUpgradeCost,
  getTroopTierInfo,
  MAX_CASTLE_LEVEL,
} from './game/math';
import { calculateOutpostAssault } from './game/clanMath';
import {
  buildInitialDiplomacyState,
  declareClanWar,
  dissolveDiplomaticPact,
  respondToDiplomaticProposal,
  sendDiplomaticProposal,
} from './game/clanDiplomacy';
import { applyTroopPromotion } from './game/troopTraining';
import { applySkinToHero, HERO_SKIN_CATALOG, HeroSkinId } from './game/heroSkins';
import { sound } from './game/audio';
import { detectInitialTargetPlatform } from './game/hudPlatformScale';
import { useSpatialAudioCues } from './hooks/useSpatialAudioCues';
import { useSovereignFlightAndTeleport } from './hooks/useSovereignFlightAndTeleport';
import { useDailySystems } from './hooks/useDailySystems';
import { useLoreAndEula } from './hooks/useLoreAndEula';
import { useUsbJuiceJackGuard } from './hooks/useUsbJuiceJackGuard';
import {
  authoritativeAssemblyClient,
  authoritativeAuctionClient,
  authoritativeDungeonArenaClient,
  authoritativeEconomyClient,
  authoritativeGuildWarClient,
  authoritativeSecretRealmsClient,
  createDeterministicEventId,
  type DungeonArenaSnapshotPayload,
  type GuildWarRallyResponse,
  type GuildWarSnapshotPayload,
  type ImmortalAssemblySnapshotPayload,
  type LedgerResourceKey,
  type SecretRealmsSnapshotPayload,
} from './lib/apiClient';
import {
  CANONICAL_SECRET_REALMS,
  IMMORTAL_ASSEMBLY_LANDMARK,
  createInitialSecretRealmAuctionState,
  sortAssemblyContributors,
  type AssemblyContributionResource,
  type AuctionCurrency,
  type AuctionHouseListing,
  type AuctionItemCategory,
  type AuctionItemRarity,
  type SecretRealmDelveOutcome,
  type SecretRealmId,
} from './game/secretRealmsAuctionSystem';
import {
  CANONICAL_BIOME_DUNGEONS,
  PVP_ARENA_LANDMARK,
  buildSeasonalTournamentSnapshot,
  createInitialDungeonArenaState,
  sortArenaLadder,
  type DiplomacyTreatyKind,
  type DungeonPartySize,
  type DungeonRaidOutcome,
  type PvpArenaMatchOutcome,
  type PvpArenaMode,
  type PvpOpponentTier,
  type SeasonalTournamentSnapshot,
} from './game/dungeonArenaSystem';
import {
  createInitialGuildWarState,
  sortGuildWarStandings,
  type SpiritBeaconState,
  type TacticalPingKind,
} from './game/guildWarSystem';
import {
  computeAscendedHero,
  computeResourceNodeHarvest,
  executeDeterministicHeroSummonBatch,
  getHeroAscensionDiamondCost,
  HERO_SUMMON_SINGLE_DIAMOND_COST,
  HERO_SUMMON_TEN_DIAMOND_COST,
  parseBigIntWireSafe,
  type HeroPityState,
  type ServerLeaderboardEntry,
} from './game/progressionSystem';
import { SiegeWebSocketClient, type LiveSiegeTelemetry } from './lib/siegeWsClient';
import {
  GameCanvas,
  type Hdr10DisplayPreset,
  type LiveMarchingCohortVisual,
} from './components/GameCanvas';
import { GameHUD } from './components/GameHUD';
import { TitleScreen } from './components/TitleScreen';

const MODAL_LOADERS = {
  castle: () => import('./components/CastleModal').then((m) => ({ default: m.CastleModal })),
  troops: () =>
    import('./components/TroopBarracksModal').then((m) => ({ default: m.TroopBarracksModal })),
  character: () =>
    import('./components/CharacterCreationModal').then((m) => ({
      default: m.CharacterCreationModal,
    })),
  hero: () => import('./components/HeroModal').then((m) => ({ default: m.HeroModal })),
  clan: () => import('./components/ClanModal').then((m) => ({ default: m.ClanModal })),
  world_boss: () =>
    import('./components/WorldBossRallyModal').then((m) => ({ default: m.WorldBossRallyModal })),
  gather: () =>
    import('./components/ResourceGatherModal').then((m) => ({ default: m.ResourceGatherModal })),
  leaderboard: () =>
    import('./components/LeaderboardModal').then((m) => ({ default: m.LeaderboardModal })),
  cpp_arch: () =>
    import('./components/CppArchitectureModal').then((m) => ({ default: m.CppArchitectureModal })),
  admin_console: () =>
    import('./components/AdminConsoleModal').then((m) => ({ default: m.AdminConsoleModal })),
  weather: () => import('./components/WeatherModal').then((m) => ({ default: m.WeatherModal })),
  cultivation: () =>
    import('./components/CultivationModal').then((m) => ({ default: m.CultivationModal })),
  world_ai: () =>
    import('./components/WorldAIDirectorModal').then((m) => ({ default: m.WorldAIDirectorModal })),
  daily_login: () =>
    import('./components/DailyLoginModal').then((m) => ({ default: m.DailyLoginModal })),
  daily_missions: () =>
    import('./components/DailyMissionModal').then((m) => ({ default: m.DailyMissionModal })),
  vip_subscription: () =>
    import('./components/VipSubscriptionModal').then((m) => ({ default: m.VipSubscriptionModal })),
  lore_history: () =>
    import('./components/LoreHistoryModal').then((m) => ({ default: m.LoreHistoryModal })),
  cosmological_admin: () =>
    import('./components/CosmologicalAdminModal').then((m) => ({
      default: m.CosmologicalAdminModal,
    })),
  gmail: () => import('./components/GmailModal').then((m) => ({ default: m.GmailModal })),
  eula: () => import('./components/EulaModal').then((m) => ({ default: m.EulaModal })),
  marketplace: () =>
    import('./components/MarketplaceModal').then((m) => ({ default: m.MarketplaceModal })),
  orbital_planet: () =>
    import('./components/OrbitalPlanetOverlay').then((m) => ({
      default: m.OrbitalPlanetOverlay,
    })),
  usb_shield: () =>
    import('./components/UsbSecurityShieldModal').then((m) => ({
      default: m.UsbSecurityShieldModal,
    })),
  dungeon_arena: () =>
    import('./components/DungeonArenaModal').then((m) => ({
      default: m.DungeonArenaModal,
    })),
  secret_realms_assembly: () =>
    import('./components/SecretRealmsAssemblyModal').then((m) => ({
      default: m.SecretRealmsAssemblyModal,
    })),
} as const;

type PrefetchableModalKey = keyof typeof MODAL_LOADERS;

const prefetchedModalKeys = new Set<PrefetchableModalKey>();

function prefetchModalChunks(keys: readonly PrefetchableModalKey[]): void {
  for (const key of keys) {
    if (prefetchedModalKeys.has(key)) continue;
    prefetchedModalKeys.add(key);
    void MODAL_LOADERS[key]().catch(() => {
      // Allow retry if a transient network glitch interrupted background prefetching
      prefetchedModalKeys.delete(key);
    });
  }
}

const TITLE_PREFETCH_MODALS: readonly PrefetchableModalKey[] = [
  'eula',
  'vip_subscription',
  'character',
  'daily_missions',
  'daily_login',
];

const GAMEPLAY_PREFETCH_MODALS: readonly PrefetchableModalKey[] = [
  'castle',
  'troops',
  'cultivation',
  'hero',
  'marketplace',
];

const CastleModal = lazy(MODAL_LOADERS.castle);
const TroopBarracksModal = lazy(MODAL_LOADERS.troops);
const CharacterCreationModal = lazy(MODAL_LOADERS.character);
const HeroModal = lazy(MODAL_LOADERS.hero);
const ClanModal = lazy(MODAL_LOADERS.clan);
const WorldBossRallyModal = lazy(MODAL_LOADERS.world_boss);
const ResourceGatherModal = lazy(MODAL_LOADERS.gather);
const LeaderboardModal = lazy(MODAL_LOADERS.leaderboard);
const CppArchitectureModal = lazy(MODAL_LOADERS.cpp_arch);
const AdminConsoleModal = lazy(MODAL_LOADERS.admin_console);
const WeatherModal = lazy(MODAL_LOADERS.weather);
const CultivationModal = lazy(MODAL_LOADERS.cultivation);
const WorldAIDirectorModal = lazy(MODAL_LOADERS.world_ai);
const DailyLoginModal = lazy(MODAL_LOADERS.daily_login);
const DailyMissionModal = lazy(MODAL_LOADERS.daily_missions);
const VipSubscriptionModal = lazy(MODAL_LOADERS.vip_subscription);
const LoreHistoryModal = lazy(MODAL_LOADERS.lore_history);
const CosmologicalAdminModal = lazy(MODAL_LOADERS.cosmological_admin);
const GmailModal = lazy(MODAL_LOADERS.gmail);
const EulaModal = lazy(MODAL_LOADERS.eula);
const MarketplaceModal = lazy(MODAL_LOADERS.marketplace);
const OrbitalPlanetOverlay = lazy(MODAL_LOADERS.orbital_planet);
const UsbSecurityShieldModal = lazy(MODAL_LOADERS.usb_shield);
const DungeonArenaModal = lazy(MODAL_LOADERS.dungeon_arena);
const SecretRealmsAssemblyModal = lazy(MODAL_LOADERS.secret_realms_assembly);
import { ChunkGridDebugOverlay } from './components/ChunkGridDebugOverlay';
import { ActionCombatOverlay, ActionCombatTrigger } from './components/ActionCombatOverlay';
import { PauseMenuModal } from './components/PauseMenuModal';
import {
  ACTION_CLASSES,
  ActionClassId,
  ActionCombatState,
  FieldProvisionId,
  computeCombatHit,
  computeNonDestructiveWaveTopUp,
  createInitialActionCombatState,
  detectWorldZone,
  getDomainSpec,
  purchaseFieldProvision,
  recordMonsterDefeat,
  stepStaminaAndTimers,
  switchActionClass,
  triggerDash,
} from './game/actionCombat';
import {
  CausalityEngineState,
  createInitialCausalityState,
  evaluateCausalityTick,
} from './game/worldCausalityEngine';
import type { BulkExchangeOffer, CurioMarketItem } from './components/MarketplaceModal';
import {
  DEFAULT_EXPECTED_WORLD_CHUNKS,
  evaluateChunkBoundaryProximity,
  evaluateWorldMapStreamingProgress,
} from './game/openWorld3DEngine';
import { calculateVeteranScrollBonuses } from './game/dailyLogin';
import { applyVipDiscountToCosts, checkVipFeatureAccess } from './game/vipSubscription';
import { tickWorldAI, generateRadiantQuestForNPC } from './game/worldAI';
import {
  AnyCultivationPath,
  CultivationPath,
  CultivationPill,
  PlayerCultivationState,
  SpecialtyCultivationPath,
  TribulationVisualEvent,
} from './types/cultivation';
import {
  ALL_PATHS_META,
  CULTIVATION_PATH_LIST,
  CULTIVATION_PATH_META,
  CULTIVATION_REALMS,
  SPECIALTY_PATH_LIST,
  advanceLifespanByYears,
  calculateCatchUpAuraMultiplier,
  calculateEquippedCraftingBonuses,
  calculateEquippedManualsSummary,
  calculateFourPathSynergy,
  calculateHeritageBonuses,
  calculateManualUpgradeCost,
  calculateMeridianBonuses,
  calculatePassiveQiRate,
  createInitialCraftingState,
  createInitialHeritageState,
  createInitialMortalCultivationState,
  evaluateLifespanStatus,
  evaluateZonePressure,
  formatRealmTitle,
  getEcologicalZoneById,
  getLayerNameForPath,
  getManualById,
  getRealmDef,
  rollManualDiscovery,
} from './game/cultivationMath';
import {
  SectHierarchyState,
  calculateSectAndBondBonuses,
  createInitialSectHierarchyState,
} from './game/sectHierarchySystem';
import {
  WeatherType,
  WEATHER_CONFIGS,
  getNextWeather,
  calculateWeatherGatherRate,
} from './game/weather';
import {
  PRIMARY_ADMIN_EMAIL,
  INITIAL_MODERATED_PLAYERS,
  INITIAL_SUPPORT_TICKETS,
  ModeratedPlayerRecord,
  SupportTicket,
  createContactTicket,
  isPrimaryAdminAccount,
} from './game/adminModeration';
import {
  GOD_FLIGHT_SPEC,
  buildMaxedGodCharacterBundle,
  evaluateGodCharacterImmunity,
} from './game/godModeCharacter';
import { getSpeciesSpec } from './game/species';
import {
  TOP_100_OMNIVERSE_SPECIES_NPCS,
  OmniverseSpeciesNpcEntry,
  WhitePageAuthorDecreeType,
  WhitePageRoot,
  executeOmniverseSuperAdminCommand,
  executeWhitePageAuthorDecree,
  getWhitePageSingletonRoot,
  projectOmniverseNpcToWorldNPC,
} from './game/omniverse';
import {
  evaluateOpenWorldLoreDiscovery,
  unlockLoreCodexEntry,
  buildDynamicMonsterCodexEntry,
} from './game/loreHistory';

type ActiveModal =
  | 'none'
  | 'castle'
  | 'troops'
  | 'character'
  | 'hero'
  | 'clan'
  | 'world_boss'
  | 'resources'
  | 'leaderboard'
  | 'cpp_core'
  | 'admin_console'
  | 'weather'
  | 'cultivation'
  | 'world_ai'
  | 'daily_login'
  | 'daily_missions'
  | 'vip_subscription'
  | 'lore_history'
  | 'cosmological_admin'
  | 'gmail'
  | 'eula'
  | 'marketplace'
  | 'orbital_planet'
  | 'usb_shield'
  | 'dungeon_arena'
  | 'secret_realms_assembly';

export default function App() {
  const {
    user: authUser,
    serverSession,
    loading: authLoading,
    authError,
    clearAuthError,
    signInWithGoogle,
    logout: signOutGoogle,
    getFreshIdToken,
    authorizedFetch,
  } = useAuth();
  const [isSyncingAccount, setIsSyncingAccount] = useState<boolean>(false);

  // Query param check for ?autostart=1
  const [gameState, setGameState] = useState<'title' | 'playing' | 'paused'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return 'playing';
      }
    }
    return 'title';
  });

  // Prefetch high-priority lazy modal chunks during browser idle time so dynamic modals
  // (especially EULA, VIP, Character Creation, Castle, Barracks, and Cultivation) render
  // immediately without Suspense flicker or E2E capture race conditions.
  useEffect(() => {
    const targetBatch = gameState === 'title' ? TITLE_PREFETCH_MODALS : GAMEPLAY_PREFETCH_MODALS;
    const runPrefetch = () => {
      prefetchModalChunks(targetBatch);
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(runPrefetch, { timeout: 250 });
      return () => {
        win.cancelIdleCallback?.(idleId);
      };
    }

    const timerId = window.setTimeout(runPrefetch, 120);
    return () => {
      window.clearTimeout(timerId);
    };
  }, [gameState]);

  const [initialGodBundle] = useState(() =>
    buildMaxedGodCharacterBundle({ baseHeroes: INITIAL_HEROES })
  );

  // Player State (Initialized to Max-Out God Character for Root Creator creatergame31@gmail.com)
  const [playerAppearance, setPlayerAppearance] = useState<CharacterAppearance>(
    initialGodBundle.appearance
  );
  const [castleLevel, setCastleLevel] = useState<number>(initialGodBundle.castleLevel);
  const [resources, setResources] = useState<GameResources>(initialGodBundle.resources);
  const [troops, setTroops] = useState<PlayerTroopRoster>(() => {
    const reserveTotal = Object.values(INITIAL_TROOPS).reduce((sum, count) => sum + count, 0n);
    const recruitmentHeadroom = 50_000_000n;
    const baseT20Bombers = initialGodBundle.troops.bomber_t20 ?? 0n;
    return {
      ...INITIAL_TROOPS,
      ...initialGodBundle.troops,
      bomber_t20:
        baseT20Bombers > reserveTotal + recruitmentHeadroom
          ? baseT20Bombers - reserveTotal - recruitmentHeadroom
          : baseT20Bombers,
    };
  });
  const [heroes, setHeroes] = useState<Hero[]>(initialGodBundle.heroes);
  const [playerExp, setPlayerExp] = useState<bigint>(initialGodBundle.playerExp);
  const [clan, setClan] = useState<Clan>(INITIAL_CLAN);
  const [clanMembers, setClanMembers] = useState<ClanMember[]>(INITIAL_CLAN_MEMBERS);
  const [clanCoins, setClanCoins] = useState<bigint>(initialGodBundle.clanCoins);
  const [clanChat, setClanChat] = useState<ClanChatMessage[]>(INITIAL_CLAN_CHAT);
  const [clanLeaderboard, setClanLeaderboard] =
    useState<ClanLeaderboardEntry[]>(INITIAL_CLAN_LEADERBOARD);
  const [clanDiplomacy, setClanDiplomacy] = useState<ClanDiplomacyState>(() =>
    buildInitialDiplomacyState(
      INITIAL_CLAN_LEADERBOARD,
      INITIAL_CLAN.activeWar?.opponentClan.id ?? 'clan_chronos'
    )
  );
  const [monsters, setMonsters] = useState<MonsterTarget[]>(INITIAL_MONSTERS);
  const [resourceNodes, setResourceNodes] = useState<ResourceNode[]>(INITIAL_RESOURCE_NODES);
  const [npcs, setNpcs] = useState<NPC[]>(INITIAL_NPCS);
  const [leaderboard] = useState<LeaderboardEntry[]>(INITIAL_LEADERBOARD);
  const [serverLeaderboardEntries, setServerLeaderboardEntries] = useState<
    ServerLeaderboardEntry[]
  >([]);
  const [firestoreLeaderboardEntries, setFirestoreLeaderboardEntries] = useState<
    ServerLeaderboardEntry[]
  >([]);
  const [leaderboardSyncStatus, setLeaderboardSyncStatus] = useState<
    'idle' | 'syncing' | 'synced' | 'error'
  >('idle');
  const [lastLeaderboardSyncIso, setLastLeaderboardSyncIso] = useState<string | null>(null);
  const [heroPity, setHeroPity] = useState<HeroPityState>({
    totalPulls: 0,
    pullsSinceLegendary: 0,
    pullsSinceDivine: 0,
  });
  const [summonFeedback, setSummonFeedback] = useState<string | null>(null);
  const [nodeRespawnIsoById, setNodeRespawnIsoById] = useState<Record<string, string | null>>({});
  const [hdr10Preset, setHdr10Preset] = useState<Hdr10DisplayPreset>('hdr10_1000');
  const siegeWsRef = useRef<SiegeWebSocketClient | null>(null);
  const [liveWsTelemetry, setLiveWsTelemetry] = useState<LiveSiegeTelemetry>({
    connected: false,
    reconnecting: false,
    sector: 'B2',
    serverTick: 0,
    connectedPeers: 0,
    authenticatedPeers: 0,
    packetsReceived: 0,
    lastPacketBytes: 0,
    cohorts: [],
    guildWar: null,
    arena: null,
    tournament: null,
    secretRealms: null,
    auctionListings: null,
    assembly: null,
    lastError: null,
  });
  const [isZenMode, setIsZenMode] = useState<boolean>(false);
  const [guildWarState, setGuildWarState] = useState<GuildWarSnapshotPayload>(() => {
    const initial = createInitialGuildWarState();
    return {
      beacons: initial.beacons,
      recentRallies: initial.recentRallies,
      tacticalPings: initial.tacticalPings,
      standings: sortGuildWarStandings(initial.standings),
      updatedAtIso: initial.updatedAtIso,
    };
  });
  const [arenaState, setArenaState] = useState<DungeonArenaSnapshotPayload>(() => {
    const initial = createInitialDungeonArenaState();
    return {
      seasonId: initial.seasonId,
      seasonName: initial.seasonName,
      dungeons: [...CANONICAL_BIOME_DUNGEONS],
      arenaLandmark: PVP_ARENA_LANDMARK,
      recentRaids: initial.recentRaidRuns,
      recentMatches: initial.recentArenaMatches,
      ladder: sortArenaLadder(initial.arenaLadder),
      updatedAtIso: initial.updatedAtIso,
    };
  });
  const [tournamentState, setTournamentState] = useState<SeasonalTournamentSnapshot>(() => {
    const initialWar = createInitialGuildWarState();
    const initialArena = createInitialDungeonArenaState();
    return buildSeasonalTournamentSnapshot({
      standings: initialWar.standings,
      arenaState: initialArena,
    });
  });
  const [dungeonArenaTab, setDungeonArenaTab] = useState<'raids' | 'arena' | 'ladder'>('raids');
  const [selectedDungeonId, setSelectedDungeonId] = useState<string>(
    CANONICAL_BIOME_DUNGEONS[0].id
  );
  const [arenaActionBusy, setArenaActionBusy] = useState<boolean>(false);
  const [secretRealmsState, setSecretRealmsState] = useState<SecretRealmsSnapshotPayload>(() => {
    const initial = createInitialSecretRealmAuctionState();
    return {
      realms: [...CANONICAL_SECRET_REALMS],
      recentDelves: initial.recentDelves,
      vaultItems: [],
      updatedAtIso: initial.updatedAtIso,
    };
  });
  const [auctionListings, setAuctionListings] = useState<AuctionHouseListing[]>(() => {
    const initial = createInitialSecretRealmAuctionState();
    return initial.auctionListings;
  });
  const [assemblyState, setAssemblyState] = useState<ImmortalAssemblySnapshotPayload>(() => {
    const initial = createInitialSecretRealmAuctionState();
    return {
      landmark: IMMORTAL_ASSEMBLY_LANDMARK,
      cycleId: initial.assembly.cycleId,
      eventName: initial.assembly.eventName,
      eventSubtitle: initial.assembly.eventSubtitle,
      globalTributePoints: initial.assembly.globalTributePoints,
      activeYieldBonusPct: initial.assembly.activeYieldBonusPct,
      milestones: initial.assembly.milestones,
      leaderboard: sortAssemblyContributors(initial.assembly.contributors),
      updatedAtIso: initial.assembly.updatedAtIso,
    };
  });
  const [secretRealmsTab, setSecretRealmsTab] = useState<'realms' | 'auction' | 'assembly'>(
    'realms'
  );
  const [selectedSecretRealmId, setSelectedSecretRealmId] = useState<SecretRealmId>(
    CANONICAL_SECRET_REALMS[0].id
  );
  const [sraActionBusy, setSraActionBusy] = useState<boolean>(false);
  const [selectedBeaconId, setSelectedBeaconId] = useState<string | null>(null);
  const [beaconActionBusy, setBeaconActionBusy] = useState<boolean>(false);
  const [selectedNpcId, setSelectedNpcId] = useState<string>(INITIAL_NPCS[0].id);
  const playerWorldPosRef = useRef<{ x: number; z: number }>({ x: 0, z: 18 });
  const cameraYawRef = useRef<number>(0);
  const [hudPlayerCoords, setHudPlayerCoords] = useState<{ x: number; z: number }>({
    x: 0,
    z: 18,
  });
  const [fetchedBoundaryKeys, setFetchedBoundaryKeys] = useState<string[]>([]);
  const [streamedChunkCount, setStreamedChunkCount] = useState<number>(9);
  const [isStreamingWorldChunks, setIsStreamingWorldChunks] = useState<boolean>(false);
  const [showChunkDebugOverlay, setShowChunkDebugOverlay] = useState<boolean>(false);
  const streamedChunkKeysRef = useRef<Set<string>>(
    new Set(['-1,-1', '0,-1', '1,-1', '-1,0', '0,0', '1,0', '-1,1', '0,1', '1,1'])
  );

  // Real-Time Action Combat, Ascendant Domain & Causality Engine v2 state
  const [actionCombat, setActionCombat] = useState<ActionCombatState>(() =>
    createInitialActionCombatState('knight')
  );
  const [causalityState, setCausalityState] = useState<CausalityEngineState>(() =>
    createInitialCausalityState()
  );
  const [combatVfxCommand, setCombatVfxCommand] = useState<{
    seq: number;
    kind: ActionCombatTrigger;
    colorHex: number;
    shakeIntensity: number;
  } | null>(null);
  const combatVfxSeqRef = useRef<number>(0);
  const isSprintingRef = useRef<boolean>(false);
  const waveSeedRef = useRef<number>(1);
  const monstersRef = useRef<MonsterTarget[]>(monsters);
  monstersRef.current = monsters;
  const actionCombatRef = useRef<ActionCombatState>(actionCombat);
  actionCombatRef.current = actionCombat;
  const causalityStateRef = useRef<CausalityEngineState>(causalityState);
  causalityStateRef.current = causalityState;
  const timeOfDayRef = useRef<number>(10.5);
  const chunkStreamTimerRef = useRef<number | null>(null);
  const [aiLogs, setAiLogs] = useState<WorldAIEventLog[]>([
    {
      id: 'ai_init_1',
      timestamp: Date.now() - 15000,
      actorName: 'Captain Thorne',
      actorType: 'npc',
      actorLevel: 220,
      category: 'combat',
      message:
        '[Citadel Vanguard Guard] Intercepting Forest Goblin Clan (Lv.12) along eastern road.',
    },
    {
      id: 'ai_init_2',
      timestamp: Date.now() - 10000,
      actorName: 'Gorim Forgehammer',
      actorType: 'npc',
      actorLevel: 320,
      category: 'gathering',
      message:
        '[Master Runic Blacksmith] Prospected Lv.6 Steel Outcrop (+60,800 Steel Ingots added to stash).',
    },
    {
      id: 'ai_init_3',
      timestamp: Date.now() - 5000,
      actorName: 'Celestial Ender Titan [World Boss]',
      actorType: 'monster',
      actorLevel: 1000,
      category: 'environment',
      message:
        'Tier V Apex World Titan channeling Nine-Heavens Starfall Barrage [Sovereign Tempest Active].',
    },
  ]);

  // Multi-Path Cultivation State: starts in Mortal Realm M01 (Layer 1/15) across Qi, Body, Soul, Mind & Weapon
  const [cultivation, setCultivation] = useState<PlayerCultivationState>(() =>
    createInitialMortalCultivationState()
  );
  const [sectState, setSectState] = useState<SectHierarchyState>(() =>
    createInitialSectHierarchyState()
  );
  const sectStateRef = useRef<SectHierarchyState>(sectState);
  sectStateRef.current = sectState;
  const [tribulationVisualEvent, setTribulationVisualEvent] =
    useState<TribulationVisualEvent | null>(null);
  const tribulationSeqRef = useRef<number>(0);

  // Selected entities for modals
  const [selectedMonster, setSelectedMonster] = useState<MonsterTarget>(INITIAL_MONSTERS[0]);
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Always-on Anti-Juice-Jacking & Charge-Safe Defense Shield runtime monitor
  const usbGuard = useUsbJuiceJackGuard({
    hasServerSession: Boolean(serverSession),
    authorizedFetch,
    onNotify: (msg) => setToastMessage(msg),
    onSessionRevoked: () => {
      void signOutGoogle();
    },
  });

  // Day / Night Cycle (hours: 0 to 24)
  const [timeOfDayHours, setTimeOfDayHours] = useState<number>(14.0); // Starts at 2 PM golden daylight
  const [timeSpeedMultiplier, setTimeSpeedMultiplier] = useState<number>(1);
  const [graphicsQuality, setGraphicsQuality] = useState<'ultra' | 'high' | 'balanced'>('ultra');
  const [targetPlatform, setTargetPlatform] = useState<'pc_console' | 'mobile'>(() => {
    if (typeof window === 'undefined') return 'pc_console';
    const hasCoarsePointer =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(pointer: coarse)').matches
        : false;
    return detectInitialTargetPlatform(window.innerWidth, hasCoarsePointer);
  });
  const [hdPackMounted, setHdPackMounted] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(sound.isMuted());
  const [godmode, setGodmode] = useState<boolean>(true);
  const [isTimeFrozen, setIsTimeFrozen] = useState<boolean>(false);
  const [activeAccountEmail, setActiveAccountEmail] = useState<string>(PRIMARY_ADMIN_EMAIL);
  const [moderatedPlayers, setModeratedPlayers] =
    useState<ModeratedPlayerRecord[]>(INITIAL_MODERATED_PLAYERS);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>(INITIAL_SUPPORT_TICKETS);
  const [omniverseRoster, setOmniverseRoster] = useState<OmniverseSpeciesNpcEntry[]>(
    TOP_100_OMNIVERSE_SPECIES_NPCS
  );
  const [cosmologicalTree, setCosmologicalTree] = useState<WhitePageRoot>(() =>
    getWhitePageSingletonRoot()
  );
  const [worldAiInitialTab, setWorldAiInitialTab] = useState<
    'npcs' | 'monsters' | 'telemetry' | 'omniverse'
  >('npcs');

  const handleExecuteOmniverseCommand = (
    command: Parameters<typeof executeOmniverseSuperAdminCommand>[0]['command']
  ) => {
    const res = executeOmniverseSuperAdminCommand({
      actorEmail: activeAccountEmail,
      roster: omniverseRoster,
      command,
    });
    if (!res.allowed) {
      setToastMessage(`🔒 ${res.reason}`);
      return;
    }

    setOmniverseRoster(res.updatedRoster);

    // Sync projected 3D Overworld NPCs while preserving core Citadel NPCs
    const projectedOmniNpcs = res.updatedRoster
      .filter((e) => e.deployedInOverworld)
      .map((e, idx) => projectOmniverseNpcToWorldNPC(e, idx));
    setNpcs((prev) => {
      const coreNpcs = prev.filter((n) => !n.id.startsWith('omni_npc_'));
      return [...coreNpcs, ...projectedOmniNpcs];
    });

    if (res.tributeDiamondsGranted > 0n) {
      setResources((prev) => ({
        ...prev,
        diamond: prev.diamond + res.tributeDiamondsGranted,
        wood: prev.wood + res.tributeWoodGranted,
        grain: prev.grain + res.tributeGrainGranted,
      }));
      confetti({ particleCount: 90, spread: 95 });
      setToastMessage(
        `🌌 ${res.reason} (+${formatBigInt(res.tributeDiamondsGranted)} 💎, +${formatBigInt(res.tributeWoodGranted)} Wood, +${formatBigInt(res.tributeGrainGranted)} Grain)`
      );
      return;
    }

    setToastMessage(`🌌 ${res.reason}`);
  };

  const handleExecuteWhitePageDecree = (decreeType: WhitePageAuthorDecreeType) => {
    const res = executeWhitePageAuthorDecree({
      actorEmail: activeAccountEmail,
      roster: omniverseRoster,
      decreeType,
    });
    if (!res.allowed) {
      setToastMessage(`🔒 ${res.reason}`);
      return;
    }

    setOmniverseRoster(res.updatedRoster);

    const projectedOmniNpcs = res.updatedRoster
      .filter((e) => e.deployedInOverworld)
      .map((e, idx) => projectOmniverseNpcToWorldNPC(e, idx));
    setNpcs((prev) => {
      const coreNpcs = prev.filter((n) => !n.id.startsWith('omni_npc_'));
      return [...coreNpcs, ...projectedOmniNpcs];
    });

    if (res.tributeDiamondsGranted > 0n) {
      setResources((prev) => ({
        ...prev,
        diamond: prev.diamond + res.tributeDiamondsGranted,
        wood: prev.wood + res.tributeWoodGranted,
        grain: prev.grain + res.tributeGrainGranted,
      }));
      confetti({ particleCount: 110, spread: 100 });
      setToastMessage(`📜 ${res.reason} (+${formatBigInt(res.tributeDiamondsGranted)} 💎)`);
      return;
    }

    setToastMessage(`📜 ${res.reason}`);
  };

  // Dynamic Weather System State (Clear, Rain, Snow, Storm)
  const [weather, setWeather] = useState<WeatherType>('clear');
  const [weatherRemainingSec, setWeatherRemainingSec] = useState<number>(60);

  // Touch joystick vector (-1 to 1)
  const [touchVector, setTouchVector] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Evaluate Supreme Creator 12-Domain All-Things Immunity, Sovereign Divine Flight & Sovereign Divine Teleportation (fail-closed for all non-root accounts)
  const godImmunity = evaluateGodCharacterImmunity(activeAccountEmail, godmode);

  // Extracted Daily Login, Daily Missions & VIP Subscription state/persistence/handlers
  const {
    vipState,
    setVipState,
    vipEffectiveDateKey,
    vipEvaluation,
    dailyLoginEvaluation,
    dailyRewardSchedule,
    activeDailyMissionBoard,
    claimableDailyMissionsCount,
    dailyMissionsClaimedCount,
    handleClaimDailyLoginReward,
    handleAdvanceSimulatedDay,
    handleComprehendVeteranScroll,
    recordDailyMissionProgress,
    handleAdvanceDailyMission,
    handleClaimDailyMission,
    handleClaimDailyMissionMilestone,
    handleClaimAllDailyMissions,
    handleRefreshDailyMissionBoard,
    handleNavigateFromDailyMission,
    handleActivateVipTier,
    handleClaimVipStipend,
    handleAdvanceSimulatedVipDay,
    handleToggleVipAutoRenew,
    handleCancelVipSubscription,
  } = useDailySystems({
    initialCultivation: initialGodBundle.cultivation,
    initialVipState: initialGodBundle.vipState,
    castleLevel,
    cultivation,
    resources,
    monsters,
    immuneToAllThings: godImmunity.immuneToAllThings,
    hasServerSession: Boolean(serverSession),
    authorizedFetch,
    setResources,
    setCultivation,
    setSelectedMonster,
    onOpenDestinationModal: (destination) => setActiveModal(destination),
    setToastMessage,
  });

  // Extracted Lore Codex & EULA persistence/handlers
  const {
    eulaState,
    comprehendedEpochIds,
    loreCodexState,
    setLoreCodexState,
    lastCodexEvalPosRef,
    handleComprehendLoreEpoch,
    handleScoutDiscoverCodexEntry,
    handleClaimCodexBounty,
    handleAcceptEula,
    handleRevokeEula,
  } = useLoreAndEula({
    activeAccountEmail,
    monsters,
    setResources,
    setCultivation,
    setToastMessage,
  });

  const {
    isFlying,
    setIsFlying,
    flightAltitude,
    setFlightAltitude,
    teleportCommand,
    godFlightPermission,
    godTeleportPermission,
    handleToggleFlight,
    handleAdjustFlightAltitude,
    handleSetFlightAltitude,
    handleTeleportToWaypoint,
    handleTeleportToCoordinates,
    handleForwardBlink,
    handlePlanetarySurfaceDrop,
  } = useSovereignFlightAndTeleport({
    activeAccountEmail,
    godmode,
    playerWorldPosRef,
    setHudPlayerCoords,
    setToastMessage,
  });

  useSpatialAudioCues({
    monsters,
    resourceNodes,
    getListenerPosition: () => ({
      x: playerWorldPosRef.current.x,
      y: isFlying && godFlightPermission.allowed ? flightAltitude : 0,
      z: playerWorldPosRef.current.z,
    }),
    getListenerYawRad: () => cameraYawRef.current,
    enabled: gameState === 'playing' && !isMuted,
    onCueTriggered: (event) => {
      if (event.kind === 'resource_node_full') {
        setToastMessage(
          `🔔 Nearby ${event.resourceType.toUpperCase()} Node Lv.${event.level} reached full capacity (${Math.round(event.spatial.distance)}m)!`
        );
      }
    },
  });

  // Calculate Trillion-scale Multiplicative Power Rating scaled by Four-Path Cultivation Resonance, Veteran Scroll Mastery & VIP Covenant
  const maxTroopCapacity = calculateCastleTroopCapacity(castleLevel);
  const fourPathSynergy = calculateFourPathSynergy(cultivation.paths);
  const veteranScrollBonuses = calculateVeteranScrollBonuses(
    cultivation.veteranScrollsComprehended ?? 0
  );
  const heritageBonuses = calculateHeritageBonuses(
    cultivation.heritage ??
      createInitialHeritageState(cultivation.selectedRoot, cultivation.rootPurityPct),
    weather
  );
  const craftingBonuses = calculateEquippedCraftingBonuses(cultivation.crafting);
  const deepCombatMultiplier =
    1 +
    (heritageBonuses.combatPowerBonusPct +
      craftingBonuses.combatAttackBonusPct +
      craftingBonuses.combatDefenseBonusPct) /
      100;
  const cultivationMultiplier =
    fourPathSynergy.totalCombinedMultiplier *
    deepCombatMultiplier *
    (1 + veteranScrollBonuses.combatResonanceBonusPct / 100) *
    vipEvaluation.totalEffectiveCombatMultiplier;
  const baseKingdomPower = calculateMultiplicativePowerRating({
    troops,
    castleLevel,
    highestHeroRarityMultiplier: 10,
    researchLevel: clan.techLevel.troopAttack + clan.techLevel.troopDefense,
  });
  const playerPower = BigInt(Math.floor(Number(baseKingdomPower) * cultivationMultiplier));

  // Sync gameState to document.body.dataset.state
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.dataset.state = gameState;
    }
  }, [gameState]);

  // Day & Night Simulation Clock (with Time Freeze from admin_console.cpp & Pause freeze)
  useEffect(() => {
    const timer = setInterval(() => {
      if (isTimeFrozen || gameState === 'paused') return;
      setTimeOfDayHours((prev) => {
        const next = (prev + 0.05 * timeSpeedMultiplier) % 24;
        timeOfDayRef.current = next;
        return next;
      });
    }, 100);
    return () => clearInterval(timer);
  }, [timeSpeedMultiplier, isTimeFrozen, gameState]);

  const activeWorldZone = detectWorldZone(hudPlayerCoords.x, hudPlayerCoords.z);
  const activeDomainSpec = getDomainSpec(actionCombat.domainLevel);

  const emitCombatVfx = useCallback(
    (kind: ActionCombatTrigger, colorHex: number, shakeIntensity: number) => {
      combatVfxSeqRef.current += 1;
      setCombatVfxCommand({
        seq: combatVfxSeqRef.current,
        kind,
        colorHex,
        shakeIntensity,
      });
    },
    []
  );

  // 4Hz Action Combat Timers, Ascendant Domain Pulse & Causality Engine v2 Tick
  useEffect(() => {
    if (gameState !== 'playing') return;
    const tickInterval = window.setInterval(() => {
      const dtSec = 0.25;
      const px = playerWorldPosRef.current.x;
      const pz = playerWorldPosRef.current.z;
      const zone = detectWorldZone(px, pz);
      const prevCombat = actionCombatRef.current;

      let nextCombat = stepStaminaAndTimers(
        prevCombat,
        dtSec,
        isSprintingRef.current && prevCombat.stamina > 1,
        zone.safe
      );

      // Active Ascendant Domain AoE Soul Devour Pulse
      const liveMonsters = monstersRef.current;
      let domainKills = 0;
      if (prevCombat.domainActiveSec > 0 && liveMonsters.length > 0) {
        const spec = getDomainSpec(prevCombat.domainLevel);
        const pulseDmg = BigInt(Math.max(12, Math.round(spec.tickDps * dtSec)));
        let hitAny = false;
        const updatedMonsters: MonsterTarget[] = [];
        for (const m of liveMonsters) {
          const dist = Math.hypot(m.x - px, m.z - pz);
          if (dist <= spec.radiusMeters && m.hp > 0n) {
            hitAny = true;
            const hpRatio = m.maxHp > 0n ? Number(m.hp) / Number(m.maxHp) : 1;
            const executeNow = spec.executesLowHp && !m.isWorldBoss && hpRatio < 0.2;
            const remaining = executeNow ? 0n : m.hp > pulseDmg ? m.hp - pulseDmg : 0n;
            if (remaining <= 0n) {
              domainKills += 1;
            } else {
              updatedMonsters.push({ ...m, hp: remaining });
            }
          } else {
            updatedMonsters.push(m);
          }
        }
        if (hitAny) {
          setMonsters(updatedMonsters);
          nextCombat = {
            ...nextCombat,
            hp: Math.min(nextCombat.maxHp, nextCombat.hp + 6),
          };
        }
      }

      if (domainKills > 0) {
        for (let k = 0; k < domainKills; k++) {
          const res = recordMonsterDefeat(nextCombat, 85, 55);
          nextCombat = res.nextState;
        }
      }

      // Compute nearest boss distance & HP ratio for Causality Engine v2
      let nearestBossDistance = Infinity;
      let nearestBossHpRatio = 1;
      for (const m of monstersRef.current) {
        if (m.tier === 'boss' || m.tier === 'world_titan' || m.isWorldBoss) {
          const d = Math.hypot(m.x - px, m.z - pz);
          if (d < nearestBossDistance) {
            nearestBossDistance = d;
            nearestBossHpRatio = m.maxHp > 0n ? Number(m.hp) / Number(m.maxHp) : 1;
          }
        }
      }

      const hour = timeOfDayRef.current % 24;
      const isNight = hour < 6 || hour >= 18;
      const causalityRes = evaluateCausalityTick({
        state: causalityStateRef.current,
        context: {
          hpRatio: nextCombat.maxHp > 0 ? nextCombat.hp / nextCombat.maxHp : 1,
          playerLevel: nextCombat.playerLevel,
          totalKills: nextCombat.totalKills,
          killStreak: nextCombat.killStreak,
          domainLevel: nextCombat.domainLevel,
          domainCooldownSeconds: nextCombat.domainCooldownSec,
          nearestBossDistance,
          nearestBossHpRatio,
          aliveEnemies: monstersRef.current.filter((m) => m.hp > 0n).length,
          isNight,
          inSafeZone: zone.safe,
        },
        dtSeconds: dtSec,
        nowMs: Date.now(),
      });

      if (causalityRes.triggered.length > 0) {
        let goldBonus = 0;
        let maxHpBonus = 0;
        let shouldTopUpWave = false;
        for (const ev of causalityRes.triggered) {
          goldBonus += ev.rewardGold;
          maxHpBonus += ev.rewardMaxHpBonus;
          if (ev.actionType === 'wave_clear_bounty' || ev.actionType === 'boss_reinforcements') {
            shouldTopUpWave = true;
          }
        }
        if (goldBonus > 0 || maxHpBonus > 0) {
          nextCombat = {
            ...nextCombat,
            gold: nextCombat.gold + goldBonus,
            bonusMaxHp: nextCombat.bonusMaxHp + maxHpBonus,
            maxHp: nextCombat.maxHp + maxHpBonus,
            hp: nextCombat.hp + maxHpBonus,
          };
        }
        if (shouldTopUpWave) {
          waveSeedRef.current += 1;
          setMonsters((curr) =>
            computeNonDestructiveWaveTopUp({
              existingMonsters: curr,
              minWaveCount: Math.max(4, curr.length + 2),
              playerX: px,
              playerZ: pz,
              playerLevel: nextCombat.playerLevel,
              waveSeed: waveSeedRef.current,
            })
          );
        }
        setToastMessage(`⚡ ${causalityRes.triggered[0].message}`);
      }

      setCausalityState(causalityRes.nextState);
      setActionCombat(nextCombat);
    }, 250);

    return () => window.clearInterval(tickInterval);
  }, [gameState]);

  const handleActionCombatTrigger = useCallback(
    (action: ActionCombatTrigger) => {
      if (gameState !== 'playing') return;
      const curr = actionCombatRef.current;
      const cls = ACTION_CLASSES[curr.classId];
      const px = playerWorldPosRef.current.x;
      const pz = playerWorldPosRef.current.z;

      if (action === 'dash') {
        const dashRes = triggerDash(curr);
        if (!dashRes.triggered) {
          setToastMessage(`💨 ${dashRes.reason ?? 'Dash unavailable'}`);
          return;
        }
        sound.playSwing();
        emitCombatVfx('dash', 0x38bdf8, 0.22);
        setActionCombat(dashRes.nextState);
        setToastMessage('💨 Phantom Dash! (0.45s i-frames · -20 Stamina)');
        return;
      }

      if (action === 'heal') {
        if (curr.healCooldownSec > 0) return;
        const usePotion = curr.potions > 0;
        const healAmount = Math.round(curr.maxHp * (usePotion ? 0.5 : 0.35));
        sound.playUpgradeFanfare();
        emitCombatVfx('heal', 0x34d399, 0.12);
        setActionCombat({
          ...curr,
          hp: Math.min(curr.maxHp, curr.hp + healAmount),
          potions: usePotion ? curr.potions - 1 : curr.potions,
          healCooldownSec: 8.0,
        });
        setToastMessage(
          usePotion
            ? `💚 Crimson Elixir restored +${healAmount} HP (${curr.potions - 1} left)`
            : `💚 Vitality Heal restored +${healAmount} HP!`
        );
        return;
      }

      if (action === 'domain') {
        if (curr.domainCooldownSec > 0) return;
        const spec = getDomainSpec(curr.domainLevel);
        sound.playUpgradeFanfare();
        emitCombatVfx('domain', 0xa855f7, 0.85);
        setActionCombat({
          ...curr,
          domainActiveSec: spec.durationSeconds,
          domainCooldownSec: spec.cooldownSeconds,
        });
        setToastMessage(
          `🌌 Ascendant Domain Lv.${spec.level} UNLEASHED! (${spec.radiusMeters}m · ${spec.tickDps} DPS)`
        );
        return;
      }

      // Strike [Z] or Class Power [X]
      if (action === 'strike' && curr.strikeCooldownSec > 0) return;
      if (action === 'power' && curr.powerCooldownSec > 0) return;

      const isPower = action === 'power';
      const range = isPower ? cls.powerSkillRadius + 6 : 16;
      const skillMult = isPower ? cls.powerSkillMultiplier : 1.0;
      const hitRes = computeCombatHit(curr, skillMult, Math.random());
      let updatedCombat: ActionCombatState = {
        ...hitRes.nextState,
        strikeCooldownSec: isPower ? curr.strikeCooldownSec : 0.45,
        powerCooldownSec: isPower ? cls.powerSkillCooldownSec : curr.powerCooldownSec,
      };

      const vfxHex = isPower ? parseInt(cls.accentHex.replace('#', ''), 16) : 0xfbbf24;
      sound.playSwing();
      emitCombatVfx(action, vfxHex, isPower ? 0.55 : hitRes.isCrit ? 0.42 : 0.2);

      const dmgBig = BigInt(hitRes.damage);
      let hitsLanded = 0;
      let defeatedNames: string[] = [];
      const nextMonsters: MonsterTarget[] = [];

      for (const m of monstersRef.current) {
        const dist = Math.hypot(m.x - px, m.z - pz);
        const canHit = dist <= range && m.hp > 0n && (isPower || hitsLanded === 0);
        if (canHit) {
          hitsLanded += 1;
          const rem = m.hp > dmgBig ? m.hp - dmgBig : 0n;
          if (rem <= 0n) {
            defeatedNames.push(m.name);
            const defeatRes = recordMonsterDefeat(
              updatedCombat,
              m.tier === 'boss' || m.tier === 'world_titan' ? 350 : 95,
              m.tier === 'boss' || m.tier === 'world_titan' ? 240 : 70
            );
            updatedCombat = defeatRes.nextState;
          } else {
            nextMonsters.push({ ...m, hp: rem });
          }
        } else {
          nextMonsters.push(m);
        }
      }

      if (hitsLanded > 0) {
        setMonsters(nextMonsters);
      }
      setActionCombat(updatedCombat);

      if (defeatedNames.length > 0) {
        const streakSuffix = updatedCombat.lastStreakCallout
          ? ` · ${updatedCombat.lastStreakCallout}`
          : '';
        setToastMessage(
          `⚔️ Defeated ${defeatedNames[0]}${defeatedNames.length > 1 ? ` +${defeatedNames.length - 1}` : ''}! (${updatedCombat.comboCount}x Combo${streakSuffix})`
        );
      } else if (hitsLanded > 0) {
        setToastMessage(
          `${isPower ? `${cls.icon} ${cls.powerSkillName}` : '⚔️ Strike'} landed for ${hitRes.damage}${hitRes.isCrit ? ' CRIT (4x)!' : ''} (${updatedCombat.comboCount}x Combo)`
        );
      } else {
        setToastMessage(
          isPower
            ? `${cls.icon} ${cls.powerSkillName} unleashed! (${cls.powerSkillRadius}m AoE)`
            : `⚔️ ${cls.name} Slash (${updatedCombat.comboCount}x Combo)`
        );
      }
    },
    [emitCombatVfx, gameState]
  );

  const handleTogglePause = useCallback(() => {
    if (gameState === 'title') return;
    if (activeModal !== 'none') {
      setActiveModal('none');
      return;
    }
    setGameState((prev) => (prev === 'paused' ? 'playing' : 'paused'));
  }, [activeModal, gameState]);

  const handleSwitchActionClass = useCallback((nextClassId: ActionClassId) => {
    setActionCombat((prev) => switchActionClass(prev, nextClassId));
    const spec = ACTION_CLASSES[nextClassId];
    setToastMessage(`${spec.icon} Class switched to ${spec.name} (${spec.powerSkillName})!`);
  }, []);

  const handlePurchaseFieldProvision = useCallback((itemId: FieldProvisionId) => {
    const res = purchaseFieldProvision(actionCombatRef.current, itemId);
    setActionCombat(res.nextState);
    setToastMessage(res.ok ? `🎒 ${res.message}` : `⚠️ ${res.message}`);
  }, []);

  // Dynamic Weather Periodic Cycle (Periodically shifts environment state and status effects)
  useEffect(() => {
    const weatherTimer = setInterval(() => {
      if (isTimeFrozen) return;
      setWeatherRemainingSec((prev) => {
        if (prev <= 1) {
          setWeather((curr) => {
            const next = getNextWeather(curr);
            const conf = WEATHER_CONFIGS[next];
            if (next === 'storm') {
              sound.playThunder();
            } else {
              sound.playWeatherChange();
            }
            setToastMessage(
              `${conf.icon} Atmosphere Shift: ${conf.name}! ${conf.combatFlavorText}`
            );
            return next;
          });
          return 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(weatherTimer);
  }, [isTimeFrozen]);

  // Ambient Four-Path Cultivation Loop (Qi, Body, Soul, Mind — Weather Resonance, Mind Speed, Equipped Manuals & VIP Bonus)
  const vipCultivationBonusPct = vipEvaluation.tierConfig.perks.cultivationSpeedBonusPct;
  const vipGatherBonusPct = vipEvaluation.tierConfig.perks.gatherSpeedBonusPct;

  useEffect(() => {
    const qiInterval = setInterval(() => {
      const clanBuffActive = clan.activeBuffs.length > 0;
      setCultivation((prev) => {
        const mindRealm = prev.paths.mind.realmIndex;
        const mindLayer = prev.paths.mind.layer;
        const manualSummary = calculateEquippedManualsSummary(
          prev.equippedManuals,
          prev.ownedManuals
        );
        const scrollBonuses = calculateVeteranScrollBonuses(prev.veteranScrollsComprehended ?? 0);
        const loopHeritageBonuses = calculateHeritageBonuses(
          prev.heritage ?? createInitialHeritageState(prev.selectedRoot, prev.rootPurityPct),
          weather
        );
        const loopMeridianBonuses = calculateMeridianBonuses(prev.meridians);
        const loopCraftingBonuses = calculateEquippedCraftingBonuses(prev.crafting);
        const loopSectBonuses = calculateSectAndBondBonuses(sectStateRef.current);
        const totalExtraBoost =
          scrollBonuses.passiveSpeedBonusPct +
          vipCultivationBonusPct +
          loopMeridianBonuses.totalQiRateBonusPct +
          loopCraftingBonuses.qiRateBonusPct +
          loopSectBonuses.totalQiBonusPct;
        const highestRealm = Math.max(
          ...CULTIVATION_PATH_LIST.map((p) => prev.paths[p]?.realmIndex ?? 0)
        );
        const lifespanEval = evaluateLifespanStatus(
          highestRealm,
          prev.lifespan,
          prev.specialtyPaths?.alchemy?.realmIndex ?? 0
        );
        const activeZone = getEcologicalZoneById(prev.activeEcologicalZoneId);
        const zonePressure = evaluateZonePressure(
          highestRealm,
          activeZone,
          prev.specialtyPaths?.law?.realmIndex ?? 0
        );
        const worldRateMultScaled = BigInt(
          Math.max(
            10,
            Math.round(
              lifespanEval.passiveRateMultiplier *
                zonePressure.effectiveEnergyMult *
                loopHeritageBonuses.qiAbsorptionMult *
                100
            )
          )
        );
        const nextPaths = { ...prev.paths };
        for (const path of CULTIVATION_PATH_LIST) {
          const prog = prev.paths[path] ?? {
            realmIndex: 0,
            layer: 1,
            currentEnergy: 0n,
            daoFoundationMult: 1,
            extremeLayersCleared: 0,
          };
          const catchUp = calculateCatchUpAuraMultiplier(prog.realmIndex, highestRealm);
          const baseRate = calculatePassiveQiRate(
            prog.realmIndex,
            weather,
            clanBuffActive,
            path,
            mindRealm,
            mindLayer,
            (manualSummary.byPath[path]?.passiveRateBoostPct ?? 0) + totalExtraBoost,
            catchUp
          );
          const rate = (baseRate * worldRateMultScaled) / 100n || 1n;
          nextPaths[path] = {
            ...prog,
            currentEnergy: prog.currentEnergy + rate,
          };
        }

        let nextSpecialtyPaths = prev.specialtyPaths;
        if (prev.specialtyPaths && Object.keys(prev.specialtyPaths).length > 0) {
          const updatedSpec: Partial<
            Record<SpecialtyCultivationPath, PlayerCultivationState['paths']['qi']>
          > = { ...prev.specialtyPaths };
          for (const sp of SPECIALTY_PATH_LIST) {
            const prog = prev.specialtyPaths[sp];
            if (!prog) continue;
            const catchUp = calculateCatchUpAuraMultiplier(prog.realmIndex, highestRealm);
            const baseRate = calculatePassiveQiRate(
              prog.realmIndex,
              weather,
              clanBuffActive,
              sp,
              mindRealm,
              mindLayer,
              totalExtraBoost,
              catchUp
            );
            const rate = (baseRate * worldRateMultScaled) / 100n || 1n;
            updatedSpec[sp] = {
              ...prog,
              currentEnergy: prog.currentEnergy + rate,
            };
          }
          nextSpecialtyPaths = updatedSpec;
        }

        return {
          ...prev,
          currentQi: nextPaths.qi.currentEnergy,
          paths: nextPaths,
          specialtyPaths: nextSpecialtyPaths,
        };
      });
    }, 1000);
    return () => clearInterval(qiInterval);
  }, [weather, clan.activeBuffs, vipCultivationBonusPct]);

  // Continuous Gathering & Idle Replenishment Loop with Weather & VIP Multiplier
  useEffect(() => {
    const gatherInterval = setInterval(() => {
      setResourceNodes((prev) => {
        let hasUpdated = false;
        const updated = prev.map((node) => {
          if (node.assignedTroops > 0n && node.remainingCapacity > 0n) {
            hasUpdated = true;
            const weatherRate = calculateWeatherGatherRate(
              node.gatherRatePerSec,
              node.type,
              weather
            );
            const effectiveRate = (weatherRate * BigInt(100 + vipGatherBonusPct)) / 100n;
            const mined = effectiveRate * 2n;
            const actualMined = mined > node.remainingCapacity ? node.remainingCapacity : mined;
            setResources((res) => ({
              ...res,
              [node.type]: res[node.type] + actualMined,
            }));
            return {
              ...node,
              remainingCapacity: node.remainingCapacity - actualMined,
            };
          }
          if (node.assignedTroops === 0n && node.remainingCapacity < node.totalCapacity) {
            hasUpdated = true;
            const regenStep = node.gatherRatePerSec > 0n ? node.gatherRatePerSec : 1n;
            const nextRemaining = node.remainingCapacity + regenStep;
            return {
              ...node,
              remainingCapacity:
                nextRemaining > node.totalCapacity ? node.totalCapacity : nextRemaining,
            };
          }
          return node;
        });
        return hasUpdated ? updated : prev;
      });
    }, 2000);
    return () => clearInterval(gatherInterval);
  }, [weather, vipGatherBonusPct]);

  // Backtick (~) hotkey to open GM Console as in admin_console.cpp
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === '`' || e.key === '~') {
        setActiveModal((prev) => (prev === 'admin_console' ? 'none' : 'admin_console'));
        sound.playSwing();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  // Toast auto-clear
  useEffect(() => {
    if (toastMessage) {
      const t = setTimeout(() => setToastMessage(null), 4000);
      return () => clearTimeout(t);
    }
  }, [toastMessage]);

  const handleActivateMaxGodCharacter = () => {
    const bundle = buildMaxedGodCharacterBundle({
      baseAppearance: { species: playerAppearance.species },
      baseHeroes: INITIAL_HEROES,
    });
    setActiveAccountEmail(PRIMARY_ADMIN_EMAIL);
    setGodmode(true);
    setIsFlying(true);
    setFlightAltitude(GOD_FLIGHT_SPEC.defaultCruiseAltitude);
    setCastleLevel(bundle.castleLevel);
    setPlayerAppearance(bundle.appearance);
    setResources(bundle.resources);
    setTroops(bundle.troops);
    setHeroes(bundle.heroes);
    setPlayerExp(bundle.playerExp);
    setClanCoins(bundle.clanCoins);
    setCultivation(bundle.cultivation);
    setVipState(bundle.vipState);
    confetti({ particleCount: 120, spread: 100, origin: { y: 0.6 } });
    setToastMessage(
      '👑 Maxed-Out Creator God Character, 12-Domain Immunity & Sovereign Divine Flight Activated for creatergame31@gmail.com!'
    );
  };

  // Castle Upgrade (with batch +1/+5/+10 support, VIP Castle Upgrade Discount or Creator God Immunity + server-authoritative RPC sync)
  const handleUpgradeCastle = (requestedLevels = 1) => {
    if (castleLevel >= MAX_CASTLE_LEVEL) return;
    const safeLevels = Math.max(
      1,
      Math.min(10, Math.floor(requestedLevels), MAX_CASTLE_LEVEL - castleLevel)
    );
    const targetLevel = castleLevel + safeLevels;

    if (!godImmunity.immuneToAllThings) {
      const summedBaseCost: GameResources = {
        wood: 0n,
        steel: 0n,
        copper: 0n,
        grain: 0n,
        oil: 0n,
        diamond: 0n,
      };
      for (let step = 0; step < safeLevels; step += 1) {
        const stepCost = getCastleUpgradeCost(castleLevel + step);
        summedBaseCost.wood += stepCost.wood;
        summedBaseCost.steel += stepCost.steel;
        summedBaseCost.copper += stepCost.copper;
        summedBaseCost.grain += stepCost.grain;
        summedBaseCost.oil += stepCost.oil;
        summedBaseCost.diamond += stepCost.diamond;
      }

      const cost = applyVipDiscountToCosts(
        summedBaseCost,
        vipEvaluation.tierConfig.perks.castleUpgradeDiscountPct
      );

      if (
        resources.wood < cost.wood ||
        resources.steel < cost.steel ||
        resources.copper < cost.copper ||
        resources.grain < cost.grain ||
        resources.oil < cost.oil ||
        resources.diamond < cost.diamond
      ) {
        setToastMessage(`⚠️ Insufficient resources for Castle Lv.${targetLevel}.`);
        return;
      }

      setResources((prev) => ({
        wood: prev.wood - cost.wood,
        steel: prev.steel - cost.steel,
        copper: prev.copper - cost.copper,
        grain: prev.grain - cost.grain,
        oil: prev.oil - cost.oil,
        diamond: prev.diamond - cost.diamond,
      }));

      if (serverSession) {
        const idempotencyKey = createDeterministicEventId(`castle-lvl${targetLevel}`);
        void authoritativeEconomyClient
          .upgradeCastle({ idempotencyKey, levels: safeLevels })
          .then((res) => {
            if (!res.ok && res.status === 403) {
              setToastMessage(`🛡️ Server Economy Guard: ${res.error}`);
            }
          });
      }
    }

    setCastleLevel((prev) => {
      const next = Math.min(MAX_CASTLE_LEVEL, prev + safeLevels);
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
      setToastMessage(
        safeLevels > 1
          ? `🏰 Imperial Citadel batch-fortified (+${safeLevels}) to Level ${next}!`
          : `🏰 Imperial Citadel upgraded to Level ${next}! Troop capacity expanded!`
      );
      return next;
    });
    recordDailyMissionProgress('citadel_expansion', safeLevels);
  };

  // Troop Training (with server-authoritative RPC sync when authenticated)
  const handleTrainTroops = (
    type: TroopType,
    tier: number,
    amount: bigint,
    cost: Partial<GameResources>
  ) => {
    if (!godImmunity.immuneToAllThings) {
      setResources((prev) => ({
        wood: prev.wood - (cost.wood || 0n),
        steel: prev.steel - (cost.steel || 0n),
        copper: prev.copper - (cost.copper || 0n),
        grain: prev.grain - (cost.grain || 0n),
        oil: prev.oil - (cost.oil || 0n),
        diamond: prev.diamond - (cost.diamond || 0n),
      }));

      if (serverSession) {
        const branchMap: Record<TroopType, 'shieldbearers' | 'shooters' | 'bombers'> = {
          shieldbearer: 'shieldbearers',
          shooter: 'shooters',
          bomber: 'bombers',
        };
        const safeQty = Number(amount > 10_000n ? 10_000n : amount);
        if (safeQty > 0) {
          const idempotencyKey = createDeterministicEventId(`troops-${type}-t${tier}`);
          void authoritativeEconomyClient
            .purchaseTroops({
              idempotencyKey,
              branch: branchMap[type],
              tier,
              quantity: safeQty,
            })
            .then((res) => {
              if (!res.ok && res.status === 403) {
                setToastMessage(`🛡️ Server Economy Guard: ${res.error}`);
              }
            });
        }
      }
    }

    const key = `${type}_t${tier}`;
    setTroops((prev) => ({
      ...prev,
      [key]: (prev[key] || 0n) + amount,
    }));

    const info = getTroopTierInfo(type, tier);
    setToastMessage(`⚔️ Enlisted +${formatBigInt(amount)} ${info.name} into your grand army!`);
    recordDailyMissionProgress('troop_muster', 1);
  };

  // Troop Tier Promotion (Low-Tier -> Higher Unlocked Tier)
  const handlePromoteTroops = (
    type: TroopType,
    sourceTier: number,
    targetTier: number,
    amount: bigint
  ): { ok: boolean; error?: string; powerGained?: bigint } => {
    const result = applyTroopPromotion({
      troops,
      resources,
      type,
      sourceTier,
      targetTier,
      amount,
      castleLevel,
      zeroResourceCost: godImmunity.immuneToAllThings,
    });

    if (!result.ok) {
      if (result.error) {
        setToastMessage(`⚠️ ${result.error}`);
      }
      return { ok: false, error: result.error };
    }

    setTroops(result.nextTroops);
    if (!godImmunity.immuneToAllThings) {
      setResources(result.nextResources);
    }

    confetti({ particleCount: 36, spread: 52, origin: { y: 0.65 } });
    return { ok: true, powerGained: result.quote.statDeltas.totalPowerGain };
  };

  // Clan Chat System
  const handleSendClanChat = (message: string, isSystem: boolean = false, tag?: string) => {
    const newMsg: ClanChatMessage = {
      id: `chat_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      senderId: isSystem ? 'sys' : 'cm_player',
      senderName: isSystem ? 'Clan Overseer' : 'Aiden Skyrender',
      senderRole: isSystem
        ? 'Elder'
        : clanMembers.find((m) => m.id === 'cm_player')?.role || 'Leader',
      senderAvatar: isSystem ? '🏛️' : '👑',
      message,
      timestamp: Date.now(),
      isSystemNotice: isSystem,
      tag,
    };
    setClanChat((prev) => [newMsg, ...prev]);
  };

  // Clan Donation & Vault Supply
  const handleClanDonate = (type: ResourceType, amount: bigint, coins: bigint) => {
    if (!godImmunity.immuneToAllThings) {
      setResources((prev) => ({
        ...prev,
        [type]: prev[type] - amount,
      }));
    }
    setClanCoins((prev) => prev + coins);
    setClan((prev) => {
      const updatedVault = {
        ...prev.vault,
        [type]: (prev.vault[type] || 0n) + amount,
        clanHonor: prev.vault.clanHonor + coins,
      };
      return {
        ...prev,
        donationsToday: prev.donationsToday + amount,
        vault: updatedVault,
        totalPower: prev.totalPower + coins * 100n,
      };
    });
    recordDailyMissionProgress('citadel_expansion', 1);
    handleSendClanChat(
      `Leader Aiden Skyrender contributed ${formatBigInt(amount)} ${type} to the Alliance Vault!`,
      true,
      'VAULT DEPOSIT'
    );
    setToastMessage(
      `🎁 Donated supplies to Alliance Vault! Received +${formatBigInt(coins)} Honor.`
    );
  };

  // Clan Store Purchase
  const handleBuyClanStore = (_itemId: string, cost: bigint) => {
    if (!godImmunity.immuneToAllThings) {
      setClanCoins((prev) => prev - cost);
    }
    setToastMessage(`🛒 Purchased item from Clan Store! Applied immediately.`);
  };

  // Activate Territory War Buff
  const handleActivateClanBuff = (buff: ClanBuff) => {
    setClan((prev) => {
      if (prev.vault.clanHonor < buff.costHonor) return prev;
      const activated: ClanBuff = {
        ...buff,
        activeUntil: Date.now() + buff.durationSeconds * 1000,
      };
      return {
        ...prev,
        vault: {
          ...prev.vault,
          clanHonor: prev.vault.clanHonor - buff.costHonor,
        },
        activeBuffs: [...prev.activeBuffs.filter((b) => b.id !== buff.id), activated],
      };
    });
    handleSendClanChat(
      `Territory War Blessing [${buff.name}] invoked across the realm! (${buff.desc})`,
      true,
      'WAR BLESSING'
    );
    setToastMessage(`✨ Activated Territory Blessing: ${buff.name}!`);
  };

  // Assault War Outpost
  const handleAssaultOutpost = (outpostId: string) => {
    if (!clan.activeWar) return;
    const outpost = clan.activeWar.outposts.find((o) => o.id === outpostId);
    if (!outpost) return;

    const result = calculateOutpostAssault(playerPower, outpost.defenseRating);
    const updatedOutposts = clan.activeWar.outposts.map((o) => {
      if (o.id === outpostId) {
        return {
          ...o,
          controlledBy: 'player_clan' as const,
          garrisonTroops: o.garrisonTroops + 50_000n,
        };
      }
      return o;
    });

    setClan((prev) => {
      if (!prev.activeWar) return prev;
      return {
        ...prev,
        activeWar: {
          ...prev.activeWar,
          playerClanScore: prev.activeWar.playerClanScore + result.pointsEarned,
          outposts: updatedOutposts,
        },
      };
    });

    handleSendClanChat(
      `⚔️ Outpost [${outpost.name}] secured by Leader Aiden Skyrender (+${result.pointsEarned} War Points)!`,
      true,
      'OUTPOST ASSAULT'
    );
    setToastMessage(`⚔️ Captured ${outpost.name}! Gained +${result.pointsEarned} War Points!`);
  };

  // Co-op Boss Strike
  const handleAttackCoopBoss = (damage: bigint) => {
    setClan((prev) => {
      const currentBoss = prev.coopBoss;
      const newHp = currentBoss.hp > damage ? currentBoss.hp - damage : 0n;
      const contributions = currentBoss.totalClanContributions.map((c) => {
        if (c.memberName === 'Aiden Skyrender') {
          return { ...c, damage: c.damage + damage };
        }
        return c;
      });

      return {
        ...prev,
        coopBoss: {
          ...currentBoss,
          hp: newHp,
          totalClanContributions: contributions,
        },
      };
    });
    setToastMessage(`🐉 Dealt ${formatBigInt(damage)} damage to the Void Leviathan!`);
    recordDailyMissionProgress('boss_skirmish', 1);
  };

  // Claim Co-op Boss Milestone Chest
  const handleClaimCoopChest = (milestonePct: number, diamonds: bigint, honor: bigint) => {
    setResources((prev) => ({ ...prev, diamond: prev.diamond + diamonds }));
    setClanCoins((prev) => prev + honor);
    setClan((prev) => ({
      ...prev,
      coopBoss: {
        ...prev.coopBoss,
        rewardChests: prev.coopBoss.rewardChests.map((chest) =>
          chest.milestonePct === milestonePct ? { ...chest, claimed: true } : chest
        ),
      },
    }));
    confetti({ particleCount: 50, spread: 60 });
    setToastMessage(
      `🎁 Claimed ${milestonePct}% milestone chest: +${formatBigInt(diamonds)} 💎 and +${formatBigInt(honor)} Honor!`
    );
  };

  // Update Clan Emblem
  const handleUpdateClanEmblem = (newEmblem: ClanEmblem) => {
    setClan((prev) => ({ ...prev, emblem: newEmblem }));
    setClanLeaderboard((prev) =>
      prev.map((c) => (c.tag === clan.tag || c.id === clan.id ? { ...c, emblem: newEmblem } : c))
    );
    handleSendClanChat(
      `Leader Aiden Skyrender updated the Clan Heraldic Banner!`,
      true,
      'BANNER RITUAL'
    );
    setToastMessage('🛡️ Clan Heraldic Emblem updated successfully!');
  };

  // Found / Create New Clan
  const handleCreateNewClan = (newClanData: {
    name: string;
    tag: string;
    motto: string;
    emblem: ClanEmblem;
    minCastleLevel: number;
  }) => {
    if (!godImmunity.immuneToAllThings) {
      if (resources.diamond < 500n) {
        setToastMessage('💎 Need at least 500 Diamonds to found a new Clan.');
        return;
      }
      setResources((prev) => ({ ...prev, diamond: prev.diamond - 500n }));
    }

    const createdClan: Clan = {
      ...clan,
      id: `clan_${Date.now()}`,
      name: newClanData.name,
      tag: newClanData.tag,
      motto: newClanData.motto,
      emblem: newClanData.emblem,
      minCastleLevel: newClanData.minCastleLevel,
      leader: 'Aiden Skyrender',
      level: 1,
      memberCount: 1,
      maxMembers: 50,
      totalPower: playerPower,
      donationsToday: 0n,
      warsWon: 0,
    };

    setClan(createdClan);
    setClanLeaderboard((prev) => [
      {
        rank: 1,
        id: createdClan.id,
        name: createdClan.name,
        tag: createdClan.tag,
        level: 1,
        emblem: createdClan.emblem,
        leader: 'Aiden Skyrender',
        memberCount: 1,
        maxMembers: 50,
        totalPower: playerPower,
        territoryOutposts: 1,
        warsWon: 0,
        isPlayerClan: true,
      },
      ...prev.map((c, i) => ({ ...c, rank: i + 2, isPlayerClan: false })),
    ]);

    confetti({ particleCount: 100, spread: 100 });
    setToastMessage(`👑 Founded new Clan [${createdClan.tag}] ${createdClan.name}!`);
  };

  // Roster Management Handlers
  const handlePromoteMember = (memberId: string) => {
    setClanMembers((prev) =>
      prev.map((m) => {
        if (m.id !== memberId) return m;
        let nextRole: ClanRole = m.role;
        if (m.role === 'Recruit') nextRole = 'Member';
        else if (m.role === 'Member') nextRole = 'Elite';
        else if (m.role === 'Elite') nextRole = 'Elder';
        handleSendClanChat(`${m.name} was promoted to ${nextRole}!`, true, 'PROMOTION');
        return { ...m, role: nextRole };
      })
    );
    setToastMessage('🎖️ Member promoted to higher rank!');
  };

  const handleDemoteMember = (memberId: string) => {
    setClanMembers((prev) =>
      prev.map((m) => {
        if (m.id !== memberId) return m;
        let nextRole: ClanRole = m.role;
        if (m.role === 'Elder') nextRole = 'Elite';
        else if (m.role === 'Elite') nextRole = 'Member';
        else if (m.role === 'Member') nextRole = 'Recruit';
        handleSendClanChat(`${m.name} was demoted to ${nextRole}.`, true, 'DEMOTION');
        return { ...m, role: nextRole };
      })
    );
    setToastMessage('Member demoted.');
  };

  const handleKickMember = (memberId: string) => {
    const member = clanMembers.find((m) => m.id === memberId);
    if (!member) return;
    setClanMembers((prev) => prev.filter((m) => m.id !== memberId));
    setClan((prev) => ({ ...prev, memberCount: Math.max(1, prev.memberCount - 1) }));
    handleSendClanChat(`${member.name} was discharged from the clan roster.`, true, 'DISCHARGE');
    setToastMessage(`Discharged ${member.name} from the clan.`);
  };

  // Withdraw Daily Vault Rations
  const handleWithdrawVaultRations = () => {
    const rationWood = 100_000n;
    const rationSteel = 80_000n;
    const rationGrain = 120_000n;
    const rationDiamonds = 200n;

    setResources((prev) => ({
      ...prev,
      wood: prev.wood + rationWood,
      steel: prev.steel + rationSteel,
      grain: prev.grain + rationGrain,
      diamond: prev.diamond + rationDiamonds,
    }));
    setToastMessage('🎁 Claimed Lord Daily Rations: +100K Wood, +80K Steel, +120K Grain, +200 💎!');
  };

  // Clan Diplomacy Handlers (Alliances, NAPs, War Declarations & Peace Treaties)
  const getCurrentClanActor = () => {
    const member = clanMembers.find((m) => m.id === 'cm_player') || clanMembers[0];
    return {
      actorName: member ? member.name : clan.leader,
      actorRole: (member ? member.role : 'Leader') as ClanRole,
    };
  };

  const handleSendDiplomaticProposal = (params: {
    targetClanId: string;
    targetClanName: string;
    targetClanTag: string;
    proposalType: ClanTreatyProposalType;
    message?: string;
    durationDays?: number;
  }) => {
    const { actorName, actorRole } = getCurrentClanActor();
    const res = sendDiplomaticProposal(clanDiplomacy, {
      ...params,
      actorName,
      actorRole,
    });
    if (res.ok) {
      setClanDiplomacy(res.nextState);
      if (res.systemNotice) {
        handleSendClanChat(res.systemNotice, true, res.chatTag || 'DIPLOMACY');
        setToastMessage(`📜 ${res.systemNotice}`);
      }
    } else if (res.error) {
      setToastMessage(`⚠️ ${res.error}`);
    }
    return res;
  };

  const handleRespondDiplomaticProposal = (params: {
    proposalId: string;
    decision: 'accept' | 'decline' | 'cancel';
  }) => {
    const { actorName, actorRole } = getCurrentClanActor();
    const res = respondToDiplomaticProposal(clanDiplomacy, {
      ...params,
      actorName,
      actorRole,
    });
    if (res.ok) {
      setClanDiplomacy(res.nextState);
      if (res.systemNotice) {
        handleSendClanChat(res.systemNotice, true, res.chatTag || 'DIPLOMACY');
        setToastMessage(`🤝 ${res.systemNotice}`);
      }
    } else if (res.error) {
      setToastMessage(`⚠️ ${res.error}`);
    }
    return res;
  };

  const handleDeclareClanWar = (params: {
    targetClanId: string;
    targetClanName: string;
    targetClanTag: string;
    reason?: string;
  }) => {
    const { actorName, actorRole } = getCurrentClanActor();
    const res = declareClanWar(clanDiplomacy, {
      ...params,
      actorName,
      actorRole,
    });
    if (res.ok) {
      setClanDiplomacy(res.nextState);
      if (res.systemNotice) {
        handleSendClanChat(res.systemNotice, true, res.chatTag || 'WAR DECLARED');
        setToastMessage(res.systemNotice);
      }
    } else if (res.error) {
      setToastMessage(`⚠️ ${res.error}`);
    }
    return res;
  };

  const handleDissolveDiplomaticPact = (params: {
    targetClanId: string;
    targetClanName: string;
    targetClanTag: string;
  }) => {
    const { actorName, actorRole } = getCurrentClanActor();
    const res = dissolveDiplomaticPact(clanDiplomacy, {
      ...params,
      actorName,
      actorRole,
    });
    if (res.ok) {
      setClanDiplomacy(res.nextState);
      if (res.systemNotice) {
        handleSendClanChat(res.systemNotice, true, res.chatTag || 'DIPLOMACY');
        setToastMessage(`📜 ${res.systemNotice}`);
      }
    } else if (res.error) {
      setToastMessage(`⚠️ ${res.error}`);
    }
    return res;
  };

  const isCoreCultivationPath = (p: AnyCultivationPath): p is CultivationPath =>
    CULTIVATION_PATH_LIST.includes(p as CultivationPath);

  // Multi-Path Cultivation System Actions (5 Core + 7 Specialty & Craft/Law Paths)
  const handleMeditateQi = (path: AnyCultivationPath, burst: bigint) => {
    const meta = ALL_PATHS_META[path];
    setCultivation((prev) => {
      const highestRealm = Math.max(
        ...CULTIVATION_PATH_LIST.map((p) => prev.paths[p]?.realmIndex ?? 0)
      );
      const activeZone = getEcologicalZoneById(prev.activeEcologicalZoneId);
      const zonePressure = evaluateZonePressure(
        highestRealm,
        activeZone,
        prev.specialtyPaths?.law?.realmIndex ?? 0
      );
      const lifespanEval = evaluateLifespanStatus(
        highestRealm,
        prev.lifespan,
        prev.specialtyPaths?.alchemy?.realmIndex ?? 0
      );
      const medHeritageBonuses = calculateHeritageBonuses(
        prev.heritage ?? createInitialHeritageState(prev.selectedRoot, prev.rootPurityPct),
        weather
      );
      const medMeridianBonuses = calculateMeridianBonuses(prev.meridians);
      const medCraftingBonuses = calculateEquippedCraftingBonuses(prev.crafting);
      const medSectBonuses = calculateSectAndBondBonuses(sectStateRef.current);
      const extraAdditivePct =
        medMeridianBonuses.totalQiRateBonusPct +
        medCraftingBonuses.qiRateBonusPct +
        medSectBonuses.totalQiBonusPct;
      const multScaled = BigInt(
        Math.max(
          25,
          Math.round(
            zonePressure.effectiveEnergyMult *
              lifespanEval.passiveRateMultiplier *
              medHeritageBonuses.qiAbsorptionMult *
              (1 + extraAdditivePct / 100) *
              100
          )
        )
      );
      const scaledBurst = (burst * multScaled) / 100n || 1n;
      const nextLifespan = advanceLifespanByYears(prev.lifespan, highestRealm, 1);

      if (isCoreCultivationPath(path)) {
        const updatedEnergy = prev.paths[path].currentEnergy + scaledBurst;
        return {
          ...prev,
          currentQi: path === 'qi' ? updatedEnergy : prev.currentQi,
          secludedYears: prev.secludedYears + 1,
          lifespan: nextLifespan,
          paths: {
            ...prev.paths,
            [path]: {
              ...prev.paths[path],
              currentEnergy: updatedEnergy,
            },
          },
        };
      }
      const existingSpec = prev.specialtyPaths?.[path] ?? {
        realmIndex: 0,
        layer: 1,
        currentEnergy: 0n,
        daoFoundationMult: 1,
        extremeLayersCleared: 0,
      };
      return {
        ...prev,
        secludedYears: prev.secludedYears + 1,
        lifespan: nextLifespan,
        specialtyPaths: {
          ...(prev.specialtyPaths ?? {}),
          [path]: {
            ...existingSpec,
            currentEnergy: existingSpec.currentEnergy + scaledBurst,
          },
        },
      };
    });
    setToastMessage(
      `${meta.icon} ${meta.actionVerb}! Absorbed +${formatBigInt(burst)} ${meta.energyName}.`
    );
    if (isCoreCultivationPath(path)) {
      recordDailyMissionProgress('cultivation_meditate', 1, { path });
    }
  };

  const handleCultivationBreakthrough = (
    path: AnyCultivationPath,
    nextRealmIndex: number,
    nextLayer: number,
    daoFoundationGainPct: number = 0,
    breakthroughGrade?: 'mortal' | 'earth' | 'heaven' | 'supreme',
    skippedExtremeDelta: number = 0
  ) => {
    const nextRealm = getRealmDef(path, nextRealmIndex);
    const meta = ALL_PATHS_META[path];
    const layerName = getLayerNameForPath(path, nextLayer);
    const foundationDelta = daoFoundationGainPct / 100;

    setCultivation((prev) => {
      if (isCoreCultivationPath(path)) {
        const prevProg = prev.paths[path];
        const nextFoundation = Number(
          Math.min(10, (prevProg.daoFoundationMult ?? 1) + foundationDelta).toFixed(2)
        );
        const nextExtreme =
          (prevProg.extremeLayersCleared ?? 0) +
          (nextLayer > 9 && daoFoundationGainPct > 0 ? 1 : 0);
        const nextSkipped = Math.max(0, (prevProg.skippedExtremeLayers ?? 0) + skippedExtremeDelta);
        return {
          ...prev,
          currentRealmIndex: path === 'qi' ? nextRealmIndex : prev.currentRealmIndex,
          currentLayer: path === 'qi' ? nextLayer : prev.currentLayer,
          currentQi: path === 'qi' ? 0n : prev.currentQi,
          paths: {
            ...prev.paths,
            [path]: {
              realmIndex: nextRealmIndex,
              layer: nextLayer,
              currentEnergy: 0n,
              daoFoundationMult: nextFoundation,
              extremeLayersCleared: nextExtreme,
              skippedExtremeLayers: nextSkipped,
              lastBreakthroughGrade: breakthroughGrade ?? prevProg.lastBreakthroughGrade,
            },
          },
          secludedYears: prev.secludedYears + Math.floor(Math.random() * 50 + 20),
        };
      }
      const prevSpec = prev.specialtyPaths?.[path] ?? {
        realmIndex: 0,
        layer: 1,
        currentEnergy: 0n,
        daoFoundationMult: 1,
        extremeLayersCleared: 0,
        skippedExtremeLayers: 0,
      };
      const nextFoundation = Number(
        Math.min(10, (prevSpec.daoFoundationMult ?? 1) + foundationDelta).toFixed(2)
      );
      const nextExtreme =
        (prevSpec.extremeLayersCleared ?? 0) + (nextLayer > 9 && daoFoundationGainPct > 0 ? 1 : 0);
      const nextSkipped = Math.max(0, (prevSpec.skippedExtremeLayers ?? 0) + skippedExtremeDelta);
      return {
        ...prev,
        specialtyPaths: {
          ...(prev.specialtyPaths ?? {}),
          [path]: {
            realmIndex: nextRealmIndex,
            layer: nextLayer,
            currentEnergy: 0n,
            daoFoundationMult: nextFoundation,
            extremeLayersCleared: nextExtreme,
            skippedExtremeLayers: nextSkipped,
            lastBreakthroughGrade: breakthroughGrade ?? prevSpec.lastBreakthroughGrade,
          },
        },
        secludedYears: prev.secludedYears + Math.floor(Math.random() * 50 + 20),
      };
    });
    const gradeLabel = breakthroughGrade ? ` · ${breakthroughGrade.toUpperCase()} Grade` : '';
    const foundationNote =
      daoFoundationGainPct > 0 ? ` · +${daoFoundationGainPct}% Permanent Dao Foundation!` : '';
    setToastMessage(
      `⚡ [${meta.name}] Breakthrough Success! Reached [${nextRealm.realmCode} · ${nextRealm.chineseName}] ${nextRealm.name} — L${nextLayer}/15 (${layerName})${gradeLabel}${foundationNote}`
    );
  };

  const handleCraftPill = (pill: CultivationPill, activePath: AnyCultivationPath) => {
    const meta = ALL_PATHS_META[activePath];
    if (!godImmunity.immuneToAllThings) {
      setResources((prev) => ({
        ...prev,
        wood: prev.wood - pill.costHerbWood,
        grain: prev.grain - pill.costHerbGrain,
        diamond: prev.diamond - pill.costDiamonds,
      }));
    }
    setCultivation((prev) => {
      if (isCoreCultivationPath(activePath)) {
        const updatedEnergy = prev.paths[activePath].currentEnergy + pill.qiBonus;
        return {
          ...prev,
          inventoryPills: {
            ...prev.inventoryPills,
            [pill.id]: (prev.inventoryPills[pill.id] || 0) + 1,
          },
          currentQi: activePath === 'qi' ? updatedEnergy : prev.currentQi,
          paths: {
            ...prev.paths,
            [activePath]: {
              ...prev.paths[activePath],
              currentEnergy: updatedEnergy,
            },
          },
        };
      }
      const existingSpec = prev.specialtyPaths?.[activePath] ?? {
        realmIndex: 0,
        layer: 1,
        currentEnergy: 0n,
        daoFoundationMult: 1,
        extremeLayersCleared: 0,
      };
      return {
        ...prev,
        inventoryPills: {
          ...prev.inventoryPills,
          [pill.id]: (prev.inventoryPills[pill.id] || 0) + 1,
        },
        specialtyPaths: {
          ...(prev.specialtyPaths ?? {}),
          [activePath]: {
            ...existingSpec,
            currentEnergy: existingSpec.currentEnergy + pill.qiBonus,
          },
        },
      };
    });
    setToastMessage(
      `🧪 Refined ${pill.name}! Gained +${formatBigInt(pill.qiBonus)} instant ${meta.energyName}.`
    );
    if (isCoreCultivationPath(activePath)) {
      recordDailyMissionProgress('pill_alchemy', 1, { path: activePath });
    }
  };

  const handleConsumePill = (pillId: string) => {
    setCultivation((prev) => ({
      ...prev,
      inventoryPills: {
        ...prev.inventoryPills,
        [pillId]: Math.max(0, (prev.inventoryPills[pillId] || 1) - 1),
      },
    }));
  };

  const handleTriggerTribulationVfx = useCallback(
    (realmCode: string, boltCount: number, survived: boolean) => {
      tribulationSeqRef.current += 1;
      setTribulationVisualEvent({
        id: tribulationSeqRef.current,
        realmCode,
        boltCount,
        survived,
        triggeredAtMs: Date.now(),
      });
    },
    []
  );

  const handleSyncCraftToServer = useCallback(
    (recipeId: string, focusDialPct: number) => {
      if (!serverSession) return;
      void authorizedFetch('/api/online/progression/craft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipeId,
          focusDialPct,
          idempotencyKey: createDeterministicEventId(`craft_${recipeId}`),
        }),
      }).catch(() => {
        // Authoritative sync best-effort when offline
      });
    },
    [authorizedFetch, serverSession]
  );

  const handleSyncSectActionToServer = useCallback(
    (action: {
      actionType: 'donate' | 'promote' | 'dual_cultivate' | 'claim_vault';
      amount?: number;
      companionId?: string;
    }) => {
      if (!serverSession) return;
      void authorizedFetch('/api/online/progression/sect-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...action,
          idempotencyKey: createDeterministicEventId(`sect_${action.actionType}`),
        }),
      }).catch(() => {
        // Authoritative sync best-effort when offline
      });
    },
    [authorizedFetch, serverSession]
  );

  const handleSurviveTribulation = (
    path: AnyCultivationPath,
    nextRealmIndex: number,
    nextLayer: number
  ) => {
    const nextRealm = getRealmDef(path, nextRealmIndex);
    const meta = ALL_PATHS_META[path];
    handleTriggerTribulationVfx(
      nextRealm.realmCode,
      Math.max(3, nextRealm.tribulationRounds),
      true
    );
    setCultivation((prev) => {
      if (isCoreCultivationPath(path)) {
        const prevProg = prev.paths[path];
        return {
          ...prev,
          currentRealmIndex: path === 'qi' ? nextRealmIndex : prev.currentRealmIndex,
          currentLayer: path === 'qi' ? nextLayer : prev.currentLayer,
          currentQi: path === 'qi' ? 0n : prev.currentQi,
          paths: {
            ...prev.paths,
            [path]: {
              realmIndex: nextRealmIndex,
              layer: nextLayer,
              currentEnergy: 0n,
              daoFoundationMult: prevProg.daoFoundationMult ?? 1,
              extremeLayersCleared: prevProg.extremeLayersCleared ?? 0,
            },
          },
          secludedYears: prev.secludedYears + 100,
        };
      }
      const prevSpec = prev.specialtyPaths?.[path] ?? {
        realmIndex: 0,
        layer: 1,
        currentEnergy: 0n,
        daoFoundationMult: 1,
        extremeLayersCleared: 0,
      };
      return {
        ...prev,
        specialtyPaths: {
          ...(prev.specialtyPaths ?? {}),
          [path]: {
            realmIndex: nextRealmIndex,
            layer: nextLayer,
            currentEnergy: 0n,
            daoFoundationMult: prevSpec.daoFoundationMult ?? 1,
            extremeLayersCleared: prevSpec.extremeLayersCleared ?? 0,
          },
        },
        secludedYears: prev.secludedYears + 100,
      };
    });
    setToastMessage(
      `⚡ Survived the ${meta.name} Heavenly Tribulation! Ascended to [${nextRealm.realmCode} · ${nextRealm.chineseName}] ${nextRealm.name}!`
    );
  };

  const handleChangeRoot = (root: PlayerCultivationState['selectedRoot']) => {
    setCultivation((prev) => ({
      ...prev,
      selectedRoot: root,
    }));
    setToastMessage(`🌟 Attuned Spirit Root to ${root.toUpperCase()}!`);
  };

  const handleEquipManual = (path: CultivationPath, manualId: string) => {
    const manual = getManualById(manualId);
    if (!manual) return;
    const meta = CULTIVATION_PATH_META[path];
    setCultivation((prev) => ({
      ...prev,
      equippedManuals: {
        ...prev.equippedManuals,
        [path]: manualId,
      },
    }));
    setToastMessage(`📜 Equipped [${manual.name}] in your ${meta.name} slot!`);
  };

  const handleUpgradeManual = (manualId: string) => {
    const manual = getManualById(manualId);
    if (!manual) return;
    const owned = cultivation.ownedManuals[manualId];
    if (!owned) return;
    const cost = calculateManualUpgradeCost(manual, owned.level);
    if (cost.isMaxLevel) return;
    if (!godImmunity.immuneToAllThings) {
      if (cultivation.scriptureFragments < cost.fragments || resources.diamond < cost.diamonds)
        return;

      setResources((prev) => ({
        ...prev,
        diamond: prev.diamond - cost.diamonds,
      }));
    }
    const nextLevel = owned.level + 1;
    setCultivation((prev) => ({
      ...prev,
      scriptureFragments: godImmunity.immuneToAllThings
        ? prev.scriptureFragments
        : prev.scriptureFragments - cost.fragments,
      ownedManuals: {
        ...prev.ownedManuals,
        [manualId]: {
          manualId,
          level: nextLevel,
        },
      },
    }));
    confetti({ particleCount: 40, spread: 60 });
    setToastMessage(`📜 Upgraded ${manual.name} to Mastery Level ${nextLevel}!`);
    recordDailyMissionProgress('manual_study', 1);
  };

  const handleDiscoverManual = (freeDeduction: boolean = false) => {
    if (freeDeduction) {
      setCultivation((prev) => ({
        ...prev,
        scriptureFragments: prev.scriptureFragments + 25,
      }));
      setToastMessage('📜 Secluded Scripture Deduction complete! Gained +25 Scripture Fragments.');
      recordDailyMissionProgress('manual_study', 1);
      return;
    }

    if (!godImmunity.immuneToAllThings) {
      if (resources.diamond < 200n) return;
      setResources((prev) => ({
        ...prev,
        diamond: prev.diamond - 200n,
      }));
    }

    const result = rollManualDiscovery(cultivation.ownedManuals);
    setCultivation((prev) => {
      const updatedOwned = { ...prev.ownedManuals };
      if (result.isNewDiscovery) {
        updatedOwned[result.manual.id] = {
          manualId: result.manual.id,
          level: 1,
        };
      }
      return {
        ...prev,
        ownedManuals: updatedOwned,
        scriptureFragments: prev.scriptureFragments + result.fragmentsGained,
      };
    });
    if (result.isNewDiscovery) {
      confetti({ particleCount: 65, spread: 80 });
    }
    setToastMessage(result.message);
    recordDailyMissionProgress('manual_study', 1);
  };

  const handleUnlockManualDirect = (manualId: string) => {
    const manual = getManualById(manualId);
    if (!manual || cultivation.ownedManuals[manualId]) return;
    if (!godImmunity.immuneToAllThings && cultivation.scriptureFragments < 40) return;

    setCultivation((prev) => ({
      ...prev,
      scriptureFragments: godImmunity.immuneToAllThings
        ? prev.scriptureFragments
        : prev.scriptureFragments - 40,
      ownedManuals: {
        ...prev.ownedManuals,
        [manualId]: {
          manualId,
          level: 1,
        },
      },
    }));
    confetti({ particleCount: 55, spread: 70 });
    setToastMessage(`📜 Comprehended Ancient Manual: ${manual.name} (${manual.chineseName})!`);
  };

  // Hero Level Up
  const handleLevelUpHero = (heroId: string) => {
    const hero = heroes.find((h) => h.id === heroId);
    if (!hero) return;
    if (!godImmunity.immuneToAllThings) {
      const cost = BigInt(hero.level * 2500);
      setPlayerExp((prev) => prev - cost);
    }
    setHeroes((prev) =>
      prev.map((h) =>
        h.id === heroId
          ? {
              ...h,
              level: h.level + 1,
              power: h.power + BigInt(h.level * 180_000),
            }
          : h
      )
    );
    confetti({ particleCount: 30, spread: 45 });
    setToastMessage(`⭐ Commander ${hero.name} ascended to Level ${hero.level + 1}!`);
  };

  // Summon Hero
  const handleRecruitHero = () => {
    if (!godImmunity.immuneToAllThings) {
      if (resources.diamond < 500n) {
        setToastMessage('💎 Not enough Diamonds to summon in the Hero Tavern (Need 500).');
        return;
      }
      setResources((prev) => ({ ...prev, diamond: prev.diamond - 500n }));
    }

    const newHero: Hero = {
      id: `hero_summon_${Date.now()}`,
      name: 'Ezekiel Voidcleaver',
      title: 'Harbinger of Ruin',
      rarity: 'mythic',
      level: 40,
      star: 4,
      power: 8_200_000n,
      avatarIcon: '🔮',
      troopSpecialty: 'bomber',
      statBonus: {
        attackBonusPct: 190,
        defenseBonusPct: 80,
        hpBonusPct: 100,
        rallyBonusPct: 60,
      },
      skillName: 'Singularity Implosion',
      skillDesc: 'Creates a cosmic gravity well that drags enemy frontlines together.',
    };

    setHeroes((prev) => [newHero, ...prev]);
    confetti({ particleCount: 70, spread: 80 });
    setToastMessage(`✨ Summoned Mythic Hero: ${newHero.name}!`);
  };

  // Hero Aesthetic Skin & Particle Aura Customization
  const handleSelectHeroSkin = (heroId: string, skinId: HeroSkinId) => {
    const hero = heroes.find((h) => h.id === heroId);
    if (!hero) return;
    const updatedHero = applySkinToHero(hero, skinId);
    const skinMeta = HERO_SKIN_CATALOG[skinId];
    setHeroes((prev) => prev.map((h) => (h.id === heroId ? updatedHero : h)));
    setToastMessage(
      `✨ ${hero.name} equipped aesthetic skin "${skinMeta?.name ?? skinId}" (${updatedHero.avatarIcon} · ${skinMeta?.auraName ?? 'Aura'})!`
    );
  };

  // World Boss Battle Loot
  const handleVictoryLoot = (loot: Partial<Record<ResourceType, bigint>>, exp: bigint) => {
    setPlayerExp((prev) => prev + exp);
    setResources((prev) => {
      const updated = { ...prev };
      Object.entries(loot).forEach(([k, v]) => {
        const resKey = k as ResourceType;
        updated[resKey] += v as bigint;
      });
      return updated;
    });

    confetti({ particleCount: 80, spread: 90 });
    setToastMessage(`🏆 Victory! Gained +${formatBigInt(exp)} EXP and massive spoils of war!`);
    recordDailyMissionProgress('boss_skirmish', 1);
  };

  // Casualties
  const handleCasualties = (cas: { shieldbearers: bigint; shooters: bigint; bombers: bigint }) => {
    if (godImmunity.immuneToAllThings || godmode) {
      setToastMessage(
        '👑 [Creator God Immunity Active] All damage & troop casualties nullified (0.0x)!'
      );
      return;
    }
    // Deduct casualties from lowest/available tiers
    setTroops((prev) => {
      const next = { ...prev };
      if (cas.shieldbearers > 0n && next['shieldbearer_t1']) {
        next['shieldbearer_t1'] =
          next['shieldbearer_t1'] > cas.shieldbearers
            ? next['shieldbearer_t1'] - cas.shieldbearers
            : 0n;
      }
      if (cas.shooters > 0n && next['shooter_t1']) {
        next['shooter_t1'] =
          next['shooter_t1'] > cas.shooters ? next['shooter_t1'] - cas.shooters : 0n;
      }
      if (cas.bombers > 0n && next['bomber_t1']) {
        next['bomber_t1'] = next['bomber_t1'] > cas.bombers ? next['bomber_t1'] - cas.bombers : 0n;
      }
      return next;
    });
  };

  // Dispatch Gather (Enforces VIP Extra March Queue Access Control)
  const handleDispatchGather = (nodeId: string, troopsAmount: bigint) => {
    const targetNode = resourceNodes.find((n) => n.id === nodeId);
    const activeGatherMarches = resourceNodes.filter((n) => n.assignedTroops > 0n).length;
    const isAlreadyGatheringThisNode = Boolean(targetNode && targetNode.assignedTroops > 0n);

    if (!isAlreadyGatheringThisNode) {
      const marchAccess = checkVipFeatureAccess(
        vipState,
        vipEffectiveDateKey,
        'extra_gather_march',
        { activeGatherMarches }
      );
      if (!marchAccess.allowed) {
        setToastMessage(`🔒 ${marchAccess.reason}`);
        return;
      }
    }

    setResourceNodes((prev) =>
      prev.map((n) => (n.id === nodeId ? { ...n, assignedTroops: troopsAmount } : n))
    );
    setToastMessage(`⛏️ Dispatched ${formatBigInt(troopsAmount)} troops to extract supplies!`);
  };

  // Hero Summoning Altar (1x = 300💎, 10x = 2,700💎, 30-pull Legendary / 80-pull Divine pity)
  const handleSummonHeroes = async (count: 1 | 10) => {
    const cost = count === 10 ? HERO_SUMMON_TEN_DIAMOND_COST : HERO_SUMMON_SINGLE_DIAMOND_COST;
    if (resources.diamond < cost && !godImmunity.immuneToAllThings) {
      setToastMessage(`💎 Need ${formatBigInt(cost)} Diamonds for ${count}x Hero Summon!`);
      return;
    }

    let summonedHeroes: Hero[] | null = null;
    let nextPityState: HeroPityState | null = null;

    if (serverSession) {
      try {
        const res = await authorizedFetch('/api/online/progression/hero-summon', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            count,
            idempotencyKey: createDeterministicEventId(`hero_summon_${count}`),
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            summoned?: Array<Omit<Hero, 'power'> & { powerWire?: string; power?: string }>;
            pity?: HeroPityState;
          };
          if (Array.isArray(data.summoned) && data.summoned.length > 0) {
            summonedHeroes = data.summoned.map((h) => ({
              ...h,
              power: parseBigIntWireSafe(h.powerWire ?? String(h.power ?? '0')),
            }));
          }
          if (data.pity) {
            nextPityState = data.pity;
          }
        }
      } catch {
        // Fallback to deterministic local roll when offline or unauthenticated
      }
    }

    if (!summonedHeroes || !nextPityState) {
      const localBatch = executeDeterministicHeroSummonBatch({
        commanderId: authUser?.uid || playerAppearance.name || 'commander_local',
        pity: heroPity,
        count,
        salt: `altar_${Date.now()}`,
      });
      summonedHeroes = localBatch.summoned;
      nextPityState = localBatch.nextPity;
    }

    if (!godImmunity.immuneToAllThings) {
      setResources((prev) => ({
        ...prev,
        diamond: prev.diamond >= cost ? prev.diamond - cost : 0n,
      }));
    }
    setHeroes((prev) => [...summonedHeroes!, ...prev]);
    setHeroPity(nextPityState);

    const bestHero = summonedHeroes[0];
    const hasHighRarity = summonedHeroes.some(
      (h) => h.rarity === 'legendary' || h.rarity === 'mythic' || h.rarity === 'divine'
    );
    if (hasHighRarity) {
      confetti({ particleCount: 85, spread: 90 });
    }
    const summary =
      count === 10
        ? `Summoned 10 Heroes — Best Pull: ${bestHero.name} (${bestHero.rarity.toUpperCase()})!`
        : `Summoned ${bestHero.name} (${bestHero.rarity.toUpperCase()} · ${formatBigInt(bestHero.power)} Might)!`;
    setSummonFeedback(summary);
    setToastMessage(`✨ ${summary}`);
  };

  // Hero Star Ascension (1★ -> 5★)
  const handleAscendHero = async (heroId: string) => {
    const targetHero = heroes.find((h) => h.id === heroId);
    if (!targetHero || targetHero.star >= 5) return;
    const diamondCost = getHeroAscensionDiamondCost(targetHero);
    if (resources.diamond < diamondCost && !godImmunity.immuneToAllThings) {
      setToastMessage(
        `💎 Need ${formatBigInt(diamondCost)} Diamonds to ascend ${targetHero.name}!`
      );
      return;
    }

    if (serverSession) {
      try {
        await authorizedFetch('/api/online/progression/hero-ascend', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            heroId,
            idempotencyKey: createDeterministicEventId(`hero_ascend_${heroId}`),
          }),
        });
      } catch {
        // Apply deterministic local ascension even if server session is offline
      }
    }

    const ascended = computeAscendedHero(targetHero);
    if (!godImmunity.immuneToAllThings) {
      setResources((prev) => ({
        ...prev,
        diamond: prev.diamond >= diamondCost ? prev.diamond - diamondCost : 0n,
      }));
    }
    setHeroes((prev) => prev.map((h) => (h.id === heroId ? ascended : h)));
    confetti({ particleCount: 60, spread: 70 });
    setToastMessage(
      `⭐ ${ascended.name} ascended to ${ascended.star}★ (${formatBigInt(ascended.power)} Might)!`
    );
  };

  // Dispatch Live Marching Cohort via /ws/siege WebSocket transport
  const handleMarchCohortToBattlefield = (type: TroopType, tier: number) => {
    const angle = ((tier * 37) % 360) * (Math.PI / 180);
    const radius = 26 + (tier % 5) * 8;
    const targetX = Math.round(Math.cos(angle) * radius * 10) / 10;
    const targetZ = Math.round(Math.sin(angle) * radius * 10) / 10;
    const cohortIndex =
      (type === 'shieldbearer' ? 0 : type === 'shooter' ? 20 : 40) +
      Math.min(19, Math.max(0, tier - 1));
    const sent = siegeWsRef.current?.sendTroopMoveCommand({
      commanderId: serverSession?.commanderId || authUser?.uid || 'commander_local',
      cohortId: cohortIndex,
      targetX,
      targetZ,
      primaryBranch: type,
      facingAngleRad: angle,
    });
    if (sent) {
      setToastMessage(
        `⚔️ Live /ws/siege March Dispatched: T${tier} ${type.toUpperCase()} cohort advancing to [${targetX}, ${targetZ}].`
      );
    } else {
      setToastMessage(
        `⚔️ T${tier} ${type.toUpperCase()} cohort staged at [${targetX}, ${targetZ}] (reconnects automatically when /ws/siege is online).`
      );
    }
  };

  // Collect Harvest (with Lv 1-10 Depletion, Respawn Timer & Server Sync)
  const handleHarvestCollect = (nodeId: string) => {
    const node = resourceNodes.find((n) => n.id === nodeId);
    if (!node) return;

    const weatherMult = WEATHER_CONFIGS[weather].gatherYieldMultipliers[node.type] ?? 1.0;
    const harvest = computeResourceNodeHarvest({
      node,
      durationSec: 60,
      weatherYieldMultiplier: weatherMult,
    });
    const gatheredAmount = harvest.harvestedAmount > 0n ? harvest.harvestedAmount : 25000n;

    setResources((prev) => ({
      ...prev,
      [node.type]: prev[node.type] + gatheredAmount,
    }));

    setResourceNodes((prev) =>
      prev.map((n) =>
        n.id === nodeId
          ? {
              ...n,
              assignedTroops: 0n,
              remainingCapacity: harvest.remainingCapacity,
            }
          : n
      )
    );

    if (harvest.depleted && harvest.respawnAtIso) {
      setNodeRespawnIsoById((prev) => ({ ...prev, [nodeId]: harvest.respawnAtIso }));
    }

    if (serverSession) {
      void authorizedFetch('/api/online/progression/gather-claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nodeId: node.id,
          resourceType: node.type,
          nodeLevel: node.level,
          durationSec: 60,
          weatherYieldMultiplier: weatherMult,
          idempotencyKey: createDeterministicEventId(`gather_${node.id}`),
        }),
      }).catch(() => {
        // Local harvest state already updated
      });
    }

    setToastMessage(
      harvest.depleted
        ? `🌾 Harvested +${formatBigInt(gatheredAmount)} ${node.type.toUpperCase()} — Deposit depleted & respawning!`
        : `🌾 Harvested +${formatBigInt(gatheredAmount)} ${node.type.toUpperCase()} (${Math.round(weatherMult * 100)}% ${WEATHER_CONFIGS[weather].name} yield)!`
    );
    recordDailyMissionProgress('resource_harvest', 1, { resource: node.type });
  };

  // Focus Node
  const handleFocusNode = (x: number, z: number) => {
    setToastMessage(`📍 Waypoint marked at [${x}, ${z}]. Marching troops dispatched.`);
  };

  // Autonomous Open-World AI Simulation Step (NPCs + Monsters Lv. 1–1000)
  const handleStepWorldAI = () => {
    const result = tickWorldAI({
      npcs,
      monsters,
      resourceNodes,
      playerPos: playerWorldPosRef.current,
      weather,
      timeOfDayHours,
    });
    setNpcs(result.updatedNpcs);
    setMonsters(result.updatedMonsters);
    if (result.newLogs.length > 0) {
      setAiLogs((prev) => [...result.newLogs, ...prev].slice(0, 40));
    }
  };

  useEffect(() => {
    const aiInterval = setInterval(() => {
      if (isTimeFrozen) return;
      setNpcs((currNpcs) => {
        setMonsters((currMonsters) => {
          const result = tickWorldAI({
            npcs: currNpcs,
            monsters: currMonsters,
            resourceNodes,
            playerPos: playerWorldPosRef.current,
            weather,
            timeOfDayHours,
          });
          if (result.newLogs.length > 0) {
            setAiLogs((prev) => [...result.newLogs, ...prev].slice(0, 40));
          }
          setTimeout(() => setNpcs(result.updatedNpcs), 0);
          return result.updatedMonsters;
        });
        return currNpcs;
      });
    }, 3000);
    return () => clearInterval(aiInterval);
  }, [isTimeFrozen, weather, timeOfDayHours, resourceNodes]);

  const handleSetNPCDirective = (npcId: string, directive: NPCDirective) => {
    const targetNpc = npcs.find((n) => n.id === npcId);
    setNpcs((prev) => prev.map((n) => (n.id === npcId ? { ...n, directive } : n)));
    if (targetNpc) {
      setToastMessage(
        `🧠 Assigned AI Directive [${directive.replace('_', ' ').toUpperCase()}] to ${targetNpc.name}!`
      );
    }
  };

  const handleClaimNPCStash = (npcId: string) => {
    const targetNpc = npcs.find((n) => n.id === npcId);
    if (!targetNpc || !targetNpc.gatheredStash) return;
    const stash = targetNpc.gatheredStash;

    setResources((prev) => {
      const next = { ...prev };
      Object.entries(stash).forEach(([k, v]) => {
        if (v && v > 0n) {
          next[k as ResourceType] += v;
        }
      });
      return next;
    });

    setNpcs((prev) => prev.map((n) => (n.id === npcId ? { ...n, gatheredStash: {} } : n)));
    setToastMessage(
      `⛏️ Collected ${targetNpc.name}'s autonomous gathered stash into your Treasury!`
    );
  };

  const handleClaimNPCQuest = (npcId: string, quest: Quest) => {
    setPlayerExp((prev) => prev + quest.rewardExp);
    setResources((prev) => {
      const next = { ...prev, diamond: prev.diamond + quest.rewardDiamonds };
      Object.entries(quest.rewardResources).forEach(([k, v]) => {
        if (v) next[k as ResourceType] += v;
      });
      return next;
    });

    // Generate next radiant quest for this NPC
    setNpcs((prev) =>
      prev.map((n) =>
        n.id === npcId ? { ...n, activeQuest: generateRadiantQuestForNPC(n, castleLevel) } : n
      )
    );
    confetti({ particleCount: 55, spread: 70 });
    setToastMessage(
      `📜 Completed "${quest.title}"! Gained +${formatBigInt(quest.rewardExp)} EXP & +${formatBigInt(quest.rewardDiamonds)} 💎!`
    );
  };

  const handleExecuteNPCTrade = (npcId: string, offer: NPCTradeOffer) => {
    if (
      (!godImmunity.immuneToAllThings && resources[offer.giveResource] < offer.giveAmount) ||
      offer.stock <= 0
    )
      return;

    setResources((prev) => ({
      ...prev,
      [offer.giveResource]: godImmunity.immuneToAllThings
        ? prev[offer.giveResource]
        : prev[offer.giveResource] - offer.giveAmount,
      [offer.receiveType]: prev[offer.receiveType] + offer.receiveAmount,
    }));

    setNpcs((prev) =>
      prev.map((n) =>
        n.id === npcId
          ? {
              ...n,
              tradeOffers: (n.tradeOffers || []).map((o) =>
                o.id === offer.id ? { ...o, stock: o.stock - 1 } : o
              ),
            }
          : n
      )
    );
    setToastMessage(`⚖️ Caravan Trade Complete: ${offer.label}!`);
    recordDailyMissionProgress('market_caravan', 1, { resource: offer.giveResource });
  };

  const handleExecuteBulkExchange = (offer: BulkExchangeOffer) => {
    if (!godImmunity.immuneToAllThings && resources[offer.costResource] < offer.costAmount) return;
    setResources((prev) => ({
      ...prev,
      [offer.costResource]: godImmunity.immuneToAllThings
        ? prev[offer.costResource]
        : prev[offer.costResource] - offer.costAmount,
      [offer.rewardResource]: prev[offer.rewardResource] + offer.rewardAmount,
    }));
    setToastMessage(
      `⚖️ Marketplace Exchange Settled: ${offer.title} (+${formatBigInt(offer.rewardAmount)} ${offer.rewardResource.toUpperCase()})!`
    );
    recordDailyMissionProgress('market_caravan', 1, { resource: offer.rewardResource });
  };

  const handlePurchaseCurioItem = (item: CurioMarketItem) => {
    if (!godImmunity.immuneToAllThings && resources[item.costResource] < item.costAmount) return;
    setResources((prev) => {
      const next = {
        ...prev,
        [item.costResource]: godImmunity.immuneToAllThings
          ? prev[item.costResource]
          : prev[item.costResource] - item.costAmount,
      };
      if (item.rewardType === 'imperial_supply_crate') {
        next.wood += 250_000n;
        next.grain += 250_000n;
        next.steel += 150_000n;
        next.oil += 100_000n;
      }
      return next;
    });
    if (item.rewardType === 'veteran_scrolls') {
      setCultivation((prev) => ({
        ...prev,
        veteranScrolls: (prev.veteranScrolls ?? 0) + item.rewardAmount,
      }));
    } else if (item.rewardType === 'spirit_stones') {
      setCultivation((prev) => ({
        ...prev,
        spiritStones: (prev.spiritStones ?? 0n) + BigInt(item.rewardAmount),
      }));
    }
    setToastMessage(`🛍️ Marketplace Purchase Complete: ${item.name} (${item.badgeText})!`);
  };

  const handleExecuteP2PTrade = (
    giveResource: ResourceType,
    giveAmount: bigint,
    receiveResource: ResourceType,
    receiveAmount: bigint,
    counterpartyLabel: string
  ) => {
    if (!godImmunity.immuneToAllThings && resources[giveResource] < giveAmount) return;
    setResources((prev) => ({
      ...prev,
      [giveResource]: godImmunity.immuneToAllThings
        ? prev[giveResource]
        : prev[giveResource] - giveAmount,
      [receiveResource]: prev[receiveResource] + receiveAmount,
    }));
    setToastMessage(
      `🤝 P2P Trade Settled with ${counterpartyLabel}: +${formatBigInt(receiveAmount)} ${receiveResource.toUpperCase()}!`
    );
    recordDailyMissionProgress('market_caravan', 1, { resource: receiveResource });
  };

  const handleExecuteArbitrageTrade = (
    resource: 'copper' | 'diamond',
    netProfit: bigint,
    routeSummary: string
  ) => {
    setResources((prev) => ({
      ...prev,
      [resource]: prev[resource] + netProfit,
    }));
    setToastMessage(
      `⚡ Arbitrage Route Settled (${routeSummary}): +${formatBigInt(netProfit)} ${resource.toUpperCase()} Net Profit!`
    );
  };

  const currentBoundaryStatus = evaluateChunkBoundaryProximity({
    playerWorldX: hudPlayerCoords.x,
    playerWorldZ: hudPlayerCoords.z,
    fetchedBoundaryKeys,
  });

  const worldMapStreamingProgress = evaluateWorldMapStreamingProgress({
    streamedChunkCount,
    totalExpectedChunks: DEFAULT_EXPECTED_WORLD_CHUNKS,
    isNearChunkEdge: currentBoundaryStatus.isNearChunkEdge,
    isStreamingActive: isStreamingWorldChunks,
  });

  const triggerChunkStreamingPulse = useCallback(() => {
    setIsStreamingWorldChunks(true);
    if (chunkStreamTimerRef.current !== null) {
      window.clearTimeout(chunkStreamTimerRef.current);
    }
    chunkStreamTimerRef.current = window.setTimeout(() => {
      setIsStreamingWorldChunks(false);
      chunkStreamTimerRef.current = null;
    }, 700);
  }, []);

  useEffect(() => {
    return () => {
      if (chunkStreamTimerRef.current !== null) {
        window.clearTimeout(chunkStreamTimerRef.current);
      }
    };
  }, []);

  const handleFetchNewAreaData = () => {
    const targetKey = currentBoundaryStatus.targetChunkKey;
    setFetchedBoundaryKeys((prev) => (prev.includes(targetKey) ? prev : [...prev, targetKey]));
    streamedChunkKeysRef.current.add(targetKey);
    setStreamedChunkCount((prev) => prev + 3);
    triggerChunkStreamingPulse();
    setToastMessage(
      `🗺️ Streamed New World Chunk Sector [${targetKey}] (${currentBoundaryStatus.approachingDirection} Frontier Stabilized)!`
    );
  };

  const handleSpawnScaledMonster = (newMonster: MonsterTarget) => {
    setMonsters((prev) => [newMonster, ...prev]);
    setSelectedMonster(newMonster);
    setLoreCodexState((prev) => {
      const entry = buildDynamicMonsterCodexEntry(newMonster);
      return unlockLoreCodexEntry({
        currentState: prev,
        entry,
        discoveredVia: 'monster_encounter',
      }).updatedState;
    });
    setAiLogs((prev) => [
      {
        id: `ai_spawn_${Date.now()}`,
        timestamp: Date.now(),
        actorName: newMonster.name,
        actorType: 'monster',
        actorLevel: newMonster.level,
        category: 'combat',
        message: `Spawned Lv.${newMonster.level} ${newMonster.tier.toUpperCase()} [${newMonster.movementPolicy}] at [${newMonster.x}, ${newMonster.z}].`,
      },
      ...prev,
    ]);
    setToastMessage(
      `🐉 Spawned Level ${newMonster.level} ${newMonster.name} & auto-recorded in Lore Codex!`
    );
  };

  // Action Click from HUD
  const handleHUDActionClick = (action: 'attack' | 'gather' | 'jump') => {
    if (action === 'attack') {
      sound.playSwing();
      setSelectedMonster(monsters[0]);
      setActiveModal('world_boss');
    } else if (action === 'gather') {
      sound.playGather();
      setActiveModal('resources');
    } else {
      sound.playSwing();
      setToastMessage('⚡ Agile leap executed across the terrain!');
    }
  };

  // Daily Login, Daily Missions, VIP Subscription & Lore/EULA handlers are managed by useDailySystems & useLoreAndEula hooks.

  const handleSyncCloudAccount = useCallback(async () => {
    const token = await getFreshIdToken();
    if (!token) {
      setToastMessage('Sign in with Google to save and sync your commander profile.');
      return;
    }

    setIsSyncingAccount(true);
    try {
      const totalTroops = (Object.values(troops) as bigint[]).reduce((sum, n) => sum + n, 0n);
      const discoveredIds = Object.keys(loreCodexState.discoveredRecords);
      const discoveredCodexCount = discoveredIds.length;
      const commanderName = authUser?.displayName || playerAppearance.name || 'Sovereign Vanguard';

      if (authUser) {
        await syncUserAccountDocuments(authUser, {
          commanderName,
          allianceTag: clan.tag || 'SOL',
          castleLevel,
          cultivationRealmIndex: cultivation.currentRealmIndex,
          vipRank: vipEvaluation.tierConfig.rank,
          karmaValue: cultivation.karma?.karmaValue ?? 0,
          garrisonTroopsWire: totalTroops.toString(),
          discoveredCodexIds: discoveredIds,
        });
      }

      const profileRes = await authorizedFetch('/api/db/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          commanderName,
          allianceTag: clan.tag || 'SOL',
          castleLevel,
          cultivationRealmIndex: cultivation.currentRealmIndex,
          vipTier: vipEvaluation.tierConfig.rank,
          karma: cultivation.karma?.karmaValue ?? 0,
          garrisonTroopsWire: totalTroops.toString(),
          discoveredCodexCount,
        }),
      });

      if (!profileRes.ok && profileRes.status !== 503) {
        const errPayload = (await profileRes.json().catch(() => ({}))) as { error?: string };
        throw new Error(errPayload.error || 'Unable to sync commander profile.');
      }

      const saveRes = await authorizedFetch('/api/db/save', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          version: 1,
          snapshot: {
            castleLevel,
            cultivationRealmIndex: cultivation.currentRealmIndex,
            allianceTag: clan.tag,
            garrisonTroopsWire: totalTroops.toString(),
            savedAtIso: new Date().toISOString(),
          },
        }),
      });

      if (!saveRes.ok && saveRes.status !== 503) {
        const errPayload = (await saveRes.json().catch(() => ({}))) as { error?: string };
        throw new Error(errPayload.error || 'Unable to save realm snapshot.');
      }

      setToastMessage(`Commander progress synced for ${authUser?.email || 'your account'}.`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to sync commander progress right now.';
      if (msg.includes('Quota exceeded')) {
        setToastMessage('Daily storage quota exceeded. Free tier quota resets tomorrow.');
      } else {
        setToastMessage(msg);
      }
    } finally {
      setIsSyncingAccount(false);
    }
  }, [
    authUser,
    authorizedFetch,
    castleLevel,
    clan.tag,
    cultivation.currentRealmIndex,
    cultivation.karma?.karmaValue,
    getFreshIdToken,
    loreCodexState.discoveredRecords,
    playerAppearance.name,
    troops,
    vipEvaluation.tierConfig.rank,
  ]);

  useEffect(() => {
    if (serverSession?.email && serverSession.email !== 'guest@voxelrealms.example') {
      setActiveAccountEmail(serverSession.email);
    } else if (!authLoading && authUser?.email) {
      setActiveAccountEmail(authUser.email);
    }
  }, [authLoading, authUser, serverSession]);

  useEffect(() => {
    let cancelled = false;
    if (authLoading || !authUser) return;

    const unsubscribeSave = subscribeToCommanderSave(
      authUser.uid,
      (save) => {
        if (!save || cancelled) return;
        setCastleLevel((prev) => Math.max(prev, save.castleLevel));
        if (save.allianceTag) {
          setClan((prev) => ({ ...prev, tag: save.allianceTag || prev.tag }));
        }
      },
      (err) => {
        if (!cancelled && err.message.includes('Quota exceeded')) {
          setToastMessage('Daily storage quota exceeded. Free tier quota resets tomorrow.');
        }
      }
    );

    const loadAuthenticatedProfile = async () => {
      const token = await getFreshIdToken();
      if (!token || cancelled) return;
      try {
        const [profileRes, saveRes] = await Promise.all([
          authorizedFetch('/api/db/profile'),
          authorizedFetch('/api/db/save'),
        ]);

        if (profileRes.ok && !cancelled) {
          const data = (await profileRes.json()) as {
            ok?: boolean;
            user?: { email?: string };
            profile?: { castleLevel?: number; allianceTag?: string } | null;
          };
          if (data.user?.email && !cancelled) {
            setActiveAccountEmail(data.user.email);
          }
          if (data.profile && typeof data.profile.castleLevel === 'number' && !cancelled) {
            setCastleLevel((prev) => Math.max(prev, data.profile?.castleLevel ?? prev));
          }
          if (data.profile?.allianceTag && !cancelled) {
            setClan((prev) => ({ ...prev, tag: data.profile?.allianceTag || prev.tag }));
          }
        }

        if (saveRes.ok && !cancelled) {
          const saveData = (await saveRes.json()) as {
            ok?: boolean;
            exists?: boolean;
            snapshot?: { castleLevel?: number; allianceTag?: string } | null;
          };
          if (
            saveData.exists &&
            saveData.snapshot &&
            typeof saveData.snapshot.castleLevel === 'number' &&
            !cancelled
          ) {
            setCastleLevel((prev) => Math.max(prev, saveData.snapshot?.castleLevel ?? prev));
          }
          if (saveData.exists && saveData.snapshot?.allianceTag && !cancelled) {
            setClan((prev) => ({ ...prev, tag: saveData.snapshot?.allianceTag || prev.tag }));
          }
        }
      } catch (err) {
        console.error('Failed to load authenticated profile:', err);
      }
    };

    loadAuthenticatedProfile();
    return () => {
      cancelled = true;
      unsubscribeSave();
    };
  }, [authLoading, authUser, authorizedFetch, getFreshIdToken]);

  // Connect Live RFC 6455 /ws/siege 20Hz Multiplayer WebSocket Client
  useEffect(() => {
    const client = new SiegeWebSocketClient('B2');
    siegeWsRef.current = client;
    const unsubscribe = client.subscribe((snapshot) => {
      setLiveWsTelemetry(snapshot);
      if (snapshot.guildWar) {
        setGuildWarState(snapshot.guildWar);
      }
      if (snapshot.arena) {
        setArenaState(snapshot.arena);
      }
      if (snapshot.tournament) {
        setTournamentState(snapshot.tournament);
      }
      if (snapshot.secretRealms) {
        setSecretRealmsState((prev) => ({
          ...snapshot.secretRealms!,
          vaultItems:
            snapshot.secretRealms!.vaultItems.length > 0
              ? snapshot.secretRealms!.vaultItems
              : prev.vaultItems,
        }));
      }
      if (snapshot.auctionListings) {
        setAuctionListings(snapshot.auctionListings);
      }
      if (snapshot.assembly) {
        setAssemblyState(snapshot.assembly);
      }
    });
    client.connect('B2');
    return () => {
      unsubscribe();
      client.disconnect();
      siegeWsRef.current = null;
    };
  }, []);

  // Load initial authoritative Open-World Guild War, Dungeon/Arena, Secret Realms, Auction & Assembly state
  useEffect(() => {
    let active = true;
    void authoritativeGuildWarClient.fetchWarState().then((res) => {
      if (active && res.ok && res.data?.guildWar) {
        setGuildWarState(res.data.guildWar);
      }
    });
    void authoritativeDungeonArenaClient.fetchArenaState().then((res) => {
      if (active && res.ok && res.data?.arena) {
        setArenaState(res.data.arena);
      }
    });
    void authoritativeDungeonArenaClient.fetchTournamentState().then((res) => {
      if (active && res.ok && res.data?.tournament) {
        setTournamentState(res.data.tournament);
      }
    });
    void authoritativeSecretRealmsClient.fetchState().then((res) => {
      if (active && res.ok && res.data?.secretRealms) {
        setSecretRealmsState(res.data.secretRealms);
      }
    });
    void authoritativeAuctionClient.fetchListings().then((res) => {
      if (active && res.ok && Array.isArray(res.data?.listings)) {
        setAuctionListings(res.data.listings);
      }
    });
    void authoritativeAssemblyClient.fetchState().then((res) => {
      if (active && res.ok && res.data?.assembly) {
        setAssemblyState(res.data.assembly);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const syncLedgerBalancesToResources = useCallback(
    (balances?: Record<LedgerResourceKey, string>) => {
      if (!balances) return;
      setResources((prev) => ({
        ...prev,
        wood: balances.wood ? parseBigIntWireSafe(balances.wood) : prev.wood,
        steel: balances.steel ? parseBigIntWireSafe(balances.steel) : prev.steel,
        copper: balances.copper ? parseBigIntWireSafe(balances.copper) : prev.copper,
        grain: balances.grain ? parseBigIntWireSafe(balances.grain) : prev.grain,
        oil: balances.oil ? parseBigIntWireSafe(balances.oil) : prev.oil,
        diamond: balances.diamonds ? parseBigIntWireSafe(balances.diamonds) : prev.diamond,
      }));
    },
    []
  );

  const handleCaptureSpiritBeacon = useCallback(
    async (beaconId: string) => {
      if (beaconActionBusy) return;
      setBeaconActionBusy(true);
      try {
        const res = await authoritativeGuildWarClient.submitTacticalAction({
          action: 'capture_beacon',
          idempotencyKey: createDeterministicEventId(`beacon_${beaconId}`),
          beaconId,
          allianceTag: clan.tag,
        });
        if (res.ok) {
          setGuildWarState(res.data.guildWar);
          syncLedgerBalancesToResources(res.data.balances);
          const captured = res.data.beacon;
          setToastMessage(
            `⚡ ${captured?.name || 'Spirit Beacon'} captured for [${clan.tag}]! (+${res.data.warScoreDelta ?? 0} War Score)`
          );
        } else {
          setToastMessage(
            `⚠️ ${res.error || 'Beacon capture requires an active server commander session.'}`
          );
        }
      } finally {
        setBeaconActionBusy(false);
      }
    },
    [beaconActionBusy, clan.tag, syncLedgerBalancesToResources]
  );

  const handleDeployTacticalPing = useCallback(
    async (params: { kind: TacticalPingKind; x: number; z: number; note: string }) => {
      const res = await authoritativeGuildWarClient.submitTacticalAction({
        action: 'tactical_ping',
        idempotencyKey: createDeterministicEventId(`ping_${params.kind}`),
        pingKind: params.kind,
        x: params.x,
        z: params.z,
        note: params.note,
        allianceTag: clan.tag,
      });
      if (res.ok) {
        setGuildWarState(res.data.guildWar);
        setToastMessage(
          `📡 [${clan.tag}] ${params.kind} Ping deployed at (${Math.round(params.x)}, ${Math.round(params.z)}).`
        );
      } else {
        setToastMessage(`📡 Local ${params.kind} Ping noted (${res.error || 'offline session'}).`);
      }
    },
    [clan.tag]
  );

  const handleLaunchAuthoritativeRally = useCallback(
    async (params: {
      monster: MonsterTarget;
      isRallyMode: boolean;
      weather: WeatherType;
      heroAttackBonusPct: number;
      heroDefenseBonusPct: number;
      vipRallyBonusPct: number;
      shieldCommit: bigint;
      shooterCommit: bigint;
      bomberCommit: bigint;
    }): Promise<GuildWarRallyResponse | null> => {
      const res = await authoritativeGuildWarClient.launchWarRally({
        idempotencyKey: createDeterministicEventId(`rally_${params.monster.id}`),
        targetId: params.monster.id,
        targetName: params.monster.name,
        targetLevel: params.monster.level,
        isWorldBoss: Boolean(params.monster.isWorldBoss),
        isRallyMode: params.isRallyMode,
        weather: params.weather,
        allianceTag: clan.tag,
        heroAttackBonusPct: params.heroAttackBonusPct,
        heroDefenseBonusPct: params.heroDefenseBonusPct,
        vipRallyBonusPct: params.vipRallyBonusPct,
        shieldbearersCommitted: params.shieldCommit.toString(),
        shootersCommitted: params.shooterCommit.toString(),
        bombersCommitted: params.bomberCommit.toString(),
      });
      if (!res.ok) {
        return null;
      }
      setGuildWarState(res.data.guildWar);
      syncLedgerBalancesToResources(res.data.balances);
      const expGain = parseBigIntWireSafe(res.data.rally.expGainedWire);
      if (expGain > 0n) {
        setPlayerExp((prev) => prev + expGain);
      }
      setToastMessage(
        res.data.rally.victory
          ? `🏆 Server-Verified Rally Victory vs ${params.monster.name}! (+${res.data.rally.warScoreDelta} War Score)`
          : `⚔️ Rally Strike Logged vs ${params.monster.name} (+${res.data.rally.warScoreDelta} War Score)`
      );
      return res.data;
    },
    [clan.tag, syncLedgerBalancesToResources]
  );

  const selectedSpiritBeacon: SpiritBeaconState | null = selectedBeaconId
    ? guildWarState.beacons.find((b) => b.id === selectedBeaconId) || null
    : null;

  const totalTroopsCommittedWire = useMemo(() => {
    const total = Object.values(troops).reduce((sum, count) => sum + count, 0n);
    return (total > 0n ? total : 500n).toString();
  }, [troops]);

  const handleRefreshArenaAndTournament = useCallback(async () => {
    const [arenaRes, tournamentRes] = await Promise.all([
      authoritativeDungeonArenaClient.fetchArenaState(),
      authoritativeDungeonArenaClient.fetchTournamentState(),
    ]);
    if (arenaRes.ok && arenaRes.data?.arena) {
      setArenaState(arenaRes.data.arena);
    }
    if (tournamentRes.ok && tournamentRes.data?.tournament) {
      setTournamentState(tournamentRes.data.tournament);
    }
  }, []);

  const handleLaunchDungeonRaid = useCallback(
    async (params: {
      dungeonId: string;
      partySize: DungeonPartySize;
    }): Promise<DungeonRaidOutcome | null> => {
      if (arenaActionBusy) return null;
      setArenaActionBusy(true);
      try {
        const total = parseBigIntWireSafe(totalTroopsCommittedWire);
        const third = total > 3n ? total / 3n : 100n;
        const res = await authoritativeDungeonArenaClient.launchDungeonRaid({
          idempotencyKey: createDeterministicEventId(`raid_${params.dungeonId}`),
          dungeonId: params.dungeonId,
          partySize: params.partySize,
          shieldbearersCommitted: third.toString(),
          shootersCommitted: third.toString(),
          bombersCommitted: third.toString(),
          weather,
          heroAttackBonusPct: Math.min(250, Math.max(0, heroes.length * 8)),
          allianceTag: clan.tag,
        });
        if (!res.ok) {
          setToastMessage(
            `⚠️ ${res.error || 'Biome dungeon raid requires an active server commander session.'}`
          );
          return null;
        }
        setArenaState(res.data.arena);
        syncLedgerBalancesToResources(res.data.balances);
        sound.playDungeonPortalChime();
        setToastMessage(
          res.data.raid.victory
            ? `🌀 Raid Cleared: ${res.data.raid.dungeonName} (${params.partySize}P) · +${res.data.raid.lootDiamondsWire} Diamonds!`
            : `⚔️ Raid Repelled in ${res.data.raid.dungeonName} — ${res.data.raid.phasesCleared}/${res.data.raid.totalPhases} phases cleared`
        );
        return res.data.raid;
      } finally {
        setArenaActionBusy(false);
      }
    },
    [
      arenaActionBusy,
      clan.tag,
      heroes.length,
      syncLedgerBalancesToResources,
      totalTroopsCommittedWire,
      weather,
    ]
  );

  const handleLaunchArenaDuel = useCallback(
    async (params: {
      mode: PvpArenaMode;
      opponentTier: PvpOpponentTier;
    }): Promise<PvpArenaMatchOutcome | null> => {
      if (arenaActionBusy) return null;
      setArenaActionBusy(true);
      try {
        const res = await authoritativeDungeonArenaClient.launchArenaDuel({
          idempotencyKey: createDeterministicEventId(`arena_${params.mode}_${params.opponentTier}`),
          mode: params.mode,
          opponentTier: params.opponentTier,
          troopsCommitted: totalTroopsCommittedWire,
          heroAttackBonusPct: Math.min(250, Math.max(0, heroes.length * 8)),
          allianceTag: clan.tag,
        });
        if (!res.ok) {
          setToastMessage(
            `⚠️ ${res.error || 'PvP arena duel requires an active server commander session.'}`
          );
          return null;
        }
        setArenaState(res.data.arena);
        syncLedgerBalancesToResources(res.data.balances);
        sound.playArenaDuelHorn();
        const deltaPrefix = res.data.match.eloDelta >= 0 ? '+' : '';
        setToastMessage(
          res.data.match.victory
            ? `🏆 Arena Victory vs ${res.data.match.opponentName} (${deltaPrefix}${res.data.match.eloDelta} ELO · ${res.data.match.division})`
            : `⚔️ Arena Defeat vs ${res.data.match.opponentName} (${deltaPrefix}${res.data.match.eloDelta} ELO)`
        );
        return res.data.match;
      } finally {
        setArenaActionBusy(false);
      }
    },
    [
      arenaActionBusy,
      clan.tag,
      heroes.length,
      syncLedgerBalancesToResources,
      totalTroopsCommittedWire,
    ]
  );

  const handleEnactDiplomacyTreaty = useCallback(
    async (params: { targetAllianceTag: string; treatyKind: DiplomacyTreatyKind }) => {
      const res = await authoritativeDungeonArenaClient.enactDiplomacyTreaty({
        idempotencyKey: createDeterministicEventId(
          `treaty_${params.treatyKind}_${params.targetAllianceTag}`
        ),
        actorAllianceTag: clan.tag,
        targetAllianceTag: params.targetAllianceTag,
        treatyKind: params.treatyKind,
      });
      if (res.ok) {
        setTournamentState(res.data.tournament);
        sound.playTreatyFanfare();
        setToastMessage(
          `🕊️ Treaty Enacted: [${res.data.treaty.actorAllianceTag}] ${res.data.treaty.kind.replace(/_/g, ' ')} with [${res.data.treaty.targetAllianceTag}].`
        );
      } else {
        setToastMessage(
          `⚠️ ${res.error || 'Alliance diplomacy requires an active server commander session.'}`
        );
      }
    },
    [clan.tag]
  );

  const handleRefreshSecretRealmsAndAssembly = useCallback(async () => {
    const [realmsRes, listingsRes, assemblyRes] = await Promise.all([
      authoritativeSecretRealmsClient.fetchState(),
      authoritativeAuctionClient.fetchListings(),
      authoritativeAssemblyClient.fetchState(),
    ]);
    if (realmsRes.ok && realmsRes.data?.secretRealms) {
      setSecretRealmsState(realmsRes.data.secretRealms);
    }
    if (listingsRes.ok && Array.isArray(listingsRes.data?.listings)) {
      setAuctionListings(listingsRes.data.listings);
    }
    if (assemblyRes.ok && assemblyRes.data?.assembly) {
      setAssemblyState(assemblyRes.data.assembly);
    }
  }, []);

  const handleLaunchSecretRealmDelve = useCallback(
    async (realmId: SecretRealmId): Promise<SecretRealmDelveOutcome | null> => {
      if (sraActionBusy) return null;
      setSraActionBusy(true);
      try {
        const res = await authoritativeSecretRealmsClient.launchDelve({
          idempotencyKey: createDeterministicEventId(`delve_${realmId}`),
          realmId,
          weather,
          cultivationRealmIndex: cultivation.currentRealmIndex,
          heroAttackBonusPct: Math.min(250, Math.max(0, heroes.length * 8)),
          troopsCommitted: totalTroopsCommittedWire,
          allianceTag: clan.tag,
        });
        if (!res.ok) {
          setToastMessage(
            `⚠️ ${res.error || 'Secret Realm delve requires an active server commander session.'}`
          );
          return null;
        }
        setSecretRealmsState(res.data.secretRealms);
        syncLedgerBalancesToResources(res.data.balances);
        sound.playRelicChime();
        setToastMessage(
          res.data.delve.relicDropped
            ? `✨ Delve Cleared: ${res.data.delve.realmName} · Found ${res.data.delve.relicDropped.name}!`
            : `🌀 Secret Realm ${res.data.delve.realmName}: ${res.data.delve.floorsCleared}/${res.data.delve.totalFloors} floors cleared`
        );
        return res.data.delve;
      } finally {
        setSraActionBusy(false);
      }
    },
    [
      clan.tag,
      cultivation.currentRealmIndex,
      heroes.length,
      sraActionBusy,
      syncLedgerBalancesToResources,
      totalTroopsCommittedWire,
      weather,
    ]
  );

  const handleCreateAuctionListing = useCallback(
    async (params: {
      vaultItemId?: string;
      itemName?: string;
      category?: AuctionItemCategory;
      rarity?: AuctionItemRarity;
      inscribedEffect?: string;
      currency: AuctionCurrency;
      priceWire: string;
    }): Promise<boolean> => {
      if (sraActionBusy) return false;
      setSraActionBusy(true);
      try {
        const res = await authoritativeAuctionClient.createListing({
          idempotencyKey: createDeterministicEventId('auc_list'),
          ...params,
          allianceTag: clan.tag,
        });
        if (!res.ok) {
          setToastMessage(`⚠️ ${res.error || 'Unable to post auction listing.'}`);
          return false;
        }
        setAuctionListings(res.data.listings);
        setSecretRealmsState((prev) => ({ ...prev, vaultItems: res.data.vaultItems }));
        sound.playAuctionGavel();
        setToastMessage(
          `🏛️ Listed ${res.data.listing.itemName} for ${Number(res.data.listing.priceWire).toLocaleString()} ${res.data.listing.currency}.`
        );
        return true;
      } finally {
        setSraActionBusy(false);
      }
    },
    [clan.tag, sraActionBusy]
  );

  const handleBuyoutAuctionListing = useCallback(
    async (listingId: string): Promise<boolean> => {
      if (sraActionBusy) return false;
      setSraActionBusy(true);
      try {
        const res = await authoritativeAuctionClient.buyoutListing({
          idempotencyKey: createDeterministicEventId(`auc_buy_${listingId}`),
          listingId,
        });
        if (!res.ok) {
          setToastMessage(`⚠️ ${res.error || 'Auction buyout failed.'}`);
          return false;
        }
        setAuctionListings(res.data.listings);
        setSecretRealmsState((prev) => ({ ...prev, vaultItems: res.data.vaultItems }));
        syncLedgerBalancesToResources(res.data.balances);
        sound.playAuctionGavel();
        setToastMessage(`📜 Acquired ${res.data.listing.itemName} via Auction House escrow!`);
        return true;
      } finally {
        setSraActionBusy(false);
      }
    },
    [sraActionBusy, syncLedgerBalancesToResources]
  );

  const handleContributeAssembly = useCallback(
    async (params: {
      resource: AssemblyContributionResource;
      amountWire: string;
    }): Promise<boolean> => {
      if (sraActionBusy) return false;
      setSraActionBusy(true);
      try {
        const res = await authoritativeAssemblyClient.contribute({
          idempotencyKey: createDeterministicEventId(`assembly_${params.resource}`),
          resource: params.resource,
          amountWire: params.amountWire,
          allianceTag: clan.tag,
        });
        if (!res.ok) {
          setToastMessage(`⚠️ ${res.error || 'Immortal Assembly pledge failed.'}`);
          return false;
        }
        setAssemblyState(res.data.assembly);
        syncLedgerBalancesToResources(res.data.balances);
        sound.playAssemblyBell();
        setToastMessage(
          `🔔 Immortal Assembly Tribute +${res.data.tributePointsAdded.toLocaleString()} pts · +${res.data.rewardDiamondsWire} Diamonds!`
        );
        return true;
      } finally {
        setSraActionBusy(false);
      }
    },
    [clan.tag, sraActionBusy, syncLedgerBalancesToResources]
  );

  // Subscribe to Global Firestore Leaderboard when authenticated & email-verified
  useEffect(() => {
    if (authLoading || !authUser || !authUser.emailVerified) {
      return;
    }
    const unsubscribe = subscribeToGlobalLeaderboard(
      (entries) => {
        setFirestoreLeaderboardEntries(entries);
      },
      () => {
        // Non-fatal: server & local leaderboard remain available
      }
    );
    return () => unsubscribe();
  }, [authLoading, authUser]);

  const fetchGlobalLeaderboard = useCallback(async () => {
    setLeaderboardSyncStatus('syncing');
    try {
      const res = await fetch('/api/online/leaderboard?sortBy=power');
      if (res.ok) {
        const data = (await res.json()) as {
          players?: ServerLeaderboardEntry[];
          entries?: ServerLeaderboardEntry[];
        };
        const list = Array.isArray(data.players)
          ? data.players
          : Array.isArray(data.entries)
            ? data.entries
            : null;
        if (list) {
          setServerLeaderboardEntries(list);
        }
        setLastLeaderboardSyncIso(new Date().toISOString());
        setLeaderboardSyncStatus('synced');
      } else {
        setLeaderboardSyncStatus('error');
      }
    } catch {
      setLeaderboardSyncStatus('error');
    }
  }, []);

  useEffect(() => {
    if (activeModal === 'leaderboard') {
      void fetchGlobalLeaderboard();
    }
  }, [activeModal, fetchGlobalLeaderboard]);

  const handleSyncPlayerRank = useCallback(async () => {
    setLeaderboardSyncStatus('syncing');
    const monstersSlainCount = Math.max(0, actionCombatRef.current.totalKills ?? 0);
    const payload = {
      commanderName: playerAppearance.name,
      clanTag: clan.tag,
      castleLevel,
      powerWire: playerPower.toString(),
      monstersSlain: monstersSlainCount,
    };

    try {
      if (serverSession) {
        await authorizedFetch('/api/online/leaderboard/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }
      if (authUser && authUser.emailVerified) {
        await publishGlobalLeaderboardEntry(authUser, payload);
      }
      await fetchGlobalLeaderboard();
      setToastMessage(
        `🏆 Global Rank Synced: [${clan.tag}] ${playerAppearance.name} (Castle Lv.${castleLevel} · ${formatBigInt(playerPower)} Might)`
      );
    } catch {
      setLeaderboardSyncStatus('error');
      setToastMessage('⚠️ Unable to sync global rank right now — local standing preserved.');
    }
  }, [
    authUser,
    authorizedFetch,
    castleLevel,
    clan.tag,
    fetchGlobalLeaderboard,
    playerAppearance.name,
    playerPower,
    serverSession,
  ]);

  const totalStationedTroops = Object.values(troops).reduce((sum, cur) => sum + cur, 0n);

  const mergedLeaderboardEntries: LeaderboardEntry[] = (() => {
    const byKey = new Map<string, LeaderboardEntry>();
    for (const entry of leaderboard) {
      byKey.set(entry.name.toLowerCase(), entry);
    }
    const remoteSources = [...serverLeaderboardEntries, ...firestoreLeaderboardEntries];
    for (const remote of remoteSources) {
      const key = remote.commanderName.toLowerCase();
      const existing = byKey.get(key);
      const isPlayerEntry =
        remote.commanderId === authUser?.uid ||
        remote.commanderName.toLowerCase() === playerAppearance.name.toLowerCase();
      byKey.set(key, {
        rank: existing?.rank ?? 0,
        name: remote.commanderName,
        clanTag: remote.clanTag,
        castleLevel: remote.castleLevel,
        power: parseBigIntWireSafe(remote.powerWire),
        troopsTotal:
          existing?.troopsTotal ?? calculateCastleTroopCapacity(remote.castleLevel) / 10n,
        monstersSlain: remote.monstersSlain,
        isPlayer: isPlayerEntry || Boolean(existing?.isPlayer),
      });
    }
    // Always keep the local player's live stats authoritative in their highlighted row
    byKey.set(playerAppearance.name.toLowerCase(), {
      rank: 1,
      name: playerAppearance.name,
      clanTag: clan.tag,
      castleLevel,
      power: playerPower,
      troopsTotal: totalStationedTroops,
      monstersSlain: Math.max(0, actionCombat.totalKills ?? 0),
      isPlayer: true,
    });
    return [...byKey.values()];
  })();

  const liveMarchingCohorts: LiveMarchingCohortVisual[] = liveWsTelemetry.cohorts.map((c) => {
    const pos = SiegeWebSocketClient.dequantizeCohortPosition(c);
    const isOwn = c.commanderId === serverSession?.commanderId || c.commanderId === authUser?.uid;
    return {
      id: `cohort_${c.cohortId}`,
      x: pos.x,
      z: pos.z,
      troopType: c.primaryBranch,
      tier: c.troopTier,
      faction: isOwn ? 'player' : c.faction === 'ATTACKER' ? 'enemy' : 'ally',
    };
  });

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 font-sans text-slate-100 select-none">
      {/* 3D WebGL Canvas Viewport */}
      <GameCanvas
        castleLevel={castleLevel}
        playerAppearance={playerAppearance}
        cultivationRealmIndex={
          vipEvaluation.tierConfig.perks.customAuraCrown &&
          typeof cultivation.auraOverrideRealmIndex === 'number'
            ? cultivation.auraOverrideRealmIndex
            : cultivation.paths.qi.realmIndex
        }
        masteredGreatDaos={cultivation.masteredGreatDaos ?? 4}
        isRedName={(cultivation.karma?.karmaValue ?? 120) < 0}
        monsters={monsters}
        resourceNodes={resourceNodes}
        npcs={npcs}
        timeOfDayHours={timeOfDayHours}
        weather={weather}
        graphicsQuality={graphicsQuality}
        targetPlatform={targetPlatform}
        hdPackMounted={hdPackMounted}
        hdr10Preset={hdr10Preset}
        liveMarchingCohorts={liveMarchingCohorts}
        spiritBeacons={guildWarState.beacons}
        tacticalPings={guildWarState.tacticalPings}
        onSelectBeacon={(beacon) => {
          sound.playSwing();
          setSelectedBeaconId(beacon.id);
        }}
        onSelectDungeonPortal={(dungeon) => {
          sound.playDungeonPortalChime();
          setSelectedDungeonId(dungeon.id);
          setDungeonArenaTab('raids');
          setActiveModal('dungeon_arena');
        }}
        onSelectPvpArena={() => {
          sound.playArenaDuelHorn();
          setDungeonArenaTab('arena');
          setActiveModal('dungeon_arena');
        }}
        onSelectSecretRealmObelisk={(realm) => {
          sound.playRelicChime();
          setSelectedSecretRealmId(realm.id);
          setSecretRealmsTab('realms');
          setActiveModal('secret_realms_assembly');
        }}
        onSelectImmortalAssemblySpire={() => {
          sound.playAssemblyBell();
          setSecretRealmsTab('assembly');
          setActiveModal('secret_realms_assembly');
        }}
        onToggleZenMode={() => setIsZenMode((prev) => !prev)}
        onSelectMonster={(m) => {
          setSelectedMonster(m);
          setLoreCodexState((prev) => {
            const entry = buildDynamicMonsterCodexEntry(m);
            return unlockLoreCodexEntry({
              currentState: prev,
              entry,
              discoveredVia: 'monster_encounter',
            }).updatedState;
          });
          setActiveModal('world_boss');
        }}
        onSelectResourceNode={() => {
          setActiveModal('resources');
        }}
        onSelectCastle={() => {
          setActiveModal('castle');
        }}
        onSelectNPC={(npc) => {
          sound.playSwing();
          setSelectedNpcId(npc.id);
          setActiveModal('world_ai');
        }}
        onPlayerPositionChange={(x, z) => {
          playerWorldPosRef.current = { x, z };
          setHudPlayerCoords((prev) => {
            if (Math.hypot(x - prev.x, z - prev.z) >= 0.8) {
              return { x, z };
            }
            return prev;
          });
          const enteredChunkKey = `${Math.floor(x / 256)},${Math.floor(z / 256)}`;
          if (!streamedChunkKeysRef.current.has(enteredChunkKey)) {
            streamedChunkKeysRef.current.add(enteredChunkKey);
            setStreamedChunkCount((prev) => prev + 1);
            triggerChunkStreamingPulse();
          }
          const dx = x - lastCodexEvalPosRef.current.x;
          const dz = z - lastCodexEvalPosRef.current.z;
          if (dx * dx + dz * dz >= 4) {
            lastCodexEvalPosRef.current = { x, z };
            const discovery = evaluateOpenWorldLoreDiscovery({
              currentState: loreCodexState,
              playerX: x,
              playerZ: z,
              monsters,
            });
            if (discovery.newlyDiscoveredEntries.length > 0) {
              setLoreCodexState(discovery.updatedState);
              const firstNew = discovery.newlyDiscoveredEntries[0];
              setToastMessage(
                `🧭 Lore Codex Auto-Populated: ${firstNew.icon} ${firstNew.title} (${firstNew.kind === 'biome' ? 'New Biome Visited' : 'New Monster Discovered'})!`
              );
            } else if (
              discovery.updatedState.lastVisitedBiomeId !== loreCodexState.lastVisitedBiomeId
            ) {
              setLoreCodexState(discovery.updatedState);
            }
          }
          setCultivation((prev) => {
            if (prev.karma && prev.karma.stationarySeconds > 0) {
              return {
                ...prev,
                karma: {
                  ...prev.karma,
                  stationarySeconds: 0,
                },
              };
            }
            return prev;
          });
        }}
        touchInput={touchVector}
        flightPermission={godFlightPermission}
        isFlying={isFlying && godFlightPermission.allowed}
        flightTargetAltitude={flightAltitude}
        onFlightAltitudeChange={(alt) => setFlightAltitude(alt)}
        onToggleFlight={handleToggleFlight}
        teleportPermission={godTeleportPermission}
        teleportCommand={teleportCommand}
        onForwardBlink={(facingRad) => handleForwardBlink(facingRad)}
        onShiftClickTeleport={(x, y, z) => handleTeleportToCoordinates(x, y, z)}
        fetchedBoundaryKeys={fetchedBoundaryKeys}
        onCameraYawChange={(yawRad) => {
          cameraYawRef.current = yawRad;
        }}
        isPaused={gameState === 'paused' || activeModal === 'cpp_core'}
        canSprint={actionCombat.stamina > 2}
        onSprintChange={(sprinting) => {
          isSprintingRef.current = sprinting;
        }}
        onCombatHotkey={handleActionCombatTrigger}
        onTogglePause={handleTogglePause}
        combatVfxCommand={combatVfxCommand}
        domainVisual={{
          active: actionCombat.domainActiveSec > 0,
          radiusMeters: activeDomainSpec.radiusMeters,
        }}
        zoneFogTintHex={(() => {
          if (
            cultivation.activeEcologicalZoneId &&
            cultivation.activeEcologicalZoneId !== 'zone_azure_mortal'
          ) {
            const eco = getEcologicalZoneById(cultivation.activeEcologicalZoneId);
            const parsed = Number.parseInt(eco.accentColor.replace('#', ''), 16);
            if (Number.isFinite(parsed)) return parsed;
          }
          return activeWorldZone.fogTintHex;
        })()}
        activePocketRealmId={cultivation.activePocketRealmId ?? null}
        tribulationVisualEvent={tribulationVisualEvent}
      />

      {/* Floating Notification Toast */}
      {toastMessage && (
        <div
          data-testid="app-toast-notification"
          className={`absolute top-4 left-1/2 -translate-x-1/2 ${activeModal ? 'z-[45]' : 'z-[60]'} px-5 py-2.5 rounded-2xl bg-slate-900/95 border-2 border-amber-500/60 shadow-2xl text-xs sm:text-sm font-semibold text-amber-200 animate-in fade-in slide-in-from-top-4 duration-200 max-w-lg text-center pointer-events-none`}
        >
          {toastMessage}
        </div>
      )}

      {/* Title Screen Overlay */}
      {gameState === 'title' && (
        <TitleScreen
          onStartGame={() => setGameState('playing')}
          onOpenCharacterCreation={() => setActiveModal('character')}
          onOpenDailyLogin={() => setActiveModal('daily_login')}
          canClaimDailyLogin={dailyLoginEvaluation.canClaimToday}
          onOpenDailyMissions={() => setActiveModal('daily_missions')}
          claimableDailyMissionsCount={claimableDailyMissionsCount}
          onOpenVipSubscription={() => setActiveModal('vip_subscription')}
          vipBadgeLabel={vipEvaluation.tierConfig.badgeLabel}
          canClaimVipStipend={vipEvaluation.canClaimDailyStipend}
          onOpenAdminConsole={() => setActiveModal('admin_console')}
          onOpenLoreHistory={() => setActiveModal('lore_history')}
          onOpenCosmologicalAdmin={() => setActiveModal('cosmological_admin')}
          onOpenGmail={() => setActiveModal('gmail')}
          onOpenEula={() => setActiveModal('eula')}
          onOpenMarketplace={() => setActiveModal('marketplace')}
          onOpenOrbitalPlanet={() => setActiveModal('orbital_planet')}
          authUserEmail={authUser?.email ?? null}
          authLoading={authLoading}
          isSyncingAccount={isSyncingAccount}
          authError={authError}
          onSignInGoogle={() => {
            void signInWithGoogle();
          }}
          onSignOutGoogle={() => {
            void signOutGoogle();
          }}
          onSyncAccount={() => {
            void handleSyncCloudAccount();
          }}
          onDismissAuthError={clearAuthError}
        />
      )}

      {/* HUD Layer (When playing & not in Zen Mode) */}
      {gameState === 'playing' && !isZenMode && (
        <GameHUD
          playerAppearance={playerAppearance}
          castleLevel={castleLevel}
          playerPower={playerPower}
          playerExp={playerExp}
          resources={resources}
          timeOfDayHours={timeOfDayHours}
          timeSpeedMultiplier={timeSpeedMultiplier}
          weather={weather}
          weatherRemainingSec={weatherRemainingSec}
          isMuted={isMuted}
          onToggleMute={() => setIsMuted(sound.toggleMute())}
          onCycleTimeSpeed={() => {
            const speeds = [1, 5, 20];
            const nextIdx = (speeds.indexOf(timeSpeedMultiplier) + 1) % speeds.length;
            setTimeSpeedMultiplier(speeds[nextIdx]);
          }}
          onOpenWeather={() => setActiveModal('weather')}
          cultivationRealmName={(() => {
            const realmDef = CULTIVATION_REALMS[cultivation.currentRealmIndex];
            if (!realmDef) return 'M01 Qi Sensing';
            const title = formatRealmTitle(realmDef, cultivation.nomenclaturePreset ?? 'bilingual');
            return `${realmDef.realmCode} ${title.primary}`;
          })()}
          cultivationLayer={cultivation.currentLayer}
          cultivationLifespanLabel={(() => {
            const evalLs = evaluateLifespanStatus(
              cultivation.currentRealmIndex,
              cultivation.lifespan,
              cultivation.specialtyPaths?.alchemy?.realmIndex ?? 0
            );
            const zone = getEcologicalZoneById(cultivation.activeEcologicalZoneId);
            return `${evalLs.riskLabel} · ${zone.name}`;
          })()}
          onOpenCultivation={() => setActiveModal('cultivation')}
          onOpenWorldAI={() => setActiveModal('world_ai')}
          onOpenCastle={() => setActiveModal('castle')}
          onOpenTroops={() => setActiveModal('troops')}
          onOpenCharacterCreation={() => setActiveModal('character')}
          onOpenHeroes={() => setActiveModal('hero')}
          onOpenClan={() => setActiveModal('clan')}
          onOpenWorldBoss={() => {
            setSelectedMonster(monsters[monsters.length - 1]); // Ender Titan World Boss
            setActiveModal('world_boss');
          }}
          onOpenResources={() => setActiveModal('resources')}
          onOpenLeaderboard={() => setActiveModal('leaderboard')}
          onOpenCppCore={() => setActiveModal('cpp_core')}
          onOpenAdminConsole={() => setActiveModal('admin_console')}
          onOpenLoreHistory={() => setActiveModal('lore_history')}
          onOpenCosmologicalAdmin={() => setActiveModal('cosmological_admin')}
          onOpenGmail={() => setActiveModal('gmail')}
          onOpenEula={() => setActiveModal('eula')}
          onOpenDailyLogin={() => setActiveModal('daily_login')}
          canClaimDailyLogin={dailyLoginEvaluation.canClaimToday}
          dailyStreakDays={dailyLoginEvaluation.currentStreak}
          veteranScrollsOwned={cultivation.veteranScrolls ?? 0}
          onOpenDailyMissions={() => setActiveModal('daily_missions')}
          claimableDailyMissionsCount={claimableDailyMissionsCount}
          dailyMissionsClaimedCount={dailyMissionsClaimedCount}
          dailyMissionsTotalCount={activeDailyMissionBoard.missions.length}
          onOpenVipSubscription={() => setActiveModal('vip_subscription')}
          vipBadgeLabel={vipEvaluation.tierConfig.badgeLabel}
          canClaimVipStipend={vipEvaluation.canClaimDailyStipend}
          vipLoyaltyLevel={vipEvaluation.vipLoyaltyLevel}
          graphicsQuality={graphicsQuality}
          onCycleGraphicsQuality={() => {
            const presets: Array<'ultra' | 'high' | 'balanced'> = ['ultra', 'high', 'balanced'];
            const next = presets[(presets.indexOf(graphicsQuality) + 1) % presets.length];
            setGraphicsQuality(next);
            const labels = {
              ultra:
                '✨ Graphics: NEXT-GEN ULTRA (4K BC7 Master Override + LOD 0 Hero Meshes + Hybrid Real-Time GI + Full Uber Shader)',
              high: '🎨 Graphics: HIGH (2K BC7 Master Override + LOD 0/1 Chain + Teyvat Stylized PBR + Soft Shadows)',
              balanced: '⚡ Graphics: BALANCED (60 FPS Direct Render Mode · 78K Poly)',
            };
            setToastMessage(labels[next]);
          }}
          targetPlatform={targetPlatform}
          onToggleTargetPlatform={() => {
            const nextPlatform = targetPlatform === 'pc_console' ? 'mobile' : 'pc_console';
            setTargetPlatform(nextPlatform);
            setToastMessage(
              nextPlatform === 'mobile'
                ? '📱 Platform Override: MOBILE (ASTC 1024px · LOD Bias +1 [Skips LOD 0] · Baked Lightmap · Small-Prop Shadow Culling · 640MB Base Build)'
                : '🖥️ Platform Override: PC / PS5 / Xbox (BC7 4K Master · LOD 0 Hero Meshes · Hybrid GI + Soft Shadows · Full Uber Shader)'
            );
          }}
          godmode={godmode}
          canFly={godFlightPermission.allowed}
          isFlying={isFlying && godFlightPermission.allowed}
          flightAltitude={flightAltitude}
          flightSpeedMultiplier={godFlightPermission.flightSpeedMultiplier}
          onToggleFlight={handleToggleFlight}
          onAdjustFlightAltitude={handleAdjustFlightAltitude}
          canTeleport={godTeleportPermission.allowed}
          onTeleportToWaypoint={handleTeleportToWaypoint}
          onForwardBlink={() => handleForwardBlink()}
          onTouchMove={(delta) => setTouchVector(delta)}
          onTouchEnd={() => setTouchVector({ x: 0, y: 0 })}
          onActionClick={handleHUDActionClick}
          playerX={hudPlayerCoords.x}
          playerZ={hudPlayerCoords.z}
          resourceNodes={resourceNodes}
          onSelectResourceNode={() => setActiveModal('resources')}
          boundaryStatus={currentBoundaryStatus}
          streamedChunkCount={streamedChunkCount}
          onFetchNewAreaData={handleFetchNewAreaData}
          isMarketplaceOpen={activeModal === 'marketplace'}
          onToggleMarketplace={() =>
            setActiveModal((prev) => (prev === 'marketplace' ? 'none' : 'marketplace'))
          }
          onOpenMarketplace={() =>
            setActiveModal((prev) => (prev === 'marketplace' ? 'none' : 'marketplace'))
          }
          activeZoneName={activeWorldZone.name}
          activeZoneSafe={activeWorldZone.safe}
          onOpenPause={() => setGameState('paused')}
          onOpenOrbitalPlanet={() => setActiveModal('orbital_planet')}
          onOpenUsbShield={() => setActiveModal('usb_shield')}
          isChargeSafeLocked={usbGuard.chargeSafeState.locked}
        />
      )}

      {/* Real-Time Action Combat Strip & Low-HP / Domain Screen Vignette */}
      {gameState === 'playing' && activeModal === 'none' && !isZenMode && (
        <ActionCombatOverlay
          combatState={actionCombat}
          zone={activeWorldZone}
          onTriggerAction={handleActionCombatTrigger}
          onOpenPause={() => setGameState('paused')}
          onToggleZenMode={() => setIsZenMode(true)}
          isAudioMuted={isMuted}
          onToggleAudioMute={() => setIsMuted(sound.toggleMute())}
          onOpenDungeonArena={() => {
            setDungeonArenaTab('raids');
            setActiveModal('dungeon_arena');
          }}
          onOpenSecretRealms={() => {
            setSecretRealmsTab('realms');
            setActiveModal('secret_realms_assembly');
          }}
          onOpenWeather={() => setActiveModal('weather')}
        />
      )}

      {/* Zen Mode Restore HUD Pill (No backdrop-filter over WebGL) */}
      {gameState === 'playing' && activeModal === 'none' && isZenMode && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40">
          <button
            type="button"
            data-testid="restore-hud-btn"
            onClick={() => setIsZenMode(false)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-950/92 hover:bg-slate-900 border border-amber-400/60 text-amber-200 text-xs font-mono font-bold shadow-2xl transition-colors cursor-pointer"
          >
            Show HUD [H]
          </button>
        </div>
      )}

      {/* Selected Open-World Spirit Leyline Beacon Action Card */}
      {gameState === 'playing' && activeModal === 'none' && selectedSpiritBeacon && (
        <div
          data-testid="spirit-beacon-card"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-40 w-[320px] sm:w-[380px] rounded-2xl bg-slate-950/95 border border-cyan-400/60 shadow-2xl p-4 space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-mono uppercase tracking-wider text-cyan-300 font-bold">
                Spirit Leyline Beacon · T{selectedSpiritBeacon.tier} ({selectedSpiritBeacon.sector})
              </div>
              <h3 className="text-base font-cinzel font-bold text-white mt-0.5">
                {selectedSpiritBeacon.name}
              </h3>
              <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                Owner: [{selectedSpiritBeacon.ownerAllianceTag}]{' '}
                {selectedSpiritBeacon.ownerCommanderName} · ({selectedSpiritBeacon.x},{' '}
                {selectedSpiritBeacon.z})
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedBeaconId(null)}
              aria-label="Close Spirit Beacon card"
              className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 cursor-pointer"
            >
              ✕
            </button>
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-amber-200">
            <span>Capture Spoils</span>
            <span>
              🌲+{selectedSpiritBeacon.rewardWoodWire} · 🔩+{selectedSpiritBeacon.rewardSteelWire} ·
              💎+{selectedSpiritBeacon.rewardDiamondsWire}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="beacon-card-capture-btn"
              disabled={beaconActionBusy}
              onClick={() => void handleCaptureSpiritBeacon(selectedSpiritBeacon.id)}
              className="min-h-[40px] px-3 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              {beaconActionBusy ? 'Capturing...' : 'Capture Beacon'}
            </button>
            <button
              type="button"
              data-testid="beacon-card-ping-btn"
              onClick={() =>
                void handleDeployTacticalPing({
                  kind: 'BEACON',
                  x: selectedSpiritBeacon.x,
                  z: selectedSpiritBeacon.z,
                  note: `Defend/Capture ${selectedSpiritBeacon.name}`,
                })
              }
              className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-cyan-200 text-xs font-bold transition-colors cursor-pointer"
            >
              Ping Sector
            </button>
          </div>
        </div>
      )}

      {/* Pause & Ascendant Arsenal Modal [Esc] */}
      {gameState === 'paused' && (
        <PauseMenuModal
          combatState={actionCombat}
          causalityState={causalityState}
          zone={activeWorldZone}
          onResume={() => setGameState('playing')}
          onReturnToTitle={() => {
            setActiveModal('none');
            setGameState('title');
          }}
          onSelectClass={handleSwitchActionClass}
          onPurchaseProvision={handlePurchaseFieldProvision}
        />
      )}

      {/* Open-World Chunk Streaming Loading Progress Bar */}
      {gameState === 'playing' && activeModal === 'none' && !isZenMode && (
        <div
          data-testid="world-chunk-progress-container"
          className="fixed bottom-[76px] sm:bottom-[86px] left-1/2 -translate-x-1/2 z-30 w-[184px] sm:w-72 pointer-events-none"
        >
          <div className="pointer-events-auto rounded-xl bg-slate-950/92 border border-slate-700/80 shadow-xl px-2.5 sm:px-3 py-1.5 space-y-1">
            <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-mono">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    isStreamingWorldChunks
                      ? 'bg-amber-400'
                      : worldMapStreamingProgress.isComplete
                        ? 'bg-emerald-400'
                        : currentBoundaryStatus.isNearChunkEdge
                          ? 'bg-amber-400'
                          : 'bg-sky-400'
                  }`}
                />
                <span
                  data-testid="world-chunk-progress-label"
                  className="text-slate-200 font-semibold truncate"
                >
                  {worldMapStreamingProgress.statusLabel}
                </span>
                <span className="text-slate-500 hidden sm:inline shrink-0">
                  C({currentBoundaryStatus.chunkX},{currentBoundaryStatus.chunkZ})
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span data-testid="world-chunk-progress-count" className="text-slate-300">
                  {worldMapStreamingProgress.clampedStreamedChunks}/
                  {worldMapStreamingProgress.totalExpectedChunks}
                  {worldMapStreamingProgress.isExpandedBeyondRegion
                    ? ` (+${worldMapStreamingProgress.expandedExtraChunks})`
                    : ''}
                </span>
                <span
                  data-testid="world-chunk-progress-percent"
                  className={`font-bold ${
                    worldMapStreamingProgress.isComplete
                      ? 'text-emerald-300'
                      : isStreamingWorldChunks || currentBoundaryStatus.isNearChunkEdge
                        ? 'text-amber-300'
                        : 'text-sky-300'
                  }`}
                >
                  {worldMapStreamingProgress.progressPercent}%
                </span>
              </div>
            </div>

            <div
              role="progressbar"
              data-testid="world-chunk-progress-bar"
              aria-label="Open-world map chunk streaming progress"
              aria-valuemin={0}
              aria-valuemax={worldMapStreamingProgress.totalExpectedChunks}
              aria-valuenow={worldMapStreamingProgress.clampedStreamedChunks}
              aria-valuetext={`${worldMapStreamingProgress.clampedStreamedChunks} of ${worldMapStreamingProgress.totalExpectedChunks} chunks streamed (${worldMapStreamingProgress.progressPercent}%)`}
              className="h-1.5 w-full rounded-full bg-slate-800/95 border border-slate-700/60 overflow-hidden"
            >
              <div
                data-testid="world-chunk-progress-fill"
                className={`h-full rounded-full transition-all duration-300 ${
                  worldMapStreamingProgress.isComplete
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-300'
                    : isStreamingWorldChunks || currentBoundaryStatus.isNearChunkEdge
                      ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-300'
                      : 'bg-gradient-to-r from-sky-500 via-cyan-400 to-emerald-400'
                }`}
                style={{ width: `${worldMapStreamingProgress.progressPercent}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Toggleable Admin 256×256 Voxel Chunk Grid Debug Overlay (streamedChunkKeysRef) */}
      {gameState === 'playing' && activeModal === 'none' && showChunkDebugOverlay && (
        <ChunkGridDebugOverlay
          variant="overlay"
          streamedChunkKeys={Array.from(streamedChunkKeysRef.current)}
          streamedChunkCount={streamedChunkCount}
          playerWorldX={hudPlayerCoords.x}
          playerWorldZ={hudPlayerCoords.z}
          targetChunkKey={currentBoundaryStatus.targetChunkKey}
          isNearChunkEdge={currentBoundaryStatus.isNearChunkEdge}
          onClose={() => setShowChunkDebugOverlay(false)}
        />
      )}

      {/* Modals */}
      <Suspense fallback={null}>
        {activeModal === 'castle' && (
          <CastleModal
            castleLevel={castleLevel}
            resources={resources}
            vipDiscountPct={vipEvaluation.tierConfig.perks.castleUpgradeDiscountPct}
            vipRallyBonusPct={vipEvaluation.tierConfig.perks.rallyCapacityBonusPct}
            vipBadgeLabel={vipEvaluation.tierConfig.badgeLabel}
            onUpgradeCastle={handleUpgradeCastle}
            onOpenMarketplace={() => setActiveModal('marketplace')}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'marketplace' && (
          <MarketplaceModal
            resources={resources}
            npcs={npcs}
            isGodImmune={godImmunity.immuneToAllThings}
            activeAccountEmail={activeAccountEmail}
            playerName={playerAppearance.name}
            veteranScrollsOwned={cultivation.veteranScrolls ?? 0}
            spiritStonesOwned={cultivation.spiritStones ?? 0n}
            onExecuteNPCTrade={handleExecuteNPCTrade}
            onExecuteBulkExchange={handleExecuteBulkExchange}
            onPurchaseCurioItem={handlePurchaseCurioItem}
            onExecuteP2PTrade={handleExecuteP2PTrade}
            onExecuteArbitrageTrade={handleExecuteArbitrageTrade}
            onNotifyToast={(msg) => setToastMessage(msg)}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'troops' && (
          <TroopBarracksModal
            troops={troops}
            resources={resources}
            castleLevel={castleLevel}
            maxCapacity={maxTroopCapacity}
            vipSpeedBonusPct={vipEvaluation.tierConfig.perks.gatherSpeedBonusPct}
            vipState={vipState}
            vipEffectiveDateKey={vipEffectiveDateKey}
            zeroResourceCost={godImmunity.immuneToAllThings}
            onOpenVipSubscription={() => setActiveModal('vip_subscription')}
            onTrainTroops={handleTrainTroops}
            onPromoteTroops={handlePromoteTroops}
            onMarchCohortToBattlefield={handleMarchCohortToBattlefield}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'character' && (
          <CharacterCreationModal
            currentAppearance={playerAppearance}
            activeAccountEmail={activeAccountEmail}
            onSaveAppearance={(app) => {
              setPlayerAppearance(app);
              const spec = getSpeciesSpec(app.species);
              setToastMessage(
                `${spec.icon} Lord Avatar Locked: [${app.clanTag}] ${app.name} (${spec.name})`
              );
            }}
            onRequestSpeciesPermissionTicket={(requestedSpecies) => {
              const spec = getSpeciesSpec(requestedSpecies);
              const res = createContactTicket({
                tickets: supportTickets,
                category: 'administration',
                senderName: playerAppearance.name,
                senderEmail: activeAccountEmail,
                subject: `[SPECIES REBIRTH] Request to switch to ${spec.name}`,
                message: `Lord ${playerAppearance.name} requests Admin Permission (${PRIMARY_ADMIN_EMAIL}) to switch species from ${getSpeciesSpec(playerAppearance.species).name} to ${spec.name} (${spec.chineseName}).`,
                priority: 'high',
              });
              if (res.success) {
                setSupportTickets(res.updatedTickets);
                setToastMessage(
                  `📩 Species Rebirth Permission Request sent to Admin (${PRIMARY_ADMIN_EMAIL})`
                );
              }
            }}
            onOpenAdminConsole={() => setActiveModal('admin_console')}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'hero' && (
          <HeroModal
            heroes={heroes}
            playerExp={playerExp}
            diamonds={resources.diamond}
            heroPity={heroPity}
            summonFeedback={summonFeedback}
            onLevelUpHero={handleLevelUpHero}
            onRecruitHero={handleRecruitHero}
            onSummonHeroes={handleSummonHeroes}
            onAscendHero={handleAscendHero}
            onSelectHeroSkin={handleSelectHeroSkin}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'clan' && (
          <ClanModal
            clan={clan}
            members={clanMembers}
            worldClans={clanLeaderboard}
            diplomacy={clanDiplomacy}
            resources={resources}
            clanCoins={clanCoins}
            playerPower={playerPower}
            chatMessages={clanChat}
            onDonate={handleClanDonate}
            onBuyStoreItem={handleBuyClanStore}
            onSendChatMessage={handleSendClanChat}
            onActivateBuff={handleActivateClanBuff}
            onAssaultOutpost={handleAssaultOutpost}
            onAttackCoopBoss={handleAttackCoopBoss}
            onClaimCoopChest={handleClaimCoopChest}
            onUpdateEmblem={handleUpdateClanEmblem}
            onCreateNewClan={handleCreateNewClan}
            onPromoteMember={handlePromoteMember}
            onDemoteMember={handleDemoteMember}
            onKickMember={handleKickMember}
            onWithdrawVaultRations={handleWithdrawVaultRations}
            onSendDiplomaticProposal={handleSendDiplomaticProposal}
            onRespondDiplomaticProposal={handleRespondDiplomaticProposal}
            onDeclareClanWar={handleDeclareClanWar}
            onDissolveDiplomaticPact={handleDissolveDiplomaticPact}
            sectState={sectState}
            playerHighestRealmIndex={Math.max(
              ...CULTIVATION_PATH_LIST.map((p) => cultivation.paths[p]?.realmIndex ?? 0)
            )}
            playerSpiritStones={cultivation.spiritStones ?? 0n}
            onUpdateSectState={(next, delta) => {
              setSectState(next);
              if (delta.spiritStonesDelta || delta.materialsDelta || delta.dualSessionCompleted) {
                setCultivation((prev) => {
                  const curCrafting = prev.crafting ?? createInitialCraftingState();
                  const nextStones = (prev.spiritStones ?? 0n) + (delta.spiritStonesDelta ?? 0n);
                  return {
                    ...prev,
                    spiritStones: nextStones < 0n ? 0n : nextStones,
                    secludedYears: prev.secludedYears + (delta.dualSessionCompleted ? 5 : 0),
                    crafting: delta.materialsDelta
                      ? {
                          ...curCrafting,
                          materials: {
                            spiritHerbs: Math.min(
                              999,
                              curCrafting.materials.spiritHerbs + delta.materialsDelta.spiritHerbs
                            ),
                            beastCores: Math.min(
                              999,
                              curCrafting.materials.beastCores + delta.materialsDelta.beastCores
                            ),
                            astralOres: Math.min(
                              999,
                              curCrafting.materials.astralOres + delta.materialsDelta.astralOres
                            ),
                          },
                        }
                      : curCrafting,
                  };
                });
              }
              if (delta.feedbackMessage) {
                setToastMessage(`🏛️ ${delta.feedbackMessage}`);
              }
            }}
            onSyncSectActionToServer={handleSyncSectActionToServer}
            guildWar={guildWarState}
            tournament={tournamentState}
            onCaptureSpiritBeacon={handleCaptureSpiritBeacon}
            onDeployTacticalPing={handleDeployTacticalPing}
            onEnactDiplomacyTreaty={handleEnactDiplomacyTreaty}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'world_boss' && (
          <WorldBossRallyModal
            monster={selectedMonster}
            troops={troops}
            castleLevel={castleLevel}
            heroes={heroes}
            weather={weather}
            vipRallyBonusPct={vipEvaluation.tierConfig.perks.rallyCapacityBonusPct}
            allianceTag={clan.tag}
            onLaunchAuthoritativeRally={handleLaunchAuthoritativeRally}
            onDeployTacticalPing={(kind, note) =>
              handleDeployTacticalPing({
                kind,
                x: selectedMonster.x,
                z: selectedMonster.z,
                note,
              })
            }
            onVictoryLoot={handleVictoryLoot}
            onCasualties={handleCasualties}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'resources' && (
          <ResourceGatherModal
            nodes={resourceNodes}
            weather={weather}
            maxGatherMarches={1 + vipEvaluation.tierConfig.perks.extraMarchQueues}
            vipBadgeLabel={vipEvaluation.tierConfig.badgeLabel}
            nodeRespawnIsoById={nodeRespawnIsoById}
            onOpenVipSubscription={() => setActiveModal('vip_subscription')}
            onDispatchGather={handleDispatchGather}
            onHarvestCollect={handleHarvestCollect}
            onFocusNode={handleFocusNode}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'weather' && (
          <WeatherModal
            currentWeather={weather}
            durationRemainingSec={weatherRemainingSec}
            onCycleWeather={() => {
              const next = getNextWeather(weather);
              setWeather(next);
              setWeatherRemainingSec(60);
              const conf = WEATHER_CONFIGS[next];
              setToastMessage(
                `${conf.icon} Weather ritual invoked: ${conf.name}! ${conf.combatFlavorText}`
              );
            }}
            onSetWeather={(w) => {
              setWeather(w);
              setWeatherRemainingSec(60);
              const conf = WEATHER_CONFIGS[w];
              setToastMessage(
                `${conf.icon} Weather altered to ${conf.name}! ${conf.combatFlavorText}`
              );
            }}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'leaderboard' && (
          <LeaderboardModal
            entries={mergedLeaderboardEntries}
            clanEntries={clanLeaderboard}
            playerPower={playerPower}
            playerCastleLevel={castleLevel}
            globalSyncStatus={leaderboardSyncStatus}
            lastSyncedAtIso={lastLeaderboardSyncIso}
            onRefreshLeaderboard={() => void fetchGlobalLeaderboard()}
            onSyncPlayerRank={() => void handleSyncPlayerRank()}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'cpp_core' && (
          <CppArchitectureModal
            targetPlatform={targetPlatform}
            graphicsQuality={graphicsQuality}
            hdPackMounted={hdPackMounted}
            hdr10Preset={hdr10Preset}
            liveWsTelemetry={liveWsTelemetry}
            onChangeHdr10Preset={(preset) => {
              setHdr10Preset(preset);
              setToastMessage(
                preset === 'hdr10_plus_4000'
                  ? '🌈 Display Pipeline: HDR10+ Dynamic Tone Mapping (4,000 nits PQ headroom) active.'
                  : preset === 'hdr10_1000'
                    ? '🌈 Display Pipeline: HDR10 Standard (1,000 nits ACES Filmic) active.'
                    : '🖥️ Display Pipeline: SDR sRGB (100 nits baseline) active.'
              );
            }}
            onChangeTargetPlatform={(plat) => {
              setTargetPlatform(plat);
              setToastMessage(
                plat === 'mobile'
                  ? '📱 Platform Override: MOBILE (ASTC Compression · LOD Bias +1 [Skips LOD 0] · Baked Lightmap · Small-Prop Shadow Culling)'
                  : '🖥️ Platform Override: PC / PS5 / Xbox (BC7 4K Master · LOD 0 Hero Meshes · Hybrid GI · Full Uber Shader)'
              );
            }}
            onChangeGraphicsQuality={(q) => setGraphicsQuality(q)}
            onToggleHdPackMounted={() => {
              const nextHd = !hdPackMounted;
              setHdPackMounted(nextHd);
              setToastMessage(
                nextHd
                  ? '📦 Addressable Bundle: Mounted HighDefinition_4K_LOD0_Pack (+3.85 GB) for Mobile!'
                  : '📦 Addressable Bundle: Unmounted HighDefinition Pack — Reverted to 640 MB Base Mobile Build!'
              );
            }}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'admin_console' && (
          <AdminConsoleModal
            godmode={godmode}
            onToggleGodmode={() => setGodmode(!godmode)}
            castleLevel={castleLevel}
            onSetCastleLevel={(lvl) => setCastleLevel(lvl)}
            onGrantResources={(res) => setResources((prev) => ({ ...prev, ...res }))}
            onSpawnTroops={(type, tier, amt) => {
              const key = `${type}_t${tier}`;
              setTroops((prev) => ({ ...prev, [key]: (prev[key] || 0n) + amt }));
            }}
            timeSpeedMultiplier={timeSpeedMultiplier}
            onSetTimeSpeed={(spd) => setTimeSpeedMultiplier(spd)}
            isTimeFrozen={isTimeFrozen}
            onToggleTimeFreeze={() => setIsTimeFrozen(!isTimeFrozen)}
            onTriggerRivalRaid={() => {
              setToastMessage(
                '⚠️ [Territory Defense] Rival Lord Chronos vanguard repelled by your fortified citadel!'
              );
            }}
            currentWeather={weather}
            onSetWeather={(w) => {
              setWeather(w);
              setWeatherRemainingSec(60);
            }}
            activeAccountEmail={activeAccountEmail}
            onChangeAccountEmail={(email) => {
              setActiveAccountEmail(email);
              const isRoot = isPrimaryAdminAccount(email);
              setGodmode(isRoot);
              if (!isRoot) {
                setIsFlying(false);
              }
              setToastMessage(
                isRoot
                  ? `👑 Active Session Bound to Root Creator (${email}) · Godmode Immunity & Sovereign Flight: ACTIVE`
                  : `🛡️ Active Session Bound to: ${email} · Creator Godmode & Flight Disabled`
              );
            }}
            moderatedPlayers={moderatedPlayers}
            onUpdateModeratedPlayers={(updated) => setModeratedPlayers(updated)}
            supportTickets={supportTickets}
            onUpdateSupportTickets={(updated) => setSupportTickets(updated)}
            onBroadcastSystemMessage={(msg, tag) => {
              handleSendClanChat(msg, true, tag);
              setToastMessage(`📢 ${msg}`);
            }}
            playerAppearance={playerAppearance}
            onUpdatePlayerAppearance={(updated) => {
              setPlayerAppearance(updated);
              const spec = getSpeciesSpec(updated.species);
              setToastMessage(
                `⚖️ [Admin Species Governance] ${spec.icon} ${spec.name} · Switch Approved: ${updated.adminSpeciesSwitchApproved ? 'YES' : 'NO'}`
              );
            }}
            omniverseRoster={omniverseRoster}
            onExecuteOmniverseCommand={handleExecuteOmniverseCommand}
            onExecuteWhitePageDecree={handleExecuteWhitePageDecree}
            onOpenOmniverseDirector={() => {
              setWorldAiInitialTab('omniverse');
              setActiveModal('world_ai');
            }}
            onOpenCosmologicalAdmin={() => setActiveModal('cosmological_admin')}
            godImmunity={godImmunity}
            onActivateMaxGodCharacter={handleActivateMaxGodCharacter}
            flightPermission={godFlightPermission}
            isFlying={isFlying && godFlightPermission.allowed}
            flightAltitude={flightAltitude}
            onToggleFlight={handleToggleFlight}
            onSetFlightAltitude={handleSetFlightAltitude}
            teleportPermission={godTeleportPermission}
            onTeleportToWaypoint={handleTeleportToWaypoint}
            onTeleportToCoordinates={handleTeleportToCoordinates}
            onForwardBlink={() => handleForwardBlink()}
            showChunkDebugOverlay={showChunkDebugOverlay}
            onToggleChunkDebugOverlay={() => setShowChunkDebugOverlay((prev) => !prev)}
            streamedChunkKeys={Array.from(streamedChunkKeysRef.current)}
            streamedChunkCount={streamedChunkCount}
            playerWorldX={hudPlayerCoords.x}
            playerWorldZ={hudPlayerCoords.z}
            targetChunkKey={currentBoundaryStatus.targetChunkKey}
            isNearChunkEdge={currentBoundaryStatus.isNearChunkEdge}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'cultivation' && (
          <CultivationModal
            cultivation={cultivation}
            resources={resources}
            playerPower={playerPower}
            weather={weather}
            clanBuffActive={clan.activeBuffs.length > 0}
            vipState={vipState}
            vipEffectiveDateKey={vipEffectiveDateKey}
            onOpenVipSubscription={() => setActiveModal('vip_subscription')}
            onMeditate={handleMeditateQi}
            onBreakthrough={handleCultivationBreakthrough}
            onCraftPill={handleCraftPill}
            onConsumePill={handleConsumePill}
            onSurviveTribulation={handleSurviveTribulation}
            onChangeRoot={handleChangeRoot}
            onEquipManual={handleEquipManual}
            onUpgradeManual={handleUpgradeManual}
            onDiscoverManual={handleDiscoverManual}
            onUnlockManualDirect={handleUnlockManualDirect}
            onUpdateCultivation={setCultivation}
            onSyncCraftToServer={handleSyncCraftToServer}
            onTriggerTribulationVfx={handleTriggerTribulationVfx}
            isGodImmune={godImmunity.immuneToAllThings}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'world_ai' && (
          <WorldAIDirectorModal
            npcs={npcs}
            monsters={monsters}
            resourceNodes={resourceNodes}
            resources={resources}
            weather={weather}
            timeOfDayHours={timeOfDayHours}
            aiLogs={aiLogs}
            omniverseRoster={omniverseRoster}
            activeAccountEmail={activeAccountEmail}
            initialTab={worldAiInitialTab}
            initialSelectedNpcId={selectedNpcId}
            onSetNPCDirective={handleSetNPCDirective}
            onClaimNPCStash={handleClaimNPCStash}
            onClaimNPCQuest={handleClaimNPCQuest}
            onExecuteNPCTrade={handleExecuteNPCTrade}
            onSpawnScaledMonster={handleSpawnScaledMonster}
            onEngageMonster={(m) => {
              setSelectedMonster(m);
              setActiveModal('world_boss');
            }}
            onStepWorldAI={handleStepWorldAI}
            onExecuteOmniverseCommand={handleExecuteOmniverseCommand}
            onExecuteWhitePageDecree={handleExecuteWhitePageDecree}
            onOpenAdminConsole={() => setActiveModal('admin_console')}
            cosmologicalTree={cosmologicalTree}
            onUpdateCosmologicalTree={(nextTree) => setCosmologicalTree(nextTree)}
            onOpenCosmologicalAdmin={() => setActiveModal('cosmological_admin')}
            onClose={() => {
              setWorldAiInitialTab('npcs');
              setActiveModal('none');
            }}
          />
        )}

        {activeModal === 'daily_login' && (
          <DailyLoginModal
            evaluation={dailyLoginEvaluation}
            schedule={dailyRewardSchedule}
            castleLevel={castleLevel}
            cultivation={cultivation}
            onClaimToday={handleClaimDailyLoginReward}
            onAdvanceSimulatedDay={handleAdvanceSimulatedDay}
            onComprehendVeteranScroll={handleComprehendVeteranScroll}
            onOpenCultivationModal={() => setActiveModal('cultivation')}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'daily_missions' && (
          <DailyMissionModal
            board={activeDailyMissionBoard}
            resources={resources}
            cultivation={cultivation}
            bypassRerollCost={godImmunity.immuneToAllThings}
            onAdvanceMission={handleAdvanceDailyMission}
            onClaimMission={handleClaimDailyMission}
            onClaimMilestone={handleClaimDailyMissionMilestone}
            onClaimAllReady={handleClaimAllDailyMissions}
            onRefreshBoard={handleRefreshDailyMissionBoard}
            onAdvanceSimulatedDay={handleAdvanceSimulatedDay}
            onNavigateToModal={handleNavigateFromDailyMission}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'vip_subscription' && (
          <VipSubscriptionModal
            vipState={vipState}
            evaluation={vipEvaluation}
            playerDiamonds={resources.diamond}
            onActivateTier={handleActivateVipTier}
            onClaimDailyStipend={handleClaimVipStipend}
            onAdvanceSimulatedVipDay={handleAdvanceSimulatedVipDay}
            onToggleAutoRenew={handleToggleVipAutoRenew}
            onCancelSubscription={handleCancelVipSubscription}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'lore_history' && (
          <LoreHistoryModal
            comprehendedEpochIds={comprehendedEpochIds}
            onComprehendEpoch={handleComprehendLoreEpoch}
            loreCodexState={loreCodexState}
            monsters={monsters}
            onScoutDiscoverCodexEntry={handleScoutDiscoverCodexEntry}
            onClaimCodexBounty={handleClaimCodexBounty}
            onOpenOmniverseMatrix={() => {
              setWorldAiInitialTab('omniverse');
              setActiveModal('world_ai');
            }}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'cosmological_admin' && (
          <CosmologicalAdminModal
            cosmologicalTree={cosmologicalTree}
            onUpdateCosmologicalTree={(nextTree) => setCosmologicalTree(nextTree)}
            omniverseRoster={omniverseRoster}
            activeAccountEmail={activeAccountEmail}
            onNotify={(msg) => setToastMessage(msg)}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'gmail' && (
          <GmailModal
            commanderName={playerAppearance.name || 'Sovereign Vanguard'}
            castleLevel={castleLevel}
            allianceTag={clan.tag || 'SOL'}
            activeAccountEmail={activeAccountEmail}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'eula' && (
          <EulaModal
            eulaState={eulaState}
            activeAccountEmail={activeAccountEmail}
            onAcceptEula={handleAcceptEula}
            onRevokeEula={handleRevokeEula}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'orbital_planet' && (
          <OrbitalPlanetOverlay
            onClose={() => setActiveModal('none')}
            onLandOnSurface={(band) => {
              setActiveModal('none');
              setGameState('playing');
              handlePlanetarySurfaceDrop(band.spawnCoords.x, band.spawnCoords.z, band.realmTitle);
            }}
          />
        )}

        {activeModal === 'usb_shield' && (
          <UsbSecurityShieldModal
            chargeSafeState={usbGuard.chargeSafeState}
            autoLockEnabled={usbGuard.autoLockEnabled}
            onToggleAutoLock={usbGuard.setAutoLockEnabled}
            alerts={usbGuard.alerts}
            onClearAlerts={usbGuard.clearAlerts}
            serverPolicyHeader={usbGuard.serverPolicyHeader}
            hardwareProbe={usbGuard.hardwareProbe}
            batteryTelemetry={usbGuard.batteryTelemetry}
            isSyncing={usbGuard.isSyncing}
            lastError={usbGuard.lastError}
            drills={usbGuard.drills}
            onEnableLock={() => usbGuard.enableChargeSafeLock()}
            onUnlock={() => usbGuard.unlockChargeSafeLock()}
            onEmergencyRevoke={() => usbGuard.triggerEmergencyRevoke()}
            onRunBadUsbDrill={usbGuard.runBadUsbBurstDrill}
            onRunPowerFlapDrill={usbGuard.runPowerFlapDrill}
            onRunServerLockDrill={usbGuard.runServerLockEnforcementDrill}
            onRunAllDrills={usbGuard.runAllDrills}
            onRefresh={usbGuard.refreshStatus}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'dungeon_arena' && (
          <DungeonArenaModal
            initialTab={dungeonArenaTab}
            initialDungeonId={selectedDungeonId}
            arenaState={arenaState}
            allianceTag={clan.tag || 'SOL'}
            availableTroopsWire={totalTroopsCommittedWire}
            busy={arenaActionBusy}
            onRefresh={handleRefreshArenaAndTournament}
            onLaunchDungeonRaid={handleLaunchDungeonRaid}
            onLaunchArenaDuel={handleLaunchArenaDuel}
            onClose={() => setActiveModal('none')}
          />
        )}

        {activeModal === 'secret_realms_assembly' && (
          <SecretRealmsAssemblyModal
            initialTab={secretRealmsTab}
            initialRealmId={selectedSecretRealmId}
            secretRealmsState={secretRealmsState}
            auctionListings={auctionListings}
            assemblyState={assemblyState}
            allianceTag={clan.tag || 'SOL'}
            availableTroopsWire={totalTroopsCommittedWire}
            busy={sraActionBusy}
            onRefresh={() => void handleRefreshSecretRealmsAndAssembly()}
            onLaunchDelve={handleLaunchSecretRealmDelve}
            onCreateListing={handleCreateAuctionListing}
            onBuyoutListing={handleBuyoutAuctionListing}
            onContributeAssembly={handleContributeAssembly}
            onClose={() => setActiveModal('none')}
          />
        )}
      </Suspense>
    </div>
  );
}
