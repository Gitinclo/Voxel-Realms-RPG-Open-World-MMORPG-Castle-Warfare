/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Hero, HeroRarity, ResourceNode, ResourceType, TroopType } from '../types/game';
import { MAX_CASTLE_LEVEL } from './math';

export interface HeroRaritySpec {
  rarity: HeroRarity;
  label: string;
  powerMultiplier: number;
  basePower: bigint;
  weightBps: number; // Out of 10,000 basis points
  ascendBaseDiamondCost: bigint;
  accentHex: string;
}

export const HERO_RARITY_ORDER: readonly HeroRarity[] = [
  'common',
  'rare',
  'epic',
  'legendary',
  'mythic',
  'divine',
];

export const HERO_RARITY_SPECS: Record<HeroRarity, HeroRaritySpec> = {
  common: {
    rarity: 'common',
    label: 'Common',
    powerMultiplier: 1.0,
    basePower: 450_000n,
    weightBps: 4500,
    ascendBaseDiamondCost: 150n,
    accentHex: '#94a3b8',
  },
  rare: {
    rarity: 'rare',
    label: 'Rare',
    powerMultiplier: 1.45,
    basePower: 1_250_000n,
    weightBps: 3000,
    ascendBaseDiamondCost: 300n,
    accentHex: '#38bdf8',
  },
  epic: {
    rarity: 'epic',
    label: 'Epic',
    powerMultiplier: 2.25,
    basePower: 3_400_000n,
    weightBps: 1500,
    ascendBaseDiamondCost: 600n,
    accentHex: '#c084fc',
  },
  legendary: {
    rarity: 'legendary',
    label: 'Legendary',
    powerMultiplier: 3.75,
    basePower: 8_200_000n,
    weightBps: 700,
    ascendBaseDiamondCost: 1200n,
    accentHex: '#f59e0b',
  },
  mythic: {
    rarity: 'mythic',
    label: 'Mythic',
    powerMultiplier: 6.5,
    basePower: 15_500_000n,
    weightBps: 250,
    ascendBaseDiamondCost: 2200n,
    accentHex: '#fb7185',
  },
  divine: {
    rarity: 'divine',
    label: 'Divine',
    powerMultiplier: 12.0,
    basePower: 28_000_000n,
    weightBps: 50,
    ascendBaseDiamondCost: 3600n,
    accentHex: '#fde047',
  },
};

export const HERO_SUMMON_SINGLE_DIAMOND_COST = 300n;
export const HERO_SUMMON_TEN_DIAMOND_COST = 2_700n;
export const HERO_LEGENDARY_PITY_THRESHOLD = 30;
export const HERO_DIVINE_PITY_THRESHOLD = 80;
export const HERO_MAX_STAR_RANK = 5;

export interface HeroPityState {
  totalPulls: number;
  pullsSinceLegendary: number;
  pullsSinceDivine: number;
}

export interface HeroArchetypeTemplate {
  code: string;
  name: string;
  title: string;
  avatarIcon: string;
  troopSpecialty: TroopType;
  skillName: string;
  skillDesc: string;
  minRarity: HeroRarity;
}

export const HERO_SUMMON_POOL: readonly HeroArchetypeTemplate[] = [
  {
    code: 'vanguard_sentinel',
    name: 'Garrick Ironwall',
    title: 'Citadel Bastion',
    avatarIcon: '🛡️',
    troopSpecialty: 'shieldbearer',
    skillName: 'Aegis Phalanx',
    skillDesc: 'Fortifies frontline shieldbearers with +35% damage mitigation during rallies.',
    minRarity: 'common',
  },
  {
    code: 'ranger_falcon',
    name: 'Seraphina Gale',
    title: 'Skywatch Marksman',
    avatarIcon: '🏹',
    troopSpecialty: 'shooter',
    skillName: 'Piercing Starfall',
    skillDesc: 'Unleashes long-range volley strikes with heightened critical armor penetration.',
    minRarity: 'common',
  },
  {
    code: 'sapper_ember',
    name: 'Torin Blackpowder',
    title: 'Siege Artificer',
    avatarIcon: '💣',
    troopSpecialty: 'bomber',
    skillName: 'Breach Detonation',
    skillDesc: 'Increases wall demolition damage and inflicts splash shock on enemy garrisons.',
    minRarity: 'rare',
  },
  {
    code: 'valkyrie_aether',
    name: 'Aurelia Dawnblade',
    title: 'Radiant Marshal',
    avatarIcon: '⚔️',
    troopSpecialty: 'shieldbearer',
    skillName: 'Solar Rampart',
    skillDesc: 'Calls down an HDR solar barrier boosting allied troop HP and defense.',
    minRarity: 'epic',
  },
  {
    code: 'astral_tempest',
    name: 'Kaelen Stormweaver',
    title: 'Arcane Sovereign',
    avatarIcon: '⚡',
    troopSpecialty: 'shooter',
    skillName: 'Tempest Convergence',
    skillDesc: 'Chains high-voltage arcs across enemy cohorts during storm weather.',
    minRarity: 'legendary',
  },
  {
    code: 'celestial_empress',
    name: 'Xuanji Celestial',
    title: 'Primordial Dao Arbiter',
    avatarIcon: '👑',
    troopSpecialty: 'bomber',
    skillName: 'Heavenly Starfall Decree',
    skillDesc: 'Shatters enemy formation buffs and multiplies rally siege damage across all tiers.',
    minRarity: 'mythic',
  },
];

