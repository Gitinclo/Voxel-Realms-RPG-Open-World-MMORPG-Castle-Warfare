/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { TerritorySectorCode } from './siegeNetProtocol';
import type { WeatherType } from './weather';

export type TacticalPingKind = 'ASSAULT' | 'DEFEND' | 'REGROUP' | 'BOSS' | 'BEACON';

export const ALLOWED_TACTICAL_PING_KINDS: readonly TacticalPingKind[] = [
  'ASSAULT',
  'DEFEND',
  'REGROUP',
  'BOSS',
  'BEACON',
] as const;

export const MAX_TACTICAL_PINGS = 24;
export const MAX_RECENT_GUILD_RALLIES = 20;
export const BEACON_CAPTURE_COOLDOWN_MS = 15_000;
export const MAX_GUILD_WAR_IDEMPOTENCY_KEYS = 256;

export interface SpiritBeaconState {
  id: string;
  name: string;
  sector: TerritorySectorCode;
  x: number;
  z: number;
  tier: number;
  ownerAllianceTag: string;
  ownerCommanderId: string;
  ownerCommanderName: string;
  capturedAtIso: string;
  cooldownUntilIso: string | null;
  defenseRating: number;
  captureCount: number;
  rewardWoodWire: string;
  rewardSteelWire: string;
  rewardDiamondsWire: string;
}

export interface GuildTacticalPing {
  id: string;
  sector: TerritorySectorCode;
  kind: TacticalPingKind;
  x: number;
  z: number;
  commanderId: string;
  commanderName: string;
  allianceTag: string;
  note: string;
  createdAtIso: string;
}

export interface GuildWarRallyRecord {
  id: string;
  sector: TerritorySectorCode;
  targetId: string;
  targetName: string;
  targetLevel: number;
  isWorldBoss: boolean;
  isRallyMode: boolean;
  weather: WeatherType;
  leaderCommanderId: string;
  leaderCommanderName: string;
  allianceTag: string;
  committedTroopsWire: string;
  effectivePowerWire: string;
  targetPowerWire: string;
  bossDamageWire: string;
  victory: boolean;
  warScoreDelta: number;
  lootWoodWire: string;
  lootSteelWire: string;
  lootCopperWire: string;
  lootDiamondsWire: string;
  expGainedWire: string;
  casualties: {
    shieldbearers: string;
    shooters: string;
    bombers: string;
  };
  resolvedAtIso: string;
}

export interface GuildWarAllianceStanding {
  allianceTag: string;
  warScore: number;
  beaconsControlled: number;
  ralliesWon: number;
  totalBossDamageWire: string;
  updatedAtIso: string;
}

export interface PersistedGuildWarState {
  beacons: SpiritBeaconState[];
  recentRallies: GuildWarRallyRecord[];
  tacticalPings: GuildTacticalPing[];
  standings: Record<string, GuildWarAllianceStanding>;
  processedIdempotencyKeys: string[];
  updatedAtIso: string;
}

export interface ResolveGuildWarRallyInput {
  rallyId: string;
  sector: TerritorySectorCode;
  targetId: string;
  targetName: string;
  targetLevel: number;
  isWorldBoss: boolean;
  isRallyMode: boolean;
  weather: WeatherType;
  castleLevel: number;
  heroAttackBonusPct: number;
  heroDefenseBonusPct: number;
  vipRallyBonusPct: number;
  shieldbearersCommitted: bigint;
  shootersCommitted: bigint;
  bombersCommitted: bigint;
  leaderCommanderId: string;
  leaderCommanderName: string;
  allianceTag: string;
  nowIso: string;
}

