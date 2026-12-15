/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'node:crypto';
import type { Express } from 'express';
import {
  ALLOWED_TACTICAL_PING_KINDS,
  MAX_GUILD_WAR_IDEMPOTENCY_KEYS,
  type PersistedGuildWarState,
  type TacticalPingKind,
  appendTacticalPing,
  applySpiritBeaconCapture,
  clampWorldCoord,
  createInitialGuildWarState,
  parseNonNegativeBigIntWire,
  recordGuildWarRallyOutcome,
  resolveGuildWarRallyEncounter,
  sanitizeAllianceTag,
  sanitizeTacticalNote,
  sortGuildWarStandings,
} from '../../game/guildWarSystem';
import {
  ALL_TERRITORY_SECTORS,
  SiegeNetOpcode,
  type TerritorySectorCode,
} from '../../game/siegeNetProtocol';
import {
  type CommanderEconomyAccount,
  type EconomyLedgerEntry,
  type LedgerResourceKey,
  type LedgerTxReason,
  applyAuthoritativeEconomyTransaction,
} from '../../game/economyLedger';
import { createAuditEntry } from '../../game/serverAuth';
import type { WeatherType } from '../../game/weather';
import type { ServerContext } from '../types';

const ALLOWED_WEATHERS: readonly WeatherType[] = ['clear', 'rain', 'snow', 'storm'];