function deterministicHash32(seed: string): number {
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  // SplitMix-style avalanche
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b) >>> 0;
  hash ^= hash >>> 13;
  hash = Math.imul(hash, 0xc2b2ae35) >>> 0;
  hash ^= hash >>> 16;
  return hash >>> 0;
}

export function rollHeroRarityFromSeed(
  seedHash: number,
  pullsSinceLegendary: number,
  pullsSinceDivine: number
): HeroRarity {
  if (pullsSinceDivine + 1 >= HERO_DIVINE_PITY_THRESHOLD) {
    return 'divine';
  }
  if (pullsSinceLegendary + 1 >= HERO_LEGENDARY_PITY_THRESHOLD) {
    const roll = seedHash % 1000;
    if (roll < 70) return 'divine';
    if (roll < 300) return 'mythic';
    return 'legendary';
  }

  const bucket = seedHash % 10_000;
  if (bucket < 50) return 'divine';
  if (bucket < 300) return 'mythic';
  if (bucket < 1000) return 'legendary';
  if (bucket < 2500) return 'epic';
  if (bucket < 5500) return 'rare';
  return 'common';
}

export function buildSummonedHero(rarity: HeroRarity, pullNumber: number, seedHash: number): Hero {
  const rarityIdx = HERO_RARITY_ORDER.indexOf(rarity);
  const eligible = HERO_SUMMON_POOL.filter(
    (tpl) => HERO_RARITY_ORDER.indexOf(tpl.minRarity) <= rarityIdx
  );
  const template = eligible[seedHash % eligible.length] ?? HERO_SUMMON_POOL[0];
  const spec = HERO_RARITY_SPECS[rarity];
  const scaleFactor = 1 + rarityIdx * 0.45;
  const baseAttack = Math.round(35 * scaleFactor);
  const baseDefense = Math.round(32 * scaleFactor);
  const baseHp = Math.round(40 * scaleFactor);
  const baseRally = Math.round(18 * scaleFactor);

  return {
    id: `hero_${template.code}_${rarity}_${pullNumber}_${(seedHash % 9973).toString(36)}`,
    name: template.name,
    title: `${spec.label} ${template.title}`,
    rarity,
    level: Math.min(100, 10 + rarityIdx * 12),
    star: 1,
    power: spec.basePower,
    avatarIcon: template.avatarIcon,
    troopSpecialty: template.troopSpecialty,
    statBonus: {
      attackBonusPct: baseAttack,
      defenseBonusPct: baseDefense,
      hpBonusPct: baseHp,
      rallyBonusPct: baseRally,
    },
    skillName: template.skillName,
    skillDesc: template.skillDesc,
  };
}