export const CANONICAL_SPIRIT_BEACONS: ReadonlyArray<{
  id: string;
  name: string;
  sector: TerritorySectorCode;
  x: number;
  z: number;
  tier: number;
  initialAllianceTag: string;
  defenseRating: number;
  rewardWoodWire: string;
  rewardSteelWire: string;
  rewardDiamondsWire: string;
}> = [
  {
    id: 'beacon-north-spire',
    name: 'North Aether Spire',
    sector: 'A2',
    x: 0,
    z: -48,
    tier: 3,
    initialAllianceTag: 'DAO',
    defenseRating: 240,
    rewardWoodWire: '18000',
    rewardSteelWire: '12000',
    rewardDiamondsWire: '25',
  },
  {
    id: 'beacon-east-leyline',
    name: 'Eastern Leyline Obelisk',
    sector: 'B3',
    x: 52,
    z: -8,
    tier: 2,
    initialAllianceTag: 'SOL',
    defenseRating: 180,
    rewardWoodWire: '14000',
    rewardSteelWire: '9500',
    rewardDiamondsWire: '18',
  },
  {
    id: 'beacon-south-bastion',
    name: 'Southern Citadel Pillar',
    sector: 'C2',
    x: -14,
    z: 46,
    tier: 2,
    initialAllianceTag: 'VALOR',
    defenseRating: 195,
    rewardWoodWire: '15000',
    rewardSteelWire: '10500',
    rewardDiamondsWire: '20',
  },
  {
    id: 'beacon-west-sanctum',
    name: 'Western Jade Sanctum',
    sector: 'B1',
    x: -52,
    z: -16,
    tier: 4,
    initialAllianceTag: 'DAO',
    defenseRating: 310,
    rewardWoodWire: '24000',
    rewardSteelWire: '16000',
    rewardDiamondsWire: '35',
  },
] as const;

export function sanitizeAllianceTag(raw: unknown): string {
  const cleaned = String(raw ?? 'SOL')
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 8);
  return cleaned || 'SOL';
}

export function sanitizeTacticalNote(raw: unknown): string {
  const cleaned = String(raw ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  return cleaned || 'Tactical marker deployed';
}

export function clampWorldCoord(value: unknown, fallback: number = 0): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(-240, Math.min(240, Math.round(num * 10) / 10));
}

export function parseNonNegativeBigIntWire(raw: unknown, maxCap: bigint): bigint {
  if (typeof raw === 'bigint') {
    if (raw < 0n) return 0n;
    return raw > maxCap ? maxCap : raw;
  }
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const floored = BigInt(Math.max(0, Math.floor(raw)));
    return floored > maxCap ? maxCap : floored;
  }
  if (typeof raw === 'string' && /^\d+$/.test(raw.trim())) {
    const parsed = BigInt(raw.trim());
    return parsed > maxCap ? maxCap : parsed;
  }
  return 0n;
}

export function createInitialGuildWarState(
  nowIso: string = new Date().toISOString()
): PersistedGuildWarState {
  const beacons: SpiritBeaconState[] = CANONICAL_SPIRIT_BEACONS.map((b) => ({
    id: b.id,
    name: b.name,
    sector: b.sector,
    x: b.x,
    z: b.z,
    tier: b.tier,
    ownerAllianceTag: b.initialAllianceTag,
    ownerCommanderId: `npc-warden-${b.id}`,
    ownerCommanderName: `${b.initialAllianceTag} Garrison`,
    capturedAtIso: nowIso,
    cooldownUntilIso: null,
    defenseRating: b.defenseRating,
    captureCount: 1,
    rewardWoodWire: b.rewardWoodWire,
    rewardSteelWire: b.rewardSteelWire,
    rewardDiamondsWire: b.rewardDiamondsWire,
  }));

  const standings: Record<string, GuildWarAllianceStanding> = {
    DAO: {
      allianceTag: 'DAO',
      warScore: 640,
      beaconsControlled: 2,
      ralliesWon: 3,
      totalBossDamageWire: '4850000',
      updatedAtIso: nowIso,
    },
    SOL: {
      allianceTag: 'SOL',
      warScore: 420,
      beaconsControlled: 1,
      ralliesWon: 2,
      totalBossDamageWire: '3120000',
      updatedAtIso: nowIso,
    },
    VALOR: {
      allianceTag: 'VALOR',
      warScore: 360,
      beaconsControlled: 1,
      ralliesWon: 1,
      totalBossDamageWire: '2490000',
      updatedAtIso: nowIso,
    },
  };

  return {
    beacons,
    recentRallies: [],
    tacticalPings: [],
    standings,
    processedIdempotencyKeys: [],
    updatedAtIso: nowIso,
  };
}

