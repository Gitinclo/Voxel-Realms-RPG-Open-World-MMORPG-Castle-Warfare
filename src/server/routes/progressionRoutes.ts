/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'node:crypto';
import type { Express } from 'express';
import {
  LedgerResourceKey,
  applyAuthoritativeEconomyTransaction,
  verifyEconomyLedgerIntegrity,
} from '../../game/economyLedger';
import {
  HERO_DIVINE_PITY_THRESHOLD,
  HERO_LEGENDARY_PITY_THRESHOLD,
  HERO_MAX_STAR_RANK,
  LeaderboardSortMetric,
  computeAscendedHero,
  computeResourceNodeHarvest,
  executeDeterministicHeroSummonBatch,
  getHeroAscensionDiamondCost,
  getLeaderboardRankTier,
  parseBigIntWireSafe,
  rankLeaderboardEntries,
  sanitizeLeaderboardSyncInput,
} from '../../game/progressionSystem';
import { INITIAL_HEROES, INITIAL_RESOURCE_NODES } from '../../game/initialData';
import { createAuditEntry } from '../../game/serverAuth';
import { evaluateVipSubscription, isCommanderExcludedFromRanked } from '../../game/vipSubscription';
import { CRAFTING_RECIPES } from '../../game/cultivationDeepSystems';
import {
  DAO_COMPANION_CANDIDATES,
  attemptSectRankPromotion,
  claimSectVaultMaterials,
  createInitialSectHierarchyState,
  donateToSectVault,
  executeDualCultivationSession,
  selectDualCultivationCompanion,
} from '../../game/sectHierarchySystem';
import type { Hero, ResourceNode, ResourceType } from '../../types/game';
import { extractNewLedgerEntries } from '../economyService';
import type {
  PersistedCraftingProgressState,
  PersistedHeroRecord,
  PersistedSectProgressState,
  ServerContext,
} from '../types';

const AUTHORITATIVE_WORLD_NODES = new Map<string, ResourceNode>(
  INITIAL_RESOURCE_NODES.map((node) => [node.id, node])
);
const GATHER_CLAIM_COOLDOWN_MS = 3_000;
const MAX_TRACKED_NODES_PER_COMMANDER = Math.max(16, INITIAL_RESOURCE_NODES.length);

const RESOURCE_TYPE_TO_LEDGER: Record<ResourceType, LedgerResourceKey> = {
  wood: 'wood',
  steel: 'steel',
  copper: 'copper',
  diamond: 'diamonds',
  grain: 'grain',
  oil: 'oil',
};

function toPersistedHero(hero: Hero): PersistedHeroRecord {
  return {
    id: hero.id,
    name: hero.name,
    title: hero.title,
    rarity: hero.rarity,
    level: hero.level,
    star: hero.star,
    powerWire: hero.power.toString(),
    avatarIcon: hero.avatarIcon,
    troopSpecialty: hero.troopSpecialty,
    statBonus: { ...hero.statBonus },
    skillName: hero.skillName,
    skillDesc: hero.skillDesc,
  };
}

function fromPersistedHero(record: PersistedHeroRecord): Hero {
  return {
    id: record.id,
    name: record.name,
    title: record.title,
    rarity: record.rarity,
    level: record.level,
    star: record.star,
    power: parseBigIntWireSafe(record.powerWire),
    avatarIcon: record.avatarIcon,
    troopSpecialty: record.troopSpecialty,
    statBonus: { ...record.statBonus },
    skillName: record.skillName,
    skillDesc: record.skillDesc,
  };
}

function getDefaultNodeTotalCapacity(type: ResourceType, level: number): bigint {
  const lv = BigInt(Math.max(1, Math.min(10, Math.floor(level))));
  if (type === 'diamond') return 5_000n * lv;
  if (type === 'oil') return 45_000n * lv;
  return 120_000n * lv;
}

function getDefaultNodeGatherRate(type: ResourceType, level: number): bigint {
  const lv = BigInt(Math.max(1, Math.min(10, Math.floor(level))));
  if (type === 'diamond') return 18n * lv;
  if (type === 'oil') return 220n * lv;
  return 550n * lv;
}