export function executeDeterministicHeroSummonBatch(params: {
  commanderId: string;
  pity: HeroPityState;
  count: 1 | 10;
  salt?: string;
}): {
  summoned: Hero[];
  nextPity: HeroPityState;
  diamondCost: bigint;
} {
  let totalPulls = Math.max(0, Math.floor(params.pity.totalPulls));
  let pullsSinceLegendary = Math.max(0, Math.floor(params.pity.pullsSinceLegendary));
  let pullsSinceDivine = Math.max(0, Math.floor(params.pity.pullsSinceDivine));
  const summoned: Hero[] = [];

  for (let i = 0; i < params.count; i += 1) {
    const pullIndex = totalPulls + 1;
    const hash = deterministicHash32(
      `${params.commanderId}:pull:${pullIndex}:${params.salt ?? 'altar_v1'}`
    );
    const rarity = rollHeroRarityFromSeed(hash, pullsSinceLegendary, pullsSinceDivine);
    summoned.push(buildSummonedHero(rarity, pullIndex, hash));

    totalPulls = pullIndex;
    if (rarity === 'divine') {
      pullsSinceDivine = 0;
      pullsSinceLegendary = 0;
    } else if (rarity === 'mythic' || rarity === 'legendary') {
      pullsSinceLegendary = 0;
      pullsSinceDivine += 1;
    } else {
      pullsSinceLegendary += 1;
      pullsSinceDivine += 1;
    }
  }

  return {
    summoned,
    nextPity: {
      totalPulls,
      pullsSinceLegendary,
      pullsSinceDivine,
    },
    diamondCost:
      params.count === 10 ? HERO_SUMMON_TEN_DIAMOND_COST : HERO_SUMMON_SINGLE_DIAMOND_COST,
  };
}

export function getHeroAscensionDiamondCost(hero: Pick<Hero, 'rarity' | 'star'>): bigint {
  const spec = HERO_RARITY_SPECS[hero.rarity] ?? HERO_RARITY_SPECS.common;
  const clampedStar = Math.max(1, Math.min(HERO_MAX_STAR_RANK, Math.floor(hero.star)));
  return spec.ascendBaseDiamondCost * BigInt(clampedStar);
}

export function computeAscendedHero(hero: Hero): Hero {
  if (hero.star >= HERO_MAX_STAR_RANK) {
    return hero;
  }
  const nextStar = Math.min(HERO_MAX_STAR_RANK, hero.star + 1);
  return {
    ...hero,
    star: nextStar,
    level: Math.min(100, hero.level + 5),
    power: (hero.power * 135n) / 100n,
    statBonus: {
      attackBonusPct: Math.round(hero.statBonus.attackBonusPct * 1.25),
      defenseBonusPct: Math.round(hero.statBonus.defenseBonusPct * 1.25),
      hpBonusPct: Math.round(hero.statBonus.hpBonusPct * 1.25),
      rallyBonusPct: Math.round(hero.statBonus.rallyBonusPct * 1.22),
    },
  };
}

// ============================================================================
// Resource Gathering Points (Lv 1..10) Depletion, Harvest & Respawn Kernel
// ============================================================================

export interface ResourceNodeHarvestResult {
  nodeId: string;
  resourceType: ResourceType;
  harvestedAmount: bigint;
  remainingCapacity: bigint;
  depleted: boolean;
  respawnAtIso: string | null;
}

export function computeResourceNodeHarvest(params: {
  node: Pick<
    ResourceNode,
    'id' | 'type' | 'level' | 'totalCapacity' | 'remainingCapacity' | 'gatherRatePerSec'
  >;
  durationSec: number;
  weatherYieldMultiplier: number;
  nowMs?: number;
}): ResourceNodeHarvestResult {
  const clampedDuration = Math.max(1, Math.min(600, Math.floor(params.durationSec)));
  const clampedWeather = Math.max(0.5, Math.min(2.5, params.weatherYieldMultiplier));
  const scaledBps = BigInt(Math.round(clampedWeather * 100));
  const rawYield = (params.node.gatherRatePerSec * BigInt(clampedDuration) * scaledBps) / 100n;
  const harvestedAmount =
    rawYield > params.node.remainingCapacity ? params.node.remainingCapacity : rawYield;
  const remainingCapacity =
    params.node.remainingCapacity > harvestedAmount
      ? params.node.remainingCapacity - harvestedAmount
      : 0n;
  const depleted = remainingCapacity === 0n;
  const nowMs = params.nowMs ?? Date.now();
  const respawnDelayMs = (30 + Math.max(1, Math.min(10, params.node.level)) * 15) * 1000;

  return {
    nodeId: params.node.id,
    resourceType: params.node.type,
    harvestedAmount,
    remainingCapacity,
    depleted,
    respawnAtIso: depleted ? new Date(nowMs + respawnDelayMs).toISOString() : null,
  };
}

// ============================================================================
// Global Leaderboard Ranking System (Lossless BigInt Power Sorting)
// ============================================================================

export type LeaderboardSortMetric = 'power' | 'castle' | 'monsters';

