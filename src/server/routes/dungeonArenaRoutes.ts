/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Express } from 'express';
import {
  ALLOWED_DIPLOMACY_TREATY_KINDS,
  ALLOWED_PVP_ARENA_MODES,
  ALLOWED_PVP_OPPONENT_TIERS,
  CANONICAL_BIOME_DUNGEONS,
  DUNGEON_RAID_COOLDOWN_MS,
  MAX_ARENA_IDEMPOTENCY_KEYS,
  MAX_ARENA_MATCHES,
  MAX_RAID_HISTORY,
  PVP_ARENA_COOLDOWN_MS,
  PVP_ARENA_LANDMARK,
  type DiplomacyTreatyKind,
  type PersistedDungeonArenaState,
  type PvpArenaMode,
  type PvpOpponentTier,
  applyAllianceDiplomacyTreaty,
  buildSeasonalTournamentSnapshot,
  createInitialDungeonArenaState,
  getDungeonById,
  normalizePartySize,
  resolveBiomeDungeonRaid,
  resolvePvpArenaDuel,
  sortArenaLadder,
} from '../../game/dungeonArenaSystem';
import {
  createInitialGuildWarState,
  parseNonNegativeBigIntWire,
  sanitizeAllianceTag,
} from '../../game/guildWarSystem';
import { SiegeNetOpcode } from '../../game/siegeNetProtocol';
import {
  type CommanderEconomyAccount,
  type EconomyLedgerEntry,
  type LedgerResourceKey,
  type LedgerTxReason,
  applyAuthoritativeEconomyTransaction,
} from '../../game/economyLedger';
import { createAuditEntry } from '../../game/serverAuth';
import { evaluateVipSubscription, isCommanderExcludedFromRanked } from '../../game/vipSubscription';
import type { WeatherType } from '../../game/weather';
import type { ServerContext } from '../types';

const ALLOWED_WEATHERS: readonly WeatherType[] = ['clear', 'rain', 'snow', 'storm'];
const MAX_COMMIT_PER_BRANCH = 100_000_000n;

function ensureDungeonArenaState(ctx: ServerContext): PersistedDungeonArenaState {
  if (!ctx.store.dungeonArenaState || typeof ctx.store.dungeonArenaState.arenaLadder !== 'object') {
    ctx.store.dungeonArenaState = createInitialDungeonArenaState();
  }
  if (!Array.isArray(ctx.store.dungeonArenaState.processedIdempotencyKeys)) {
    ctx.store.dungeonArenaState.processedIdempotencyKeys = [];
  }
  return ctx.store.dungeonArenaState;
}

function ensureGuildWarState(ctx: ServerContext) {
  if (!ctx.store.guildWarState || !Array.isArray(ctx.store.guildWarState.beacons)) {
    ctx.store.guildWarState = createInitialGuildWarState();
  }
  return ctx.store.guildWarState;
}

function rememberArenaIdempotencyKey(state: PersistedDungeonArenaState, key: string): void {
  state.processedIdempotencyKeys = [
    key,
    ...state.processedIdempotencyKeys.filter((k) => k !== key),
  ].slice(0, MAX_ARENA_IDEMPOTENCY_KEYS);
}

function creditAuthoritativeRewards(
  account: CommanderEconomyAccount,
  idempotencyPrefix: string,
  reason: LedgerTxReason,
  isPrivilegedStaff: boolean,
  credits: ReadonlyArray<{ resource: LedgerResourceKey; amount: bigint }>
): {
  ok: true;
  replayed: boolean;
  account: CommanderEconomyAccount;
  newEntries: EconomyLedgerEntry[];
  result: Record<LedgerResourceKey, string>;
} {
  const prevLen = account.ledger.length;
  let current = account;
  for (const item of credits) {
    if (item.amount <= 0n) continue;
    const tx = applyAuthoritativeEconomyTransaction(current, {
      idempotencyKey: `${idempotencyPrefix}_${item.resource}`,
      resource: item.resource,
      direction: 'credit',
      amountWire: item.amount.toString(),
      reason,
      isPrivilegedStaff,
      serverAuthorizedCredit: true,
    });
    if (tx.ok) {
      current = tx.account;
    }
  }
  return {
    ok: true,
    replayed: false,
    account: current,
    newEntries: current.ledger.slice(prevLen),
    result: current.balances,
  };
}