export function recomputeAllianceBeaconCounts(state: PersistedGuildWarState): void {
  for (const standing of Object.values(state.standings)) {
    standing.beaconsControlled = 0;
  }
  for (const beacon of state.beacons) {
    const tag = sanitizeAllianceTag(beacon.ownerAllianceTag);
    if (!state.standings[tag]) {
      state.standings[tag] = {
        allianceTag: tag,
        warScore: 0,
        beaconsControlled: 0,
        ralliesWon: 0,
        totalBossDamageWire: '0',
        updatedAtIso: state.updatedAtIso,
      };
    }
    state.standings[tag].beaconsControlled += 1;
  }
}

export function sortGuildWarStandings(
  standings: Record<string, GuildWarAllianceStanding>
): GuildWarAllianceStanding[] {
  return Object.values(standings).sort((a, b) => {
    if (b.warScore !== a.warScore) return b.warScore - a.warScore;
    if (b.beaconsControlled !== a.beaconsControlled) {
      return b.beaconsControlled - a.beaconsControlled;
    }
    return a.allianceTag.localeCompare(b.allianceTag);
  });
}

function getWeatherModifierBps(weather: WeatherType): {
  shieldBps: bigint;
  shooterBps: bigint;
  bomberBps: bigint;
} {
  switch (weather) {
    case 'storm':
      return { shieldBps: 10500n, shooterBps: 8800n, bomberBps: 11200n };
    case 'snow':
      return { shieldBps: 11000n, shooterBps: 9200n, bomberBps: 9400n };
    case 'rain':
      return { shieldBps: 10200n, shooterBps: 9500n, bomberBps: 10400n };
    default:
      return { shieldBps: 10000n, shooterBps: 10000n, bomberBps: 10000n };
  }
}

/**
 * Deterministic fixed-point (basis points = 10,000) Guild War Rally encounter resolver.
 * Mirrored in C++20 `ProgressionEconomyKernel.hpp` (`resolveGuildWarRallyFixedPoint`) so
 * web authoritative servers and native C++ shards compute identical damage & war scores.
 */