export type LeaderboardRankTier =
  'Sovereign' | 'Grand Marshal' | 'Warlord' | 'Commander' | 'Vanguard';

export interface ServerLeaderboardEntry {
  commanderId: string;
  commanderName: string;
  clanTag: string;
  castleLevel: number;
  powerWire: string;
  monstersSlain: number;
  rankTier: LeaderboardRankTier;
  updatedAtIso: string;
}

export function parseBigIntWireSafe(raw: string | undefined | null): bigint {
  if (!raw || !/^\d{1,30}$/.test(raw)) {
    return 0n;
  }
  try {
    return BigInt(raw);
  } catch {
    return 0n;
  }
}

export function getLeaderboardRankTier(castleLevel: number, power: bigint): LeaderboardRankTier {
  if (castleLevel >= 90 || power >= 1_000_000_000_000n) return 'Sovereign';
  if (castleLevel >= 65 || power >= 10_000_000_000n) return 'Grand Marshal';
  if (castleLevel >= 35 || power >= 500_000_000n) return 'Warlord';
  if (castleLevel >= 15 || power >= 25_000_000n) return 'Commander';
  return 'Vanguard';
}

export function rankLeaderboardEntries(
  entries: readonly ServerLeaderboardEntry[],
  sortBy: LeaderboardSortMetric = 'power'
): ServerLeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    const powerA = parseBigIntWireSafe(a.powerWire);
    const powerB = parseBigIntWireSafe(b.powerWire);
    if (sortBy === 'castle') {
      if (b.castleLevel !== a.castleLevel) return b.castleLevel - a.castleLevel;
      if (powerB !== powerA) return powerB > powerA ? 1 : -1;
      return b.monstersSlain - a.monstersSlain;
    }
    if (sortBy === 'monsters') {
      if (b.monstersSlain !== a.monstersSlain) return b.monstersSlain - a.monstersSlain;
      if (powerB !== powerA) return powerB > powerA ? 1 : -1;
      return b.castleLevel - a.castleLevel;
    }
    if (powerB !== powerA) return powerB > powerA ? 1 : -1;
    if (b.castleLevel !== a.castleLevel) return b.castleLevel - a.castleLevel;
    return b.monstersSlain - a.monstersSlain;
  });
}

export function sanitizeLeaderboardSyncInput(raw: Record<string, unknown>):
  | {
      ok: true;
      commanderName: string;
      clanTag: string;
      castleLevel: number;
      powerWire: string;
      monstersSlain: number;
      rankTier: LeaderboardRankTier;
    }
  | { ok: false; error: string } {
  const nameRaw = typeof raw.commanderName === 'string' ? raw.commanderName.trim() : '';
  const clanRaw = typeof raw.clanTag === 'string' ? raw.clanTag.trim().toUpperCase() : 'SOL';
  const castleLevel =
    typeof raw.castleLevel === 'number' && Number.isInteger(raw.castleLevel) ? raw.castleLevel : -1;
  const monstersSlain =
    typeof raw.monstersSlain === 'number' && Number.isInteger(raw.monstersSlain)
      ? raw.monstersSlain
      : -1;
  const powerWire = typeof raw.powerWire === 'string' ? raw.powerWire.trim() : '';

  if (nameRaw.length < 2 || nameRaw.length > 48) {
    return { ok: false, error: 'commanderName must be 2..48 characters.' };
  }
  if (!/^[A-Z0-9_-]{2,8}$/.test(clanRaw)) {
    return { ok: false, error: 'clanTag must be 2..8 uppercase alphanumeric characters.' };
  }
  if (castleLevel < 0 || castleLevel > MAX_CASTLE_LEVEL) {
    return {
      ok: false,
      error: `castleLevel must be an integer between 0 and ${MAX_CASTLE_LEVEL}.`,
    };
  }
  if (!/^\d{1,30}$/.test(powerWire)) {
    return {
      ok: false,
      error: 'powerWire must be a non-negative integer digit string (1..30 digits).',
    };
  }
  if (monstersSlain < 0 || monstersSlain > 10_000_000) {
    return { ok: false, error: 'monstersSlain must be an integer between 0 and 10,000,000.' };
  }

  const power = BigInt(powerWire);
  return {
    ok: true,
    commanderName: nameRaw,
    clanTag: clanRaw,
    castleLevel,
    powerWire,
    monstersSlain,
    rankTier: getLeaderboardRankTier(castleLevel, power),
  };
}
