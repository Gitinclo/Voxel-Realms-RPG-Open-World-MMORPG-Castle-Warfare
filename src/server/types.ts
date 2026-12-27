/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Request, Response } from 'express';
import type { Duplex } from 'node:stream';
import type {
  AdminPermissions,
  ModeratedPlayerRecord,
  SecurityAuditEntry,
  ServerSessionInfo,
  SupportTicket,
} from '../game/adminModeration';
import type {
  AuthoritativeSiegeSectorState,
  MultiRegionClusterId,
  PersistedRealmPlayerSnapshot,
  SiegeNetEnvelope,
  TerritorySectorCode,
} from '../game/siegeNetProtocol';
import type { CommanderEconomyAccount } from '../game/economyLedger';
import type { EnvelopeKeyRing } from '../game/cryptoEnvelope';
import type { PersistedVipSubscriptionState } from '../game/vipSubscription';
import type { HeroPityState, ServerLeaderboardEntry } from '../game/progressionSystem';
import type { CommanderChargeSafeState } from '../game/usbJuiceJackGuard';
import type { HeroRarity, TroopType } from '../types/game';
import type {
  BruteForceLockoutGuard,
  SlidingWindowRateLimiter,
  TickLatencyTracker,
} from '../game/serverHardening';
import type { AtomicRealmPersistence } from '../game/serverPersistence';
import type { AntiCheatGuard } from '../game/antiCheat';
import type { ServerRuntimeSecurityConfig } from '../game/serverAuth';
import type { ServerCoordinationStore } from './coordinationStore';
import type { AuthoritativeEconomyService } from './economyService';
import type { SectHierarchyState } from '../game/sectHierarchySystem';
import type { PersistedGuildWarState } from '../game/guildWarSystem';
import type { PersistedDungeonArenaState } from '../game/dungeonArenaSystem';
import type { PersistedSecretRealmAuctionState } from '../game/secretRealmsAuctionSystem';

export interface PersistedHeroRecord {
  id: string;
  name: string;
  title: string;
  rarity: HeroRarity;
  level: number;
  star: number;
  powerWire: string;
  avatarIcon: string;
  troopSpecialty: TroopType;
  statBonus: {
    attackBonusPct: number;
    defenseBonusPct: number;
    hpBonusPct: number;
    rallyBonusPct: number;
  };
  skillName: string;
  skillDesc: string;
}

export interface PersistedResourceNodeState {
  remainingCapacityWire: string;
  respawnAtIso: string | null;
}

export interface PersistedCraftingProgressState {
  materials: {
    spiritHerbs: number;
    beastCores: number;
    astralOres: number;
  };
  totalCraftsCompleted: number;
  processedIdempotencyKeys?: string[];
}

export interface PersistedSectProgressState extends SectHierarchyState {
  processedIdempotencyKeys?: string[];
}

export interface ServerDecreeRecord {
  id: string;
  authorEmail: string;
  authorRole: string;
  message: string;
  createdAtIso: string;
}

export interface PersistedMultiRegionStore {
  primaryClusterId: MultiRegionClusterId;
  activeSector: TerritorySectorCode;
  lastDiskFlushIso: string;
  sectors: Record<TerritorySectorCode, AuthoritativeSiegeSectorState>;
  commanders: Record<string, PersistedRealmPlayerSnapshot>;
  moderatedPlayers: ModeratedPlayerRecord[];
  supportTickets: SupportTicket[];
  securityAuditLog: SecurityAuditEntry[];
  activeDecrees: ServerDecreeRecord[];
  speciesSwitchGlobalApproved: boolean;
  economyAccounts?: Record<string, CommanderEconomyAccount>;
  vipSubscriptions?: Record<string, PersistedVipSubscriptionState>;
  heroPityByCommander?: Record<string, HeroPityState>;
  heroesByCommander?: Record<string, PersistedHeroRecord[]>;
  resourceNodeStateByCommander?: Record<string, Record<string, PersistedResourceNodeState>>;
  leaderboardEntries?: Record<string, ServerLeaderboardEntry>;
  chargeSafeLocks?: Record<string, CommanderChargeSafeState>;
  craftingStatesByCommander?: Record<string, PersistedCraftingProgressState>;
  sectStatesByCommander?: Record<string, PersistedSectProgressState>;
  guildWarState?: PersistedGuildWarState;
  dungeonArenaState?: PersistedDungeonArenaState;
  secretRealmAuctionState?: PersistedSecretRealmAuctionState;
}

export interface ConnectedSiegePeer {
  id: string;
  ip: string;
  socket: Duplex;
  subscribedSector: TerritorySectorCode;
  connectedAtIso: string;
  session: ServerSessionInfo | null;
  rxBuffer: Buffer;
  msgLimiter: SlidingWindowRateLimiter;
  rateViolations: number;
  lastClientSeq: number;
  lastActivityAtMs: number;
  awaitingPong: boolean;
}

export interface OpsCounters {
  startedAtIso: string;
  httpRequestsTotal: number;
  rateLimitBlocks: number;
  csrfBlocks: number;
  prototypePollutionBlocks: number;
  wsConnectionsAccepted: number;
  wsConnectionsRejected: number;
  wsFramesRejected: number;
  wsRateLimitDisconnects: number;
  wsSlowConsumerDisconnects: number;
  antiCheatRejections: number;
  antiCheatSanitizedWrites: number;
  antiCheatStrikeLockouts: number;
  chargeSafeBlocks: number;
  coordinationErrors: number;
}

export interface ServerContext {
  port: number;
  trustProxy: boolean | number | string | string[];
  securityConfig: ServerRuntimeSecurityConfig;
  vipWebhookSecret: string | null;
  metricsToken: string | null;
  encryptionKeyRing: EnvelopeKeyRing | null;
  store: PersistedMultiRegionStore;
  persistence: AtomicRealmPersistence<PersistedMultiRegionStore>;
  peers: Map<string, ConnectedSiegePeer>;
  apiWriteLimiter: SlidingWindowRateLimiter;
  loginLockoutGuard: BruteForceLockoutGuard;
  tickLatencyTracker: TickLatencyTracker;
  antiCheatGuard: AntiCheatGuard;
  coordinationStore: ServerCoordinationStore;
  economyService: AuthoritativeEconomyService;
  opsCounters: OpsCounters;
  isShuttingDown: () => boolean;
  checkPostgresHealth: () => Promise<{ configured: boolean; healthy: boolean }>;
  persistStoreToDisk: (targetStore: PersistedMultiRegionStore) => void;
  appendAuditEntry: (entry: SecurityAuditEntry) => void;
  resolveRequestSession: (req: Request) => ServerSessionInfo | null;
  requireAuthenticatedSession: (req: Request, res: Response) => ServerSessionInfo | null;
  requireStaffPermission: (
    req: Request,
    res: Response,
    permission: keyof AdminPermissions
  ) => ServerSessionInfo | null;
  requireChargeSafeUnlocked: (req: Request, res: Response, commanderId: string) => boolean;
  withCommanderLock: <T>(commanderId: string, fn: () => Promise<T>) => Promise<T>;
  getOrCreateEconomyAccount: (commanderId: string) => CommanderEconomyAccount;
  broadcastToSector: <TPayload>(
    sector: TerritorySectorCode,
    envelope: SiegeNetEnvelope<TPayload>
  ) => void;
  broadcastSectorPresence: (sector: TerritorySectorCode) => void;
}