export function resolveGuildWarRallyEncounter(
  input: ResolveGuildWarRallyInput
): GuildWarRallyRecord {
  const safeLevel = Math.max(1, Math.min(1000, Math.trunc(input.targetLevel)));
  const safeCastle = Math.max(1, Math.min(200, Math.trunc(input.castleLevel)));
  const heroAtkBps = BigInt(
    10_000 + Math.max(0, Math.min(500, Math.trunc(input.heroAttackBonusPct))) * 100
  );
  const heroDefBps = BigInt(
    10_000 + Math.max(0, Math.min(500, Math.trunc(input.heroDefenseBonusPct))) * 100
  );
  const vipRallyBps = BigInt(
    10_000 + Math.max(0, Math.min(200, Math.trunc(input.vipRallyBonusPct))) * 100
  );
  const rallyMultBps = input.isRallyMode ? 22_500n : 10_000n;
  const weatherMods = getWeatherModifierBps(input.weather);

  const shieldScore = (input.shieldbearersCommitted * 120n * weatherMods.shieldBps) / 10_000n;
  const shooterScore = (input.shootersCommitted * 145n * weatherMods.shooterBps) / 10_000n;
  const bomberScore = (input.bombersCommitted * 175n * weatherMods.bomberBps) / 10_000n;
  const baseArmyPower = shieldScore + shooterScore + bomberScore;

  const castleScaleBps = BigInt(10_000 + safeCastle * 150);
  const effectivePower =
    (baseArmyPower * rallyMultBps * heroAtkBps * vipRallyBps * castleScaleBps) /
    (10_000n * 10_000n * 10_000n * 10_000n);

  const bossBase = input.isWorldBoss ? 420_000n : 85_000n;
  const levelBi = BigInt(safeLevel);
  const targetPower = bossBase + levelBi * levelBi * (input.isWorldBoss ? 480n : 120n);

  const victory = effectivePower >= targetPower;
  const bossDamage = effectivePower > targetPower * 3n ? targetPower * 3n : effectivePower;

  // Deterministic bounded casualty percentage (lower with higher defense bonus)
  const rawLossBps = victory ? 800n : 2400n;
  const mitigatedLossBps = (rawLossBps * 10_000n) / heroDefBps;
  const clampedLossBps =
    mitigatedLossBps < 200n ? 200n : mitigatedLossBps > 3500n ? 3500n : mitigatedLossBps;

  const shieldLoss = (input.shieldbearersCommitted * clampedLossBps) / 10_000n;
  const shooterLoss = (input.shootersCommitted * clampedLossBps) / 10_000n;
  const bomberLoss = (input.bombersCommitted * clampedLossBps) / 10_000n;

  const committedTroops =
    input.shieldbearersCommitted + input.shootersCommitted + input.bombersCommitted;

  // Bounded authoritative loot rewards (only credited on victory, small participation exp on defeat)
  const tierFactor = BigInt(Math.max(1, Math.min(25, Math.ceil(safeLevel / 20))));
  const lootWood = victory ? (input.isWorldBoss ? 35_000n : 12_000n) * tierFactor : 0n;
  const lootSteel = victory ? (input.isWorldBoss ? 24_000n : 8_000n) * tierFactor : 0n;
  const lootCopper = victory ? (input.isWorldBoss ? 18_000n : 6_000n) * tierFactor : 0n;
  const lootDiamonds = victory
    ? (input.isWorldBoss ? 45n : 12n) * BigInt(Math.min(5, Math.ceil(safeLevel / 100)))
    : 0n;
  const expGained = victory
    ? (input.isWorldBoss ? 45_000n : 12_500n) * tierFactor
    : 2_500n * tierFactor;

  const warScoreDelta = victory
    ? (input.isWorldBoss ? 220 : 90) + (input.isRallyMode ? 45 : 0)
    : 15;

  return {
    id: input.rallyId,
    sector: input.sector,
    targetId: input.targetId.slice(0, 64),
    targetName: input.targetName.slice(0, 80),
    targetLevel: safeLevel,
    isWorldBoss: input.isWorldBoss,
    isRallyMode: input.isRallyMode,
    weather: input.weather,
    leaderCommanderId: input.leaderCommanderId,
    leaderCommanderName: input.leaderCommanderName,
    allianceTag: sanitizeAllianceTag(input.allianceTag),
    committedTroopsWire: committedTroops.toString(),
    effectivePowerWire: effectivePower.toString(),
    targetPowerWire: targetPower.toString(),
    bossDamageWire: bossDamage.toString(),
    victory,
    warScoreDelta,
    lootWoodWire: lootWood.toString(),
    lootSteelWire: lootSteel.toString(),
    lootCopperWire: lootCopper.toString(),
    lootDiamondsWire: lootDiamonds.toString(),
    expGainedWire: expGained.toString(),
    casualties: {
      shieldbearers: shieldLoss.toString(),
      shooters: shooterLoss.toString(),
      bombers: bomberLoss.toString(),
    },
    resolvedAtIso: input.nowIso,
  };
}