function creditLedgerRewards(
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

const MAX_COMMIT_PER_BRANCH = 100_000_000n;

function ensureGuildWarState(ctx: ServerContext): PersistedGuildWarState {
  if (!ctx.store.guildWarState || !Array.isArray(ctx.store.guildWarState.beacons)) {
    ctx.store.guildWarState = createInitialGuildWarState();
  }
  if (!Array.isArray(ctx.store.guildWarState.processedIdempotencyKeys)) {
    ctx.store.guildWarState.processedIdempotencyKeys = [];
  }
  return ctx.store.guildWarState;
}

function resolveSectorCode(raw: unknown, fallback: TerritorySectorCode): TerritorySectorCode {
  if (typeof raw === 'string' && (ALL_TERRITORY_SECTORS as readonly string[]).includes(raw)) {
    return raw as TerritorySectorCode;
  }
  return fallback;
}

function rememberIdempotencyKey(state: PersistedGuildWarState, key: string): void {
  state.processedIdempotencyKeys = [
    key,
    ...state.processedIdempotencyKeys.filter((k) => k !== key),
  ].slice(0, MAX_GUILD_WAR_IDEMPOTENCY_KEYS);
}

function buildGuildWarSnapshotPayload(state: PersistedGuildWarState) {
  return {
    beacons: state.beacons,
    recentRallies: state.recentRallies,
    tacticalPings: state.tacticalPings,
    standings: sortGuildWarStandings(state.standings),
    updatedAtIso: state.updatedAtIso,
  };
}

export function registerGuildWarRoutes(app: Express, ctx: ServerContext): void {
  // 1. Read-only live Guild War, Spirit Beacon, Rally & Tactical Ping state
  app.get('/api/online/guild/war-state', (_req, res) => {
    const guildWarState = ensureGuildWarState(ctx);
    res.json({
      ok: true,
      activeSector: ctx.store.activeSector,
      guildWar: buildGuildWarSnapshotPayload(guildWarState),
    });
  });

  // 2. Server-authoritative Guild / World Boss War Rally resolver with ACID/ledger loot credit
  app.post('/api/online/guild/war-rally', async (req, res) => {
    const session = ctx.requireAuthenticatedSession(req, res);
    if (!session) return;
    if (!ctx.requireChargeSafeUnlocked(req, res, session.commanderId)) return;

    const body = (req.body || {}) as {
      idempotencyKey?: unknown;
      sector?: unknown;
      targetId?: unknown;
      targetName?: unknown;
      targetLevel?: unknown;
      isWorldBoss?: unknown;
      isRallyMode?: unknown;
      weather?: unknown;
      allianceTag?: unknown;
      heroAttackBonusPct?: unknown;
      heroDefenseBonusPct?: unknown;
      vipRallyBonusPct?: unknown;
      shieldbearersCommitted?: unknown;
      shootersCommitted?: unknown;
      bombersCommitted?: unknown;
    };

    const idempotencyKey =
      typeof body.idempotencyKey === 'string' ? body.idempotencyKey.trim().slice(0, 96) : '';
    if (!idempotencyKey || idempotencyKey.length < 4) {
      res.status(400).json({
        ok: false,
        error: 'idempotencyKey (>= 4 chars) is required for authoritative Guild War Rallies.',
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
        error: 'At least one troop unit must be committed to launch a Guild War Rally.',
      });
      return;
    }

    const targetName =
      typeof body.targetName === 'string' && body.targetName.trim().length > 0
        ? body.targetName.trim().slice(0, 80)
        : 'Obsidian Siege Colossus';
    const targetId =
      typeof body.targetId === 'string' && body.targetId.trim().length > 0
        ? body.targetId.trim().slice(0, 64)
        : 'boss-world-rally';
    const targetLevel =
      typeof body.targetLevel === 'number' && Number.isFinite(body.targetLevel)
        ? Math.max(1, Math.min(1000, Math.trunc(body.targetLevel)))
        : 25;
    const weather: WeatherType =
      typeof body.weather === 'string' &&
      (ALLOWED_WEATHERS as readonly string[]).includes(body.weather)
        ? (body.weather as WeatherType)
        : 'clear';

    const scopedKey = `rally:${session.commanderId}:${idempotencyKey}`;

    try {
      const outcome = await ctx.withCommanderLock(session.commanderId, async () => {
        const guildWarState = ensureGuildWarState(ctx);
        if (guildWarState.processedIdempotencyKeys.includes(scopedKey)) {
          const existing = guildWarState.recentRallies.find(
            (r) => r.leaderCommanderId === session.commanderId && r.id === idempotencyKey
          );
          const account = await ctx.economyService.getAccount(session.commanderId);
          return {
            replayed: true,
            rally: existing ?? guildWarState.recentRallies[0] ?? null,
            balances: account.balances,
            guildWar: buildGuildWarSnapshotPayload(guildWarState),
          };
        }

        const commanderSnapshot = ctx.store.commanders[session.commanderId];
        const sector = resolveSectorCode(body.sector, ctx.store.activeSector);
        const allianceTag = sanitizeAllianceTag(
          body.allianceTag ?? commanderSnapshot?.allianceTag ?? 'SOL'
        );
        const nowIso = new Date().toISOString();

        const rally = resolveGuildWarRallyEncounter({
          rallyId: idempotencyKey,
          sector,
          targetId,
          targetName,
          targetLevel,
          isWorldBoss: Boolean(body.isWorldBoss),
          isRallyMode: body.isRallyMode !== false,
          weather,
          castleLevel: commanderSnapshot?.castleLevel ?? 10,
          heroAttackBonusPct:
            typeof body.heroAttackBonusPct === 'number' && Number.isFinite(body.heroAttackBonusPct)
              ? body.heroAttackBonusPct
              : 50,
          heroDefenseBonusPct:
            typeof body.heroDefenseBonusPct === 'number' &&
            Number.isFinite(body.heroDefenseBonusPct)
              ? body.heroDefenseBonusPct
              : 50,
          vipRallyBonusPct:
            typeof body.vipRallyBonusPct === 'number' && Number.isFinite(body.vipRallyBonusPct)
              ? body.vipRallyBonusPct
              : 0,
          shieldbearersCommitted: shieldCommit,
          shootersCommitted: shooterCommit,
          bombersCommitted: bomberCommit,
          leaderCommanderId: session.commanderId,
          leaderCommanderName: session.displayName,
          allianceTag,
          nowIso,
        });

        let balances: Record<LedgerResourceKey, string>;
        if (rally.victory) {
          const mutation = await ctx.economyService.mutateAccount({
            commanderId: session.commanderId,
            mutate: (account) =>
              creditLedgerRewards(
                account,
                `guild-rally-loot-${idempotencyKey}`,
                'MONSTER_LOOT',
                session.permissions.canUseGodmodeAndCheats,
                [
                  { resource: 'wood', amount: BigInt(rally.lootWoodWire) },
                  { resource: 'steel', amount: BigInt(rally.lootSteelWire) },
                  { resource: 'copper', amount: BigInt(rally.lootCopperWire) },
                  { resource: 'diamonds', amount: BigInt(rally.lootDiamondsWire) },
                ]
              ),
          });
          balances = mutation.result;
        } else {
          const account = await ctx.economyService.getAccount(session.commanderId);
          balances = account.balances;
        }

        recordGuildWarRallyOutcome(guildWarState, rally);
        rememberIdempotencyKey(guildWarState, scopedKey);
        ctx.persistStoreToDisk(ctx.store);

        ctx.appendAuditEntry(
          createAuditEntry({
            eventType: 'GUILD_WAR_ACTION',
            actorEmail: session.email,
            actorRole: session.role,
            outcome: 'allowed',
            detail: `Guild War Rally (${rally.victory ? 'VICTORY' : 'DEFEAT'}) vs ${rally.targetName} [${allianceTag}] +${rally.warScoreDelta} war pts`,
          })
        );

        const sectorState = ctx.store.sectors[sector];
        ctx.broadcastToSector(sector, {
          opcode: SiegeNetOpcode.S2C_RALLY_STATUS_SYNC,
          serverTick: sectorState?.serverTick ?? 0,
          ackClientSeq: 0,
          sector,
          stateHash: sectorState?.stateHash ?? 0,
          payload: {
            kind: 'GUILD_WAR_RALLY',
            rally,
            guildWar: buildGuildWarSnapshotPayload(guildWarState),
          },
        });

        return {
          replayed: false,
          rally,
          balances,
          guildWar: buildGuildWarSnapshotPayload(guildWarState),
        };
      });

      res.json({
        ok: true,
        ...outcome,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to resolve Guild War Rally.',
      });
    }
  });

  // 3. Server-authoritative Spirit Beacon Capture & Tactical Sector Ping intake
  app.post('/api/online/guild/tactical-action', async (req, res) => {
    const session = ctx.requireAuthenticatedSession(req, res);
    if (!session) return;
    if (!ctx.requireChargeSafeUnlocked(req, res, session.commanderId)) return;

    const body = (req.body || {}) as {
      action?: unknown;
      idempotencyKey?: unknown;
      beaconId?: unknown;
      sector?: unknown;
      pingKind?: unknown;
      x?: unknown;
      z?: unknown;
      note?: unknown;
      allianceTag?: unknown;
    };

    const action =
      body.action === 'capture_beacon' || body.action === 'tactical_ping' ? body.action : null;
    if (!action) {
      res.status(400).json({
        ok: false,
        error: 'action must be "capture_beacon" or "tactical_ping".',
      });
      return;
    }

    const idempotencyKey =
      typeof body.idempotencyKey === 'string' && body.idempotencyKey.trim().length >= 4
        ? body.idempotencyKey.trim().slice(0, 96)
        : `tac-${crypto.randomBytes(6).toString('hex')}`;
    const scopedKey = `tac:${session.commanderId}:${action}:${idempotencyKey}`;

    try {
      const result = await ctx.withCommanderLock(session.commanderId, async () => {
        const guildWarState = ensureGuildWarState(ctx);
        const commanderSnapshot = ctx.store.commanders[session.commanderId];
        const allianceTag = sanitizeAllianceTag(
          body.allianceTag ?? commanderSnapshot?.allianceTag ?? 'SOL'
        );

        if (guildWarState.processedIdempotencyKeys.includes(scopedKey)) {
          const account = await ctx.economyService.getAccount(session.commanderId);
          return {
            status: 200,
            payload: {
              ok: true,
              replayed: true,
              action,
              balances: account.balances,
              guildWar: buildGuildWarSnapshotPayload(guildWarState),
            },
          };
        }

        if (action === 'capture_beacon') {
          const beaconId =
            typeof body.beaconId === 'string' ? body.beaconId.trim().slice(0, 64) : '';
          if (!beaconId) {
            return {
              status: 400,
              payload: { ok: false, error: 'beaconId is required for capture_beacon.' },
            };
          }

          const capture = applySpiritBeaconCapture({
            state: guildWarState,
            beaconId,
            commanderId: session.commanderId,
            commanderName: session.displayName,
            allianceTag,
            nowMs: Date.now(),
          });
          if (!capture.ok) {
            return {
              status: capture.status,
              payload: { ok: false, error: capture.error },
            };
          }

          const mutation = await ctx.economyService.mutateAccount({
            commanderId: session.commanderId,
            mutate: (account) =>
              creditLedgerRewards(
                account,
                `beacon-cap-${idempotencyKey}`,
                'SIEGE_REWARD',
                session.permissions.canUseGodmodeAndCheats,
                [
                  { resource: 'wood', amount: capture.rewardWood },
                  { resource: 'steel', amount: capture.rewardSteel },
                  { resource: 'diamonds', amount: capture.rewardDiamonds },
                ]
              ),
          });

          rememberIdempotencyKey(guildWarState, scopedKey);
          ctx.persistStoreToDisk(ctx.store);

          const sector = capture.beacon.sector;
          const sectorState = ctx.store.sectors[sector];
          ctx.broadcastToSector(sector, {
            opcode: SiegeNetOpcode.S2C_RALLY_STATUS_SYNC,
            serverTick: sectorState?.serverTick ?? 0,
            ackClientSeq: 0,
            sector,
            stateHash: sectorState?.stateHash ?? 0,
            payload: {
              kind: 'SPIRIT_BEACON_CAPTURED',
              beacon: capture.beacon,
              guildWar: buildGuildWarSnapshotPayload(guildWarState),
            },
          });

          return {
            status: 200,
            payload: {
              ok: true,
              replayed: false,
              action,
              beacon: capture.beacon,
              warScoreDelta: capture.warScoreDelta,
              balances: mutation.result,
              guildWar: buildGuildWarSnapshotPayload(guildWarState),
            },
          };
        }

        // action === 'tactical_ping'
        const pingKind: TacticalPingKind =
          typeof body.pingKind === 'string' &&
          (ALLOWED_TACTICAL_PING_KINDS as readonly string[]).includes(body.pingKind)
            ? (body.pingKind as TacticalPingKind)
            : 'ASSAULT';
        const sector = resolveSectorCode(body.sector, ctx.store.activeSector);
        const ping = appendTacticalPing(guildWarState, {
          id: `ping-${crypto.randomBytes(6).toString('hex')}`,
          sector,
          kind: pingKind,
          x: clampWorldCoord(body.x, 0),
          z: clampWorldCoord(body.z, 0),
          commanderId: session.commanderId,
          commanderName: session.displayName.slice(0, 64),
          allianceTag,
          note: sanitizeTacticalNote(body.note),
          createdAtIso: new Date().toISOString(),
        });

        rememberIdempotencyKey(guildWarState, scopedKey);
        ctx.persistStoreToDisk(ctx.store);

        const sectorState = ctx.store.sectors[sector];
        ctx.broadcastToSector(sector, {
          opcode: SiegeNetOpcode.S2C_RALLY_STATUS_SYNC,
          serverTick: sectorState?.serverTick ?? 0,
          ackClientSeq: 0,
          sector,
          stateHash: sectorState?.stateHash ?? 0,
          payload: {
            kind: 'TACTICAL_SECTOR_PING',
            ping,
            guildWar: buildGuildWarSnapshotPayload(guildWarState),
          },
        });

        return {
          status: 200,
          payload: {
            ok: true,
            replayed: false,
            action,
            ping,
            guildWar: buildGuildWarSnapshotPayload(guildWarState),
          },
        };
      });

      res.status(result.status).json(result.payload);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to execute tactical guild action.',
      });
    }
  });
}