export function registerProgressionRoutes(app: Express, ctx: ServerContext): void {
  const MAX_GATHER_COOLDOWN_ENTRIES = 50_000;
  const lastGatherClaimAtByCommander = new Map<string, number>();

  const recordGatherClaimTimestamp = (commanderId: string, nowMs: number): void => {
    if (lastGatherClaimAtByCommander.size >= MAX_GATHER_COOLDOWN_ENTRIES) {
      for (const [id, ts] of lastGatherClaimAtByCommander) {
        if (nowMs - ts >= GATHER_CLAIM_COOLDOWN_MS) {
          lastGatherClaimAtByCommander.delete(id);
        }
      }
      while (lastGatherClaimAtByCommander.size >= MAX_GATHER_COOLDOWN_ENTRIES) {
        const oldestKey = lastGatherClaimAtByCommander.keys().next().value;
        if (!oldestKey) break;
        lastGatherClaimAtByCommander.delete(oldestKey);
      }
    }
    lastGatherClaimAtByCommander.delete(commanderId);
    lastGatherClaimAtByCommander.set(commanderId, nowMs);
  };

  // 1. Authoritative Hero Summoning Altar (1x / 10x with 30 Legendary / 80 Divine pity)
  app.post('/api/online/progression/hero-summon', async (req, res) => {
    const session = ctx.requireAuthenticatedSession(req, res);
    if (!session) return;
    if (!ctx.requireChargeSafeUnlocked(req, res, session.commanderId)) return;

    const body = (req.body || {}) as { count?: unknown; idempotencyKey?: unknown };
    const count = body.count === 10 ? 10 : body.count === 1 ? 1 : null;
    if (count === null) {
      res.status(400).json({ ok: false, error: 'count must be 1 or 10.' });
      return;
    }

    const idempotencyKey =
      typeof body.idempotencyKey === 'string' && body.idempotencyKey.trim().length >= 8
        ? body.idempotencyKey.trim().slice(0, 96)
        : `summon_${session.commanderId}_${crypto.randomUUID()}`;

    await ctx.withCommanderLock(session.commanderId, async () => {
      if (!ctx.store.heroPityByCommander) ctx.store.heroPityByCommander = {};
      if (!ctx.store.heroesByCommander) ctx.store.heroesByCommander = {};

      const currentPity = ctx.store.heroPityByCommander[session.commanderId] ?? {
        totalPulls: 0,
        pullsSinceLegendary: 0,
        pullsSinceDivine: 0,
      };

      const previewBatch = executeDeterministicHeroSummonBatch({
        commanderId: session.commanderId,
        pity: currentPity,
        count,
        salt: 'voxel_altar_2026',
      });

      try {
        const tx = await ctx.economyService.mutateAccount({
          commanderId: session.commanderId,
          mutate: (currentAccount) => {
            const prevLen = currentAccount.ledger.length;
            const debit = applyAuthoritativeEconomyTransaction(currentAccount, {
              idempotencyKey,
              resource: 'diamonds',
              direction: 'debit',
              amountWire: previewBatch.diamondCost.toString(),
              reason: 'HERO_SUMMON',
              isPrivilegedStaff: session.permissions.canUseGodmodeAndCheats,
              serverAuthorizedCredit: false,
            });
            return {
              ok: debit.ok,
              replayed: debit.ok ? debit.replayed : false,
              account: debit.ok ? debit.account : undefined,
              newEntries: debit.ok ? extractNewLedgerEntries(prevLen, debit.account) : [],
              result: debit,
            };
          },
        });

        if (!tx.result.ok) {
          res.status(tx.result.statusCode).json({
            ok: false,
            code: tx.result.code,
            error: tx.result.error,
          });
          return;
        }

        const persistedSummoned = previewBatch.summoned.map(toPersistedHero);
        if (!tx.result.replayed) {
          ctx.store.heroPityByCommander[session.commanderId] = previewBatch.nextPity;
          const existing = ctx.store.heroesByCommander[session.commanderId] ?? [];
          ctx.store.heroesByCommander[session.commanderId] = [
            ...persistedSummoned,
            ...existing,
          ].slice(0, 120);
          ctx.persistStoreToDisk(ctx.store);
        }

        res.json({
          ok: true,
          replayed: tx.result.replayed,
          diamondCostWire: previewBatch.diamondCost.toString(),
          summoned: persistedSummoned,
          pity: ctx.store.heroPityByCommander[session.commanderId] ?? previewBatch.nextPity,
          thresholds: {
            legendary: HERO_LEGENDARY_PITY_THRESHOLD,
            divine: HERO_DIVINE_PITY_THRESHOLD,
          },
          balances: tx.result.account.balances,
          integrity: verifyEconomyLedgerIntegrity(tx.result.account),
        });
      } catch (error) {
        console.error('Failed to process authoritative hero summon:', error);
        res.status(503).json({
          ok: false,
          code: 'ECONOMY_BACKEND_UNAVAILABLE',
          error: 'Authoritative progression store temporarily unavailable.',
        });
      }
    });
  });

  // 2. Authoritative Hero Star Ascension (1* -> 5*)
  app.post('/api/online/progression/hero-ascend', async (req, res) => {
    const session = ctx.requireAuthenticatedSession(req, res);
    if (!session) return;
    if (!ctx.requireChargeSafeUnlocked(req, res, session.commanderId)) return;

    const body = (req.body || {}) as {
      heroId?: unknown;
      idempotencyKey?: unknown;
    };
    const heroId = typeof body.heroId === 'string' ? body.heroId.trim() : '';
    if (heroId.length < 3 || heroId.length > 96 || !/^[a-zA-Z0-9_-]+$/.test(heroId)) {
      res
        .status(400)
        .json({ ok: false, error: 'heroId must be 3..96 alphanumeric/dash characters.' });
      return;
    }

    await ctx.withCommanderLock(session.commanderId, async () => {
      if (!ctx.store.heroesByCommander) ctx.store.heroesByCommander = {};
      const roster = ctx.store.heroesByCommander[session.commanderId] ?? [];
      let existingIdx = roster.findIndex((h) => h.id === heroId);

      // Seed authoritative starter hero into server roster if ascending a built-in starter hero
      if (existingIdx < 0) {
        const starterHero = INITIAL_HEROES.find((h) => h.id === heroId);
        if (!starterHero) {
          res.status(404).json({
            ok: false,
            code: 'HERO_NOT_FOUND',
            error: 'Hero not found in authoritative commander roster.',
          });
          return;
        }
        roster.push(toPersistedHero(starterHero));
        ctx.store.heroesByCommander[session.commanderId] = roster;
        existingIdx = roster.length - 1;
      }

      const targetHero = roster[existingIdx];
      const rarity = targetHero.rarity;
      const currentStar = targetHero.star;

      if (currentStar >= HERO_MAX_STAR_RANK) {
        res
          .status(400)
          .json({ ok: false, error: 'Hero has already reached maximum 5-star ascension.' });
        return;
      }

      const diamondCost = getHeroAscensionDiamondCost({ rarity, star: currentStar });
      const idempotencyKey =
        typeof body.idempotencyKey === 'string' && body.idempotencyKey.trim().length >= 8
          ? body.idempotencyKey.trim().slice(0, 96)
          : `ascend_${session.commanderId}_${heroId}_${currentStar + 1}`;

      try {
        const tx = await ctx.economyService.mutateAccount({
          commanderId: session.commanderId,
          mutate: (currentAccount) => {
            const prevLen = currentAccount.ledger.length;
            const debit = applyAuthoritativeEconomyTransaction(currentAccount, {
              idempotencyKey,
              resource: 'diamonds',
              direction: 'debit',
              amountWire: diamondCost.toString(),
              reason: 'HERO_ASCENSION',
              isPrivilegedStaff: session.permissions.canUseGodmodeAndCheats,
              serverAuthorizedCredit: false,
            });
            return {
              ok: debit.ok,
              replayed: debit.ok ? debit.replayed : false,
              account: debit.ok ? debit.account : undefined,
              newEntries: debit.ok ? extractNewLedgerEntries(prevLen, debit.account) : [],
              result: debit,
            };
          },
        });

        if (!tx.result.ok) {
          res.status(tx.result.statusCode).json({
            ok: false,
            code: tx.result.code,
            error: tx.result.error,
          });
          return;
        }

        let updatedRecord: PersistedHeroRecord | null = null;
        if (existingIdx >= 0 && !tx.result.replayed) {
          const ascended = computeAscendedHero(fromPersistedHero(roster[existingIdx]));
          updatedRecord = toPersistedHero(ascended);
          roster[existingIdx] = updatedRecord;
          ctx.store.heroesByCommander[session.commanderId] = roster;
          ctx.persistStoreToDisk(ctx.store);
        }

        res.json({
          ok: true,
          replayed: tx.result.replayed,
          heroId,
          newStar: Math.min(HERO_MAX_STAR_RANK, currentStar + 1),
          diamondCostWire: diamondCost.toString(),
          hero: updatedRecord,
          balances: tx.result.account.balances,
          integrity: verifyEconomyLedgerIntegrity(tx.result.account),
        });
      } catch (error) {
        console.error('Failed to process authoritative hero ascension:', error);
        res.status(503).json({
          ok: false,
          code: 'ECONOMY_BACKEND_UNAVAILABLE',
          error: 'Authoritative progression store temporarily unavailable.',
        });
      }
    });
  });

  // 3. Authoritative Resource Gathering Node Harvest & Depletion Claim
  app.post('/api/online/progression/gather-claim', async (req, res) => {
    const session = ctx.requireAuthenticatedSession(req, res);
    if (!session) return;
    if (!ctx.requireChargeSafeUnlocked(req, res, session.commanderId)) return;

    const body = (req.body || {}) as {
      nodeId?: unknown;
      resourceType?: unknown;
      nodeLevel?: unknown;
      durationSec?: unknown;
      weatherYieldMultiplier?: unknown;
      idempotencyKey?: unknown;
    };

    const nodeId = typeof body.nodeId === 'string' ? body.nodeId.trim() : '';
    const requestedResourceType =
      typeof body.resourceType === 'string' && body.resourceType in RESOURCE_TYPE_TO_LEDGER
        ? (body.resourceType as ResourceType)
        : null;
    const requestedNodeLevel =
      typeof body.nodeLevel === 'number' && Number.isInteger(body.nodeLevel) ? body.nodeLevel : -1;
    const durationSec =
      typeof body.durationSec === 'number' && Number.isFinite(body.durationSec)
        ? Math.floor(body.durationSec)
        : 10;
    const weatherMult =
      typeof body.weatherYieldMultiplier === 'number' &&
      Number.isFinite(body.weatherYieldMultiplier)
        ? Math.max(0.5, Math.min(1.5, body.weatherYieldMultiplier))
        : 1.0;

    if (
      nodeId.length < 2 ||
      nodeId.length > 64 ||
      !/^[a-zA-Z0-9_-]+$/.test(nodeId) ||
      !requestedResourceType ||
      requestedNodeLevel < 1 ||
      requestedNodeLevel > 10
    ) {
      res.status(400).json({
        ok: false,
        error:
          'Valid nodeId (alphanumeric/dash), resourceType, and nodeLevel (1..10) are required.',
      });
      return;
    }

    // Validate against authoritative world-map node catalog (never trust client-invented nodeId/type/level)
    const catalogNode = AUTHORITATIVE_WORLD_NODES.get(nodeId);
    if (!catalogNode) {
      ctx.opsCounters.antiCheatRejections += 1;
      ctx.appendAuditEntry(
        createAuditEntry({
          eventType: 'ANTI_CHEAT_TRIGGERED',
          actorEmail: session.email,
          actorRole: session.role,
          outcome: 'denied',
          detail: `Rejected unknown gather-claim nodeId '${nodeId}' from ${session.commanderId}`,
        })
      );
      res.status(404).json({
        ok: false,
        code: 'NODE_NOT_FOUND',
        error: 'Unknown resource nodeId; only authoritative world-map nodes can be harvested.',
      });
      return;
    }

    if (requestedResourceType !== catalogNode.type) {
      ctx.opsCounters.antiCheatRejections += 1;
      res.status(400).json({
        ok: false,
        code: 'NODE_TYPE_MISMATCH',
        error: `Requested resourceType '${requestedResourceType}' does not match authoritative node '${nodeId}' (${catalogNode.type}).`,
      });
      return;
    }

    await ctx.withCommanderLock(session.commanderId, async () => {
      const nowMs = Date.now();
      const lastClaimAt = lastGatherClaimAtByCommander.get(session.commanderId) ?? 0;
      if (
        !session.permissions.canUseGodmodeAndCheats &&
        lastClaimAt > 0 &&
        nowMs - lastClaimAt < GATHER_CLAIM_COOLDOWN_MS
      ) {
        const retryAfterSec = Math.max(
          1,
          Math.ceil((GATHER_CLAIM_COOLDOWN_MS - (nowMs - lastClaimAt)) / 1_000)
        );
        res.setHeader('Retry-After', String(retryAfterSec));
        res.status(429).json({
          ok: false,
          code: 'GATHER_COOLDOWN_ACTIVE',
          error: `Gather cooldown active. Retry after ${retryAfterSec}s.`,
        });
        return;
      }

      const resourceType = catalogNode.type;
      const nodeLevel = catalogNode.level;
      const totalCapacity =
        catalogNode.totalCapacity ?? getDefaultNodeTotalCapacity(resourceType, nodeLevel);
      const gatherRatePerSec =
        catalogNode.gatherRatePerSec ?? getDefaultNodeGatherRate(resourceType, nodeLevel);

      if (!ctx.store.resourceNodeStateByCommander) ctx.store.resourceNodeStateByCommander = {};
      if (!ctx.store.resourceNodeStateByCommander[session.commanderId]) {
        ctx.store.resourceNodeStateByCommander[session.commanderId] = {};
      }

      const commanderNodes = ctx.store.resourceNodeStateByCommander[session.commanderId];
      const trackedKeys = Object.keys(commanderNodes);
      if (trackedKeys.length > MAX_TRACKED_NODES_PER_COMMANDER) {
        for (const staleKey of trackedKeys) {
          if (!AUTHORITATIVE_WORLD_NODES.has(staleKey)) {
            delete commanderNodes[staleKey];
          }
        }
      }

      const existingNodeState = commanderNodes[nodeId];

      let remainingCapacity = totalCapacity;
      if (existingNodeState) {
        if (existingNodeState.respawnAtIso && Date.parse(existingNodeState.respawnAtIso) <= nowMs) {
          remainingCapacity = totalCapacity;
        } else if (
          existingNodeState.respawnAtIso &&
          Date.parse(existingNodeState.respawnAtIso) > nowMs
        ) {
          res.status(409).json({
            ok: false,
            code: 'NODE_DEPLETED_RESPAWNING',
            respawnAtIso: existingNodeState.respawnAtIso,
            error: 'Resource node is currently depleted and regenerating.',
          });
          return;
        } else {
          remainingCapacity = parseBigIntWireSafe(existingNodeState.remainingCapacityWire);
          if (remainingCapacity <= 0n || remainingCapacity > totalCapacity) {
            remainingCapacity = totalCapacity;
          }
        }
      }

      const harvest = computeResourceNodeHarvest({
        node: {
          id: nodeId,
          type: resourceType,
          level: nodeLevel,
          totalCapacity,
          remainingCapacity,
          gatherRatePerSec,
        },
        durationSec: Math.max(1, Math.min(60, durationSec)),
        weatherYieldMultiplier: weatherMult,
        nowMs,
      });

      if (harvest.harvestedAmount <= 0n) {
        res.status(409).json({
          ok: false,
          code: 'NODE_DEPLETED',
          error: 'Resource node has no remaining yield.',
        });
        return;
      }

      const ledgerKey = RESOURCE_TYPE_TO_LEDGER[resourceType];
      const idempotencyKey =
        typeof body.idempotencyKey === 'string' && body.idempotencyKey.trim().length >= 8
          ? body.idempotencyKey.trim().slice(0, 96)
          : `gather_${session.commanderId}_${nodeId}_${nowMs}`;

      try {
        const tx = await ctx.economyService.mutateAccount({
          commanderId: session.commanderId,
          mutate: (currentAccount) => {
            const prevLen = currentAccount.ledger.length;
            const credit = applyAuthoritativeEconomyTransaction(currentAccount, {
              idempotencyKey,
              resource: ledgerKey,
              direction: 'credit',
              amountWire: harvest.harvestedAmount.toString(),
              reason: 'GATHER_REWARD',
              isPrivilegedStaff: session.permissions.canUseGodmodeAndCheats,
              serverAuthorizedCredit: true,
            });
            return {
              ok: credit.ok,
              replayed: credit.ok ? credit.replayed : false,
              account: credit.ok ? credit.account : undefined,
              newEntries: credit.ok ? extractNewLedgerEntries(prevLen, credit.account) : [],
              result: credit,
            };
          },
        });

        if (!tx.result.ok) {
          res.status(tx.result.statusCode).json({
            ok: false,
            code: tx.result.code,
            error: tx.result.error,
          });
          return;
        }

        if (!tx.result.replayed) {
          recordGatherClaimTimestamp(session.commanderId, nowMs);
          commanderNodes[nodeId] = {
            remainingCapacityWire: harvest.remainingCapacity.toString(),
            respawnAtIso: harvest.respawnAtIso,
          };
          ctx.persistStoreToDisk(ctx.store);
        }

        res.json({
          ok: true,
          replayed: tx.result.replayed,
          nodeId,
          resourceType,
          harvestedAmountWire: harvest.harvestedAmount.toString(),
          remainingCapacityWire: harvest.remainingCapacity.toString(),
          totalCapacityWire: totalCapacity.toString(),
          depleted: harvest.depleted,
          respawnAtIso: harvest.respawnAtIso,
          balances: tx.result.account.balances,
          integrity: verifyEconomyLedgerIntegrity(tx.result.account),
        });
      } catch (error) {
        console.error('Failed to process authoritative resource node harvest:', error);
        res.status(503).json({
          ok: false,
          code: 'ECONOMY_BACKEND_UNAVAILABLE',
          error: 'Authoritative progression store temporarily unavailable.',
        });
      }
    });
  });

  // 4. Global Leaderboard Query (Players + Aggregated Clans)
  app.get('/api/online/leaderboard', (req, res) => {
    const sortParam = typeof req.query.sortBy === 'string' ? req.query.sortBy : 'power';
    const sortBy: LeaderboardSortMetric =
      sortParam === 'castle' || sortParam === 'monsters' ? sortParam : 'power';

    const rawEntries = Object.values(ctx.store.leaderboardEntries ?? {});
    const rankedPlayers = rankLeaderboardEntries(rawEntries, sortBy).slice(0, 100);

    // Aggregate Clan standings from active global commanders
    const clanAgg = new Map<
      string,
      { clanTag: string; totalPower: bigint; memberCount: number; maxCastleLevel: number }
    >();
    for (const entry of rankedPlayers) {
      const existing = clanAgg.get(entry.clanTag) ?? {
        clanTag: entry.clanTag,
        totalPower: 0n,
        memberCount: 0,
        maxCastleLevel: 0,
      };
      existing.totalPower += parseBigIntWireSafe(entry.powerWire);
      existing.memberCount += 1;
      existing.maxCastleLevel = Math.max(existing.maxCastleLevel, entry.castleLevel);
      clanAgg.set(entry.clanTag, existing);
    }

    const clans = [...clanAgg.values()]
      .sort((a, b) => (b.totalPower > a.totalPower ? 1 : b.totalPower < a.totalPower ? -1 : 0))
      .map((c, idx) => ({
        rank: idx + 1,
        clanTag: c.clanTag,
        totalPowerWire: c.totalPower.toString(),
        memberCount: c.memberCount,
        maxCastleLevel: c.maxCastleLevel,
      }));

    res.json({
      ok: true,
      sortBy,
      totalCommanders: rawEntries.length,
      players: rankedPlayers.map((p, idx) => ({ ...p, rank: idx + 1 })),
      clans,
      updatedAtIso: new Date().toISOString(),
    });
  });

  // 5. Authenticated Global Leaderboard Rank Sync
  app.post('/api/online/leaderboard/sync', (req, res) => {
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
          detail: `Blocked ranked leaderboard sync for Sandbox GM / Creator Godmode commander ${session.commanderId}`,
        })
      );
      res.status(403).json({
        ok: false,
        code: 'SANDBOX_GM_RANKED_EXCLUDED',
        error: rankedExclusion.reason,
      });
      return;
    }

    const validated = sanitizeLeaderboardSyncInput((req.body || {}) as Record<string, unknown>);
    if (!validated.ok) {
      res.status(400).json({ ok: false, error: validated.error });
      return;
    }

    if (!ctx.store.leaderboardEntries) ctx.store.leaderboardEntries = {};
    const nowIso = new Date().toISOString();
    const sanitizedFields: string[] = [];

    let authoritativeCastleLevel = validated.castleLevel;
    let authoritativePower = parseBigIntWireSafe(validated.powerWire);
    if (!session.permissions.canUseGodmodeAndCheats) {
      const serverEconomyCastle = ctx.store.economyAccounts?.[session.commanderId]?.castleLevel;
      const serverCommanderCastle = ctx.store.commanders[session.commanderId]?.castleLevel;
      // Default to 1 for fresh accounts without prior authoritative castle progression.
      const authoritativeCap = Math.max(serverEconomyCastle ?? 1, serverCommanderCastle ?? 1);
      if (authoritativeCastleLevel > authoritativeCap) {
        authoritativeCastleLevel = authoritativeCap;
        sanitizedFields.push('castleLevel');
      }
      // Enforce progressive power ceiling aligned with authoritative castle level
      const maxPowerForCastle = BigInt(Math.max(1, authoritativeCastleLevel)) * 25_000_000_000_000n;
      if (authoritativePower > maxPowerForCastle) {
        authoritativePower = maxPowerForCastle;
        sanitizedFields.push('powerWire');
      }
    }

    if (sanitizedFields.length > 0) {
      ctx.opsCounters.antiCheatSanitizedWrites += 1;
      ctx.appendAuditEntry(
        createAuditEntry({
          eventType: 'SYNC_SANITIZED',
          actorEmail: session.email,
          actorRole: session.role,
          outcome: 'clamped',
          detail: `Clamped untrusted leaderboard sync fields [${sanitizedFields.join(', ')}] for ${session.commanderId}`,
        })
      );
    }

    const record = {
      commanderId: session.commanderId,
      commanderName: validated.commanderName,
      clanTag: validated.clanTag,
      castleLevel: authoritativeCastleLevel,
      powerWire: authoritativePower.toString(),
      monstersSlain: validated.monstersSlain,
      rankTier: getLeaderboardRankTier(authoritativeCastleLevel, authoritativePower),
      updatedAtIso: nowIso,
    };

    ctx.store.leaderboardEntries[session.commanderId] = record;
    ctx.persistStoreToDisk(ctx.store);

    const ranked = rankLeaderboardEntries(Object.values(ctx.store.leaderboardEntries), 'power');
    const myRank = ranked.findIndex((r) => r.commanderId === session.commanderId) + 1;

    res.json({
      ok: true,
      rank: myRank,
      sanitizedFields,
      entry: record,
      topPlayers: ranked.slice(0, 50).map((p, idx) => ({ ...p, rank: idx + 1 })),
    });
  });

  // 6. Authoritative Cultivation Crafting (Alchemy, Talisman, Artifact) Sync
  app.post('/api/online/progression/craft', async (req, res) => {
    const session = ctx.requireAuthenticatedSession(req, res);
    if (!session) return;
    if (!ctx.requireChargeSafeUnlocked(req, res, session.commanderId)) return;

    const body = (req.body || {}) as {
      recipeId?: unknown;
      focusDialPct?: unknown;
      idempotencyKey?: unknown;
    };
    const recipeId = typeof body.recipeId === 'string' ? body.recipeId.trim() : '';
    const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) {
      res.status(400).json({
        ok: false,
        code: 'UNKNOWN_CRAFT_RECIPE',
        error: 'Unknown crafting recipeId.',
      });
      return;
    }

    const focusDialPct =
      typeof body.focusDialPct === 'number' && Number.isFinite(body.focusDialPct)
        ? Math.max(0, Math.min(100, Math.round(body.focusDialPct)))
        : 50;
    const idempotencyKey =
      typeof body.idempotencyKey === 'string' && body.idempotencyKey.trim().length >= 8
        ? body.idempotencyKey.trim().slice(0, 96)
        : `craft_${session.commanderId}_${recipeId}_${crypto.randomUUID()}`;

    await ctx.withCommanderLock(session.commanderId, async () => {
      if (!ctx.store.craftingStatesByCommander) ctx.store.craftingStatesByCommander = {};
      const existing: PersistedCraftingProgressState = ctx.store.craftingStatesByCommander[
        session.commanderId
      ] ?? {
        materials: { spiritHerbs: 14, beastCores: 8, astralOres: 8 },
        totalCraftsCompleted: 0,
        processedIdempotencyKeys: [],
      };

      const processedKeys = existing.processedIdempotencyKeys ?? [];
      if (processedKeys.includes(idempotencyKey)) {
        res.json({
          ok: true,
          replayed: true,
          recipeId: recipe.id,
          discipline: recipe.discipline,
          outputType: recipe.outputType,
          purityPct: Math.min(100, Math.round(recipe.basePurityPct + focusDialPct * 0.14)),
          materials: existing.materials,
          totalCraftsCompleted: existing.totalCraftsCompleted,
        });
        return;
      }

      const bypassCosts = session.permissions.canUseGodmodeAndCheats;
      const hasMaterials =
        existing.materials.spiritHerbs >= recipe.materialCosts.spiritHerbs &&
        existing.materials.beastCores >= recipe.materialCosts.beastCores &&
        existing.materials.astralOres >= recipe.materialCosts.astralOres;

      if (!bypassCosts && !hasMaterials) {
        res.status(409).json({
          ok: false,
          code: 'INSUFFICIENT_CRAFT_MATERIALS',
          error: 'Insufficient Spirit Herbs, Beast Cores, or Astral Ores in authoritative store.',
          materials: existing.materials,
        });
        return;
      }

      const nextMaterials = bypassCosts
        ? { ...existing.materials }
        : {
            spiritHerbs: existing.materials.spiritHerbs - recipe.materialCosts.spiritHerbs,
            beastCores: existing.materials.beastCores - recipe.materialCosts.beastCores,
            astralOres: existing.materials.astralOres - recipe.materialCosts.astralOres,
          };
      const nextCount = existing.totalCraftsCompleted + 1;
      const nextState: PersistedCraftingProgressState = {
        materials: nextMaterials,
        totalCraftsCompleted: nextCount,
        processedIdempotencyKeys: [...processedKeys, idempotencyKey].slice(-64),
      };
      ctx.store.craftingStatesByCommander[session.commanderId] = nextState;
      ctx.persistStoreToDisk(ctx.store);

      res.json({
        ok: true,
        replayed: false,
        recipeId: recipe.id,
        discipline: recipe.discipline,
        outputType: recipe.outputType,
        purityPct: Math.min(100, Math.round(recipe.basePurityPct + focusDialPct * 0.14)),
        materials: nextMaterials,
        totalCraftsCompleted: nextCount,
      });
    });
  });

  // 7. Authoritative Sect Hierarchy & Dual Cultivation Bond Sync
  app.post('/api/online/progression/sect-action', async (req, res) => {
    const session = ctx.requireAuthenticatedSession(req, res);
    if (!session) return;
    if (!ctx.requireChargeSafeUnlocked(req, res, session.commanderId)) return;

    const body = (req.body || {}) as {
      actionType?: unknown;
      amount?: unknown;
      companionId?: unknown;
      idempotencyKey?: unknown;
    };
    const actionType =
      body.actionType === 'donate' ||
      body.actionType === 'promote' ||
      body.actionType === 'dual_cultivate' ||
      body.actionType === 'claim_vault'
        ? body.actionType
        : null;

    if (!actionType) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_SECT_ACTION',
        error: 'actionType must be donate, promote, dual_cultivate, or claim_vault.',
      });
      return;
    }

    if (actionType === 'donate') {
      if (
        typeof body.amount !== 'number' ||
        !Number.isFinite(body.amount) ||
        Math.floor(body.amount) < 10 ||
        Math.floor(body.amount) > 100_000
      ) {
        res.status(400).json({
          ok: false,
          code: 'INVALID_DONATION_AMOUNT',
          error: 'amount must be an integer between 10 and 100000 for Vault donations.',
        });
        return;
      }
    }

    const companionId =
      typeof body.companionId === 'string' && body.companionId.trim().length > 0
        ? body.companionId.trim()
        : undefined;
    if (
      companionId &&
      !DAO_COMPANION_CANDIDATES.some((candidate) => candidate.id === companionId)
    ) {
      res.status(400).json({
        ok: false,
        code: 'UNKNOWN_DAO_COMPANION',
        error: 'Unknown companionId for Dual Cultivation.',
      });
      return;
    }

    const idempotencyKey =
      typeof body.idempotencyKey === 'string' && body.idempotencyKey.trim().length >= 8
        ? body.idempotencyKey.trim().slice(0, 96)
        : `sect_${session.commanderId}_${actionType}_${crypto.randomUUID()}`;

    await ctx.withCommanderLock(session.commanderId, async () => {
      if (!ctx.store.sectStatesByCommander) ctx.store.sectStatesByCommander = {};
      const stored: PersistedSectProgressState = ctx.store.sectStatesByCommander[
        session.commanderId
      ] ?? {
        ...createInitialSectHierarchyState(),
        processedIdempotencyKeys: [],
      };
      const processedKeys = stored.processedIdempotencyKeys ?? [];
      if (processedKeys.includes(idempotencyKey)) {
        const { processedIdempotencyKeys: _ignored, ...cleanState } = stored;
        res.json({
          ok: true,
          replayed: true,
          actionType,
          message: 'Replayed idempotent Sect action.',
          sectState: cleanState,
        });
        return;
      }

      const { processedIdempotencyKeys: _prevKeys, ...baseSectState } = stored;
      const commanderRealm = ctx.store.commanders[session.commanderId]?.cultivationRealmIndex ?? 0;

      if (actionType === 'donate') {
        const donation = donateToSectVault(baseSectState, Math.floor(body.amount as number));
        if (!donation.success) {
          res.status(409).json({
            ok: false,
            code: 'SECT_ACTION_REJECTED',
            error: donation.message,
          });
          return;
        }
        ctx.store.sectStatesByCommander[session.commanderId] = {
          ...donation.updatedState,
          processedIdempotencyKeys: [...processedKeys, idempotencyKey].slice(-64),
        };
        ctx.persistStoreToDisk(ctx.store);
        res.json({
          ok: true,
          replayed: false,
          actionType,
          message: donation.message,
          sectState: donation.updatedState,
        });
        return;
      }

      if (actionType === 'claim_vault') {
        const claim = claimSectVaultMaterials(baseSectState);
        if (!claim.success) {
          res.status(409).json({
            ok: false,
            code: 'SECT_ACTION_REJECTED',
            error: claim.message,
          });
          return;
        }
        ctx.store.sectStatesByCommander[session.commanderId] = {
          ...claim.updatedState,
          processedIdempotencyKeys: [...processedKeys, idempotencyKey].slice(-64),
        };
        ctx.persistStoreToDisk(ctx.store);
        res.json({
          ok: true,
          replayed: false,
          actionType,
          claimedMaterials: claim.claimedMaterials,
          message: claim.message,
          sectState: claim.updatedState,
        });
        return;
      }

      if (actionType === 'promote') {
        const effectiveRealm = session.permissions.canUseGodmodeAndCheats ? 59 : commanderRealm;
        const promotion = attemptSectRankPromotion(baseSectState, effectiveRealm);
        if (!promotion.success) {
          res.status(409).json({
            ok: false,
            code: 'SECT_ACTION_REJECTED',
            error: promotion.message,
          });
          return;
        }
        ctx.store.sectStatesByCommander[session.commanderId] = {
          ...promotion.updatedState,
          processedIdempotencyKeys: [...processedKeys, idempotencyKey].slice(-64),
        };
        ctx.persistStoreToDisk(ctx.store);
        res.json({
          ok: true,
          replayed: false,
          actionType,
          message: promotion.message,
          sectState: promotion.updatedState,
        });
        return;
      }

      const prepped = companionId
        ? selectDualCultivationCompanion(baseSectState, companionId)
        : baseSectState;
      const sessionOutcome = executeDualCultivationSession(prepped);
      ctx.store.sectStatesByCommander[session.commanderId] = {
        ...sessionOutcome.updatedState,
        processedIdempotencyKeys: [...processedKeys, idempotencyKey].slice(-64),
      };
      ctx.persistStoreToDisk(ctx.store);
      res.json({
        ok: true,
        replayed: false,
        actionType,
        message: sessionOutcome.message,
        sectState: sessionOutcome.updatedState,
      });
    });
  });
}