export function applySpiritBeaconCapture(params: {
  state: PersistedGuildWarState;
  beaconId: string;
  commanderId: string;
  commanderName: string;
  allianceTag: string;
  nowMs: number;
}):
  | {
      ok: true;
      beacon: SpiritBeaconState;
      warScoreDelta: number;
      rewardWood: bigint;
      rewardSteel: bigint;
      rewardDiamonds: bigint;
    }
  | { ok: false; status: number; error: string } {
  const beacon = params.state.beacons.find((b) => b.id === params.beaconId);
  if (!beacon) {
    return { ok: false, status: 404, error: `Unknown Spirit Beacon "${params.beaconId}".` };
  }

  const cooldownUntilMs = beacon.cooldownUntilIso ? Date.parse(beacon.cooldownUntilIso) : 0;
  if (Number.isFinite(cooldownUntilMs) && cooldownUntilMs > params.nowMs) {
    const remainingSec = Math.ceil((cooldownUntilMs - params.nowMs) / 1000);
    return {
      ok: false,
      status: 429,
      error: `${beacon.name} is warded for ${remainingSec}s before another capture attempt.`,
    };
  }

  const tag = sanitizeAllianceTag(params.allianceTag);
  const nowIso = new Date(params.nowMs).toISOString();
  beacon.ownerAllianceTag = tag;
  beacon.ownerCommanderId = params.commanderId;
  beacon.ownerCommanderName = params.commanderName.slice(0, 64);
  beacon.capturedAtIso = nowIso;
  beacon.cooldownUntilIso = new Date(params.nowMs + BEACON_CAPTURE_COOLDOWN_MS).toISOString();
  beacon.captureCount += 1;

  const warScoreDelta = 80 + beacon.tier * 30;
  if (!params.state.standings[tag]) {
    params.state.standings[tag] = {
      allianceTag: tag,
      warScore: 0,
      beaconsControlled: 0,
      ralliesWon: 0,
      totalBossDamageWire: '0',
      updatedAtIso: nowIso,
    };
  }
  params.state.standings[tag].warScore += warScoreDelta;
  params.state.standings[tag].updatedAtIso = nowIso;
  params.state.updatedAtIso = nowIso;
  recomputeAllianceBeaconCounts(params.state);

  return {
    ok: true,
    beacon,
    warScoreDelta,
    rewardWood: BigInt(beacon.rewardWoodWire),
    rewardSteel: BigInt(beacon.rewardSteelWire),
    rewardDiamonds: BigInt(beacon.rewardDiamondsWire),
  };
}

export function appendTacticalPing(
  state: PersistedGuildWarState,
  ping: GuildTacticalPing
): GuildTacticalPing {
  state.tacticalPings = [ping, ...state.tacticalPings].slice(0, MAX_TACTICAL_PINGS);
  state.updatedAtIso = ping.createdAtIso;
  return ping;
}

export function recordGuildWarRallyOutcome(
  state: PersistedGuildWarState,
  rally: GuildWarRallyRecord
): void {
  state.recentRallies = [rally, ...state.recentRallies].slice(0, MAX_RECENT_GUILD_RALLIES);
  const tag = sanitizeAllianceTag(rally.allianceTag);
  if (!state.standings[tag]) {
    state.standings[tag] = {
      allianceTag: tag,
      warScore: 0,
      beaconsControlled: 0,
      ralliesWon: 0,
      totalBossDamageWire: '0',
      updatedAtIso: rally.resolvedAtIso,
    };
  }
  const standing = state.standings[tag];
  standing.warScore += rally.warScoreDelta;
  if (rally.victory) {
    standing.ralliesWon += 1;
  }
  standing.totalBossDamageWire = (
    BigInt(standing.totalBossDamageWire || '0') + BigInt(rally.bossDamageWire || '0')
  ).toString();
  standing.updatedAtIso = rally.resolvedAtIso;
  state.updatedAtIso = rally.resolvedAtIso;
}