function buildArenaSnapshotPayload(state: PersistedDungeonArenaState) {
  return {
    seasonId: state.seasonId,
    seasonName: state.seasonName,
    dungeons: CANONICAL_BIOME_DUNGEONS,
    arenaLandmark: PVP_ARENA_LANDMARK,
    ladder: sortArenaLadder(state.arenaLadder),
    recentMatches: state.recentArenaMatches,
    recentRaids: state.recentRaidRuns,
    updatedAtIso: state.updatedAtIso,
  };
}

export function registerDungeonArenaRoutes(app: Express, ctx: ServerContext): void {
  // 1. Read-only Biome Dungeon catalog, recent raids, PvP Arena ladder & matches
  app.get('/api/online/arena/state', (_req, res) => {
    const arenaState = ensureDungeonArenaState(ctx);
    res.json({
      ok: true,
      activeSector: ctx.store.activeSector,
      arena: buildArenaSnapshotPayload(arenaState),
    });
  });

  // 2. Server-authoritative Co-op Biome Dungeon Boss Raid encounter
  app.post('/api/online/raid/encounter', async (req, res) => {
    const session = ctx.requireAuthenticatedSession(req, res);
    if (!session) return;
    if (!ctx.requireChargeSafeUnlocked(req, res, session.commanderId)) return;

    const body = (req.body || {}) as {
      idempotencyKey?: unknown;
      dungeonId?: unknown;
      partySize?: unknown;
      weather?: unknown;
      allianceTag?: unknown;
      heroAttackBonusPct?: unknown;
      shieldbearersCommitted?: unknown;
      shootersCommitted?: unknown;
      bombersCommitted?: unknown;
    };

    const idempotencyKey =
      typeof body.idempotencyKey === 'string' ? body.idempotencyKey.trim().slice(0, 96) : '';
    if (!idempotencyKey || idempotencyKey.length < 4) {
      res.status(400).json({
        ok: false,
        error: 'idempotencyKey (>= 4 chars) is required for Dungeon Raid encounters.',
      });
      return;
    }

    const dungeonId = typeof body.dungeonId === 'string' ? body.dungeonId.trim() : '';
    const dungeon = getDungeonById(dungeonId);
    if (!dungeon) {
      res.status(400).json({
        ok: false,
        error: 'Invalid dungeonId. Select one of the canonical Biome Dungeons.',
      });
      return;
    }

    const shieldCommit = parseNonNegativeBigIntWire(
      body.shieldbearersCommitted,
      MAX_COMMIT_PER_BRANCH
    );
    const shooterCommit = parseNonNegativeBigIntWire(body.shootersCommitted, MAX_COMMIT_PER_BRANCH);
    const bomberCommit = parseNonNegativeBigIntWire(body.bombersCommitted, MAX_COMMIT_PER_BRANCH);
    if (shieldCommit + shooterCommit + bomberCommit <= 0n) {
      res.status(400).json({
        ok: false,
        error: 'At least one troop unit must be committed to enter a Biome Dungeon Raid.',
      });
      return;
    }

    const weather: WeatherType =
      typeof body.weather === 'string' &&
      (ALLOWED_WEATHERS as readonly string[]).includes(body.weather)
        ? (body.weather as WeatherType)
        : 'clear';
    const partySize = normalizePartySize(body.partySize);
    const scopedKey = `raid:${session.commanderId}:${idempotencyKey}`;

    try {
      const outcome = await ctx.withCommanderLock(session.commanderId, async () => {
        const arenaState = ensureDungeonArenaState(ctx);
        if (arenaState.processedIdempotencyKeys.includes(scopedKey)) {
          const existing = arenaState.recentRaidRuns.find(
            (r) => r.commanderId === session.commanderId && r.id === idempotencyKey
          );
          const account = await ctx.economyService.getAccount(session.commanderId);
          return {
            status: 200,
            payload: {
              ok: true,
              replayed: true,
              raid: existing ?? arenaState.recentRaidRuns[0] ?? null,
              balances: account.balances,
              arena: buildArenaSnapshotPayload(arenaState),
            },
          };
        }

        const nowMs = Date.now();
        const lastRaidAt = arenaState.lastRaidByCommanderMs[session.commanderId] ?? 0;
        if (lastRaidAt > 0 && nowMs - lastRaidAt < DUNGEON_RAID_COOLDOWN_MS) {
          const remainingSec = Math.ceil((DUNGEON_RAID_COOLDOWN_MS - (nowMs - lastRaidAt)) / 1000);
          return {
            status: 429,
            payload: {
              ok: false,
              error: `Biome Dungeon portal is recharging (${remainingSec}s remaining).`,
            },
          };
        }

        const commanderSnapshot = ctx.store.commanders[session.commanderId];
        const allianceTag = sanitizeAllianceTag(
          body.allianceTag ?? commanderSnapshot?.allianceTag ?? 'SOL'
        );
        const nowIso = new Date(nowMs).toISOString();

        const raid = resolveBiomeDungeonRaid({
          raidId: idempotencyKey,
          dungeon,
          partySize,
          weather,
          castleLevel: commanderSnapshot?.castleLevel ?? 12,
          heroAttackBonusPct:
            typeof body.heroAttackBonusPct === 'number' && Number.isFinite(body.heroAttackBonusPct)
              ? body.heroAttackBonusPct
              : 50,
          shieldbearersCommitted: shieldCommit,
          shootersCommitted: shooterCommit,
          bombersCommitted: bomberCommit,
          commanderId: session.commanderId,
          commanderName: session.displayName,
          allianceTag,
          nowIso,
        });

        const mutation = await ctx.economyService.mutateAccount({
          commanderId: session.commanderId,
          mutate: (account) =>
            creditAuthoritativeRewards(
              account,
              `dungeon-raid-${idempotencyKey}`,
              'MONSTER_LOOT',
              session.permissions.canUseGodmodeAndCheats,
              [
                { resource: 'wood', amount: BigInt(raid.lootWoodWire) },
                { resource: 'steel', amount: BigInt(raid.lootSteelWire) },
                { resource: 'copper', amount: BigInt(raid.lootCopperWire) },
                { resource: 'diamonds', amount: BigInt(raid.lootDiamondsWire) },
              ]
            ),
        });

        arenaState.recentRaidRuns = [raid, ...arenaState.recentRaidRuns].slice(0, MAX_RAID_HISTORY);
        arenaState.lastRaidByCommanderMs[session.commanderId] = nowMs;
        arenaState.updatedAtIso = nowIso;
        rememberArenaIdempotencyKey(arenaState, scopedKey);

        // Credit guild war score contribution from boss clears
        const guildWar = ensureGuildWarState(ctx);
        const standing = guildWar.standings[allianceTag] ?? {
          allianceTag,
          warScore: 0,
          beaconsHeld: 0,
          ralliesWon: 0,
          updatedAtIso: nowIso,
        };
        standing.warScore += raid.warScoreDelta;
        standing.updatedAtIso = nowIso;
        guildWar.standings[allianceTag] = standing;
        guildWar.updatedAtIso = nowIso;

        ctx.persistStoreToDisk(ctx.store);
        ctx.appendAuditEntry(
          createAuditEntry({
            eventType: 'DUNGEON_RAID',
            actorEmail: session.email,
            actorRole: session.role,
            outcome: 'allowed',
            detail: `Biome Raid ${raid.dungeonName} (party=${raid.partySize}, phases=${raid.phasesCleared}/${raid.totalPhases}, victory=${raid.victory})`,
          })
        );

        const sectorState = ctx.store.sectors[dungeon.sector];
        ctx.broadcastToSector(dungeon.sector, {
          opcode: SiegeNetOpcode.S2C_RALLY_STATUS_SYNC,
          serverTick: sectorState?.serverTick ?? 0,
          ackClientSeq: 0,
          sector: dungeon.sector,
          stateHash: sectorState?.stateHash ?? 0,
          payload: {
            kind: 'DUNGEON_RAID_RESOLVED',
            raid,
            arena: buildArenaSnapshotPayload(arenaState),
          },
        });

        return {
          status: 200,
          payload: {
            ok: true,
            replayed: false,
            raid,
            balances: mutation.result,
            arena: buildArenaSnapshotPayload(arenaState),
          },
        };
      });

      res.status(outcome.status).json(outcome.payload);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to resolve Dungeon Raid encounter.',
      });
    }
  });

  // 3. Server-authoritative Live PvP Arena Duel / Skirmish resolver with Elo & ladder updates
  app.post('/api/online/arena/duel', async (req, res) => {
    const session = ctx.requireAuthenticatedSession(req, res);
    if (!session) return;
    if (!ctx.requireChargeSafeUnlocked(req, res, session.commanderId)) return;

    const commanderVip = ctx.store.vipSubscriptions?.[session.commanderId];
    const vipEvaluation = commanderVip
      ? evaluateVipSubscription(commanderVip, new Date().toISOString().slice(0, 10))
      : null;
    const rankedExclusion = isCommanderExcludedFromRanked({
      isGodmodeActive: session.permissions.canUseGodmodeAndCheats,
      vipEvaluation,
    });
    if (rankedExclusion.excluded) {
      ctx.appendAuditEntry(
        createAuditEntry({
          eventType: 'AUTHZ_DENIED',
          actorEmail: session.email,
          actorRole: session.role,
          outcome: 'denied',
          detail: `Blocked ranked PvP Arena duel for Sandbox GM / Creator Godmode commander ${session.commanderId}`,
        })
      );
      res.status(403).json({
        ok: false,
        code: 'SANDBOX_GM_RANKED_EXCLUDED',
        error: rankedExclusion.reason,
      });
      return;
    }

    const body = (req.body || {}) as {
      idempotencyKey?: unknown;
      mode?: unknown;
      opponentTier?: unknown;
      allianceTag?: unknown;
      heroAttackBonusPct?: unknown;
      troopsCommitted?: unknown;
    };

    const idempotencyKey =
      typeof body.idempotencyKey === 'string' ? body.idempotencyKey.trim().slice(0, 96) : '';
    if (!idempotencyKey || idempotencyKey.length < 4) {
      res.status(400).json({
        ok: false,
        error: 'idempotencyKey (>= 4 chars) is required for PvP Arena matches.',
      });
      return;
    }

    const mode: PvpArenaMode | null =
      typeof body.mode === 'string' &&
      (ALLOWED_PVP_ARENA_MODES as readonly string[]).includes(body.mode)
        ? (body.mode as PvpArenaMode)
        : null;
    if (!mode) {
      res.status(400).json({
        ok: false,
        error: 'mode must be "duel_1v1" or "skirmish_3v3".',
      });
      return;
    }

    const opponentTier: PvpOpponentTier | null =
      typeof body.opponentTier === 'string' &&
      (ALLOWED_PVP_OPPONENT_TIERS as readonly string[]).includes(body.opponentTier)
        ? (body.opponentTier as PvpOpponentTier)
        : null;
    if (!opponentTier) {
      res.status(400).json({
        ok: false,
        error: 'opponentTier must be "vanguard", "champion", or "sovereign".',
      });
      return;
    }

    const troopsCommitted = parseNonNegativeBigIntWire(body.troopsCommitted, MAX_COMMIT_PER_BRANCH);
    if (troopsCommitted <= 0n) {
      res.status(400).json({
        ok: false,
        error: 'troopsCommitted must be greater than zero to enter the PvP Arena.',
      });
      return;
    }

    const scopedKey = `arena:${session.commanderId}:${idempotencyKey}`;

    try {
      const outcome = await ctx.withCommanderLock(session.commanderId, async () => {
        const arenaState = ensureDungeonArenaState(ctx);
        if (arenaState.processedIdempotencyKeys.includes(scopedKey)) {
          const existing = arenaState.recentArenaMatches.find(
            (m) => m.commanderId === session.commanderId && m.id === idempotencyKey
          );
          const account = await ctx.economyService.getAccount(session.commanderId);
          return {
            status: 200,
            payload: {
              ok: true,
              replayed: true,
              match: existing ?? arenaState.recentArenaMatches[0] ?? null,
              balances: account.balances,
              arena: buildArenaSnapshotPayload(arenaState),
            },
          };
        }

        const nowMs = Date.now();
        const lastArenaAt = arenaState.lastArenaByCommanderMs[session.commanderId] ?? 0;
        if (lastArenaAt > 0 && nowMs - lastArenaAt < PVP_ARENA_COOLDOWN_MS) {
          const remainingSec = Math.ceil((PVP_ARENA_COOLDOWN_MS - (nowMs - lastArenaAt)) / 1000);
          return {
            status: 429,
            payload: {
              ok: false,
              error: `Arena matchmaking cooldown active (${remainingSec}s remaining).`,
            },
          };
        }

        const commanderSnapshot = ctx.store.commanders[session.commanderId];
        const allianceTag = sanitizeAllianceTag(
          body.allianceTag ?? commanderSnapshot?.allianceTag ?? 'SOL'
        );
        const nowIso = new Date(nowMs).toISOString();

        const { match, updatedEntry } = resolvePvpArenaDuel({
          matchId: idempotencyKey,
          mode,
          opponentTier,
          commanderId: session.commanderId,
          commanderName: session.displayName,
          allianceTag,
          castleLevel: commanderSnapshot?.castleLevel ?? 12,
          heroAttackBonusPct:
            typeof body.heroAttackBonusPct === 'number' && Number.isFinite(body.heroAttackBonusPct)
              ? body.heroAttackBonusPct
              : 50,
          troopsCommitted,
          currentEntry: arenaState.arenaLadder[session.commanderId],
          nowIso,
        });

        const mutation = await ctx.economyService.mutateAccount({
          commanderId: session.commanderId,
          mutate: (account) =>
            creditAuthoritativeRewards(
              account,
              `pvp-arena-${idempotencyKey}`,
              'SIEGE_REWARD',
              session.permissions.canUseGodmodeAndCheats,
              [
                { resource: 'wood', amount: BigInt(match.rewardWoodWire) },
                { resource: 'steel', amount: BigInt(match.rewardSteelWire) },
                { resource: 'diamonds', amount: BigInt(match.rewardDiamondsWire) },
              ]
            ),
        });

        arenaState.arenaLadder[session.commanderId] = updatedEntry;
        arenaState.recentArenaMatches = [match, ...arenaState.recentArenaMatches].slice(
          0,
          MAX_ARENA_MATCHES
        );
        arenaState.lastArenaByCommanderMs[session.commanderId] = nowMs;
        arenaState.updatedAtIso = nowIso;
        rememberArenaIdempotencyKey(arenaState, scopedKey);
        ctx.persistStoreToDisk(ctx.store);

        ctx.appendAuditEntry(
          createAuditEntry({
            eventType: 'ARENA_DUEL',
            actorEmail: session.email,
            actorRole: session.role,
            outcome: 'allowed',
            detail: `PvP Arena ${mode} vs ${match.opponentName} (${match.victory ? 'WIN' : 'LOSS'}, Elo ${match.eloBefore}->${match.eloAfter})`,
          })
        );

        const sector = PVP_ARENA_LANDMARK.sector;
        const sectorState = ctx.store.sectors[sector];
        ctx.broadcastToSector(sector, {
          opcode: SiegeNetOpcode.S2C_RALLY_STATUS_SYNC,
          serverTick: sectorState?.serverTick ?? 0,
          ackClientSeq: 0,
          sector,
          stateHash: sectorState?.stateHash ?? 0,
          payload: {
            kind: 'PVP_ARENA_MATCH_RESOLVED',
            match,
            arena: buildArenaSnapshotPayload(arenaState),
          },
        });

        return {
          status: 200,
          payload: {
            ok: true,
            replayed: false,
            match,
            ladderEntry: updatedEntry,
            balances: mutation.result,
            arena: buildArenaSnapshotPayload(arenaState),
          },
        };
      });

      res.status(outcome.status).json(outcome.payload);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to resolve PvP Arena match.',
      });
    }
  });

  // 4. Read-only Seasonal Guild War Tournament Bracket & Active Alliance Diplomacy Treaties
  app.get('/api/online/guild/tournament', (_req, res) => {
    const guildWar = ensureGuildWarState(ctx);
    const arenaState = ensureDungeonArenaState(ctx);
    res.json({
      ok: true,
      tournament: buildSeasonalTournamentSnapshot({
        standings: guildWar.standings,
        arenaState,
      }),
    });
  });

  // 5. Server-authoritative Alliance Diplomacy Treaty enactment
  app.post('/api/online/guild/diplomacy', async (req, res) => {
    const session = ctx.requireAuthenticatedSession(req, res);
    if (!session) return;
    if (!ctx.requireChargeSafeUnlocked(req, res, session.commanderId)) return;

    const body = (req.body || {}) as {
      idempotencyKey?: unknown;
      actorAllianceTag?: unknown;
      targetAllianceTag?: unknown;
      treatyKind?: unknown;
    };

    const idempotencyKey =
      typeof body.idempotencyKey === 'string' ? body.idempotencyKey.trim().slice(0, 96) : '';
    if (!idempotencyKey || idempotencyKey.length < 4) {
      res.status(400).json({
        ok: false,
        error: 'idempotencyKey (>= 4 chars) is required for Alliance Diplomacy actions.',
      });
      return;
    }

    const treatyKind: DiplomacyTreatyKind | null =
      typeof body.treatyKind === 'string' &&
      (ALLOWED_DIPLOMACY_TREATY_KINDS as readonly string[]).includes(body.treatyKind)
        ? (body.treatyKind as DiplomacyTreatyKind)
        : null;
    if (!treatyKind) {
      res.status(400).json({
        ok: false,
        error:
          'treatyKind must be one of NON_AGGRESSION, TRADE_CHARTER, WAR_DECLARATION, or CEASEFIRE.',
      });
      return;
    }

    const rawTarget =
      typeof body.targetAllianceTag === 'string' ? body.targetAllianceTag.trim() : '';
    if (!rawTarget || rawTarget.length < 2) {
      res.status(400).json({
        ok: false,
        error: 'targetAllianceTag (>= 2 alphanumeric chars) is required.',
      });
      return;
    }

    const scopedKey = `diplomacy:${session.commanderId}:${idempotencyKey}`;

    try {
      const outcome = await ctx.withCommanderLock(session.commanderId, async () => {
        const guildWar = ensureGuildWarState(ctx);
        const arenaState = ensureDungeonArenaState(ctx);

        if (arenaState.processedIdempotencyKeys.includes(scopedKey)) {
          const existing = arenaState.diplomacyTreaties.find((t) => t.id === idempotencyKey);
          return {
            status: 200,
            payload: {
              ok: true,
              replayed: true,
              treaty: existing ?? arenaState.diplomacyTreaties[0] ?? null,
              tournament: buildSeasonalTournamentSnapshot({
                standings: guildWar.standings,
                arenaState,
              }),
            },
          };
        }

        const commanderSnapshot = ctx.store.commanders[session.commanderId];
        const actorAllianceTag = sanitizeAllianceTag(
          body.actorAllianceTag ?? commanderSnapshot?.allianceTag ?? 'SOL'
        );

        const applied = applyAllianceDiplomacyTreaty({
          state: arenaState,
          treatyId: idempotencyKey,
          actorAllianceTag,
          targetAllianceTag: rawTarget,
          kind: treatyKind,
          commanderId: session.commanderId,
          commanderName: session.displayName,
          nowMs: Date.now(),
        });

        if (!applied.ok) {
          return {
            status: applied.status,
            payload: { ok: false, error: applied.error },
          };
        }

        rememberArenaIdempotencyKey(arenaState, scopedKey);
        ctx.persistStoreToDisk(ctx.store);

        ctx.appendAuditEntry(
          createAuditEntry({
            eventType: 'GUILD_DIPLOMACY',
            actorEmail: session.email,
            actorRole: session.role,
            outcome: 'allowed',
            detail: `Diplomacy ${applied.treaty.kind}: ${applied.treaty.actorAllianceTag} -> ${applied.treaty.targetAllianceTag}`,
          })
        );

        const tournament = buildSeasonalTournamentSnapshot({
          standings: guildWar.standings,
          arenaState,
        });
        const sector = ctx.store.activeSector;
        const sectorState = ctx.store.sectors[sector];
        ctx.broadcastToSector(sector, {
          opcode: SiegeNetOpcode.S2C_RALLY_STATUS_SYNC,
          serverTick: sectorState?.serverTick ?? 0,
          ackClientSeq: 0,
          sector,
          stateHash: sectorState?.stateHash ?? 0,
          payload: {
            kind: 'GUILD_DIPLOMACY_UPDATED',
            treaty: applied.treaty,
            tournament,
          },
        });

        return {
          status: 200,
          payload: {
            ok: true,
            replayed: false,
            treaty: applied.treaty,
            tournament,
          },
        };
      });

      res.status(outcome.status).json(outcome.payload);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to enact alliance diplomacy treaty.',
      });
    }
  });
}
