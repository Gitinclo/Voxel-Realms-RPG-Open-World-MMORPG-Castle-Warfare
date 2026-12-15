/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { TerritorySectorCode } from './siegeNetProtocol';
import type { WeatherType } from './weather';
import {
  type GuildWarAllianceStanding,
  sanitizeAllianceTag,
  sortGuildWarStandings,
} from './guildWarSystem';

export const BPS_SCALE = 10_000n;
export const DUNGEON_RAID_COOLDOWN_MS = 10_000;
export const PVP_ARENA_COOLDOWN_MS = 8_000;
export const DIPLOMACY_TREATY_COOLDOWN_MS = 10_000;
export const MAX_RAID_HISTORY = 24;
export const MAX_ARENA_MATCHES = 24;
export const MAX_ARENA_LADDER = 100;
export const MAX_DIPLOMACY_TREATIES = 32;
export const MAX_ARENA_IDEMPOTENCY_KEYS = 256;

export type DungeonBiomeId = 'frostfang_glacier' | 'obsidian_volcano' | 'solar_sanctum';
export type DungeonPartySize = 1 | 2 | 4;
export type PvpArenaMode = 'duel_1v1' | 'skirmish_3v3';
export type PvpOpponentTier = 'vanguard' | 'champion' | 'sovereign';
export type ArenaDivision = 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | 'Diamond' | 'Sovereign';
export type DiplomacyTreatyKind =
  'NON_AGGRESSION' | 'TRADE_CHARTER' | 'WAR_DECLARATION' | 'CEASEFIRE';

export const ALLOWED_PVP_ARENA_MODES: readonly PvpArenaMode[] = ['duel_1v1', 'skirmish_3v3'];
export const ALLOWED_PVP_OPPONENT_TIERS: readonly PvpOpponentTier[] = [
  'vanguard',
  'champion',
  'sovereign',
];
export const ALLOWED_DIPLOMACY_TREATY_KINDS: readonly DiplomacyTreatyKind[] = [
  'NON_AGGRESSION',
  'TRADE_CHARTER',
  'WAR_DECLARATION',
  'CEASEFIRE',
];

export interface BiomeDungeonDefinition {
  id: string;
  name: string;
  biome: DungeonBiomeId;
  biomeLabel: string;
  sector: TerritorySectorCode;
  x: number;
  z: number;
  bossName: string;
  bossTitle: string;
  recommendedLevel: number;
  phases: readonly string[];
  accentColorHex: number;
  baseBossPower: number;
  favoredWeather: WeatherType;
}

export interface PvpArenaLandmark {
  id: string;
  name: string;
  sector: TerritorySectorCode;
  x: number;
  z: number;
  accentColorHex: number;
}

export const CANONICAL_BIOME_DUNGEONS: readonly BiomeDungeonDefinition[] = [
  {
    id: 'dungeon-frostfang-vault',
    name: 'Frostfang Vault',
    biome: 'frostfang_glacier',
    biomeLabel: 'Glacier Tundra',
    sector: 'A1',
    x: -66,
    z: -54,
    bossName: 'Glacial Sovereign Vaelor',
    bossTitle: 'Rimeheart Arch-Warden',
    recommendedLevel: 15,
    phases: ['Permafrost Bulwark', 'Shattered Glacier Nova', 'Zero-Kelvin Reckoning'],
    accentColorHex: 0x38bdf8,
    baseBossPower: 180_000,
    favoredWeather: 'snow',
  },
  {
    id: 'dungeon-obsidian-rift',
    name: 'Obsidian Rift Citadel',
    biome: 'obsidian_volcano',
    biomeLabel: 'Volcanic Expanse',
    sector: 'C3',
    x: 68,
    z: -56,
    bossName: "Ashlord Krag'thul",
    bossTitle: 'Molten Forge Behemoth',
    recommendedLevel: 35,
    phases: ['Cinder Carapace', 'Magma Fissure Cascade', 'Obsidian Cataclysm'],
    accentColorHex: 0xf97316,
    baseBossPower: 420_000,
    favoredWeather: 'storm',
  },
  {
    id: 'dungeon-solar-sanctum',
    name: 'Solar Sanctum Crucible',
    biome: 'solar_sanctum',
    biomeLabel: 'Golden Plateau',
    sector: 'B3',
    x: -64,
    z: 62,
    bossName: 'Aurelian Phoenix Archon',
    bossTitle: 'Radiant Crown Ascendant',
    recommendedLevel: 60,
    phases: ['Sunflare Ward', 'Zenith Pillar Barrage', 'Eclipse Rebirth', 'Corona Judgement'],
    accentColorHex: 0xf59e0b,
    baseBossPower: 850_000,
    favoredWeather: 'clear',
  },
] as const;

export const PVP_ARENA_LANDMARK: PvpArenaLandmark = {
  id: 'arena-sovereign-coliseum',
  name: 'Sovereign Coliseum Arena',
  sector: 'B2',
  x: 64,
  z: 58,
  accentColorHex: 0xef4444,
};

export interface DungeonPhaseOutcome {
  phaseIndex: number;
  phaseName: string;
  cleared: boolean;
  damageDealtWire: string;
}

export interface DungeonRaidOutcome {
  id: string;
  dungeonId: string;
  dungeonName: string;
  biomeLabel: string;
  bossName: string;
  sector: TerritorySectorCode;
  commanderId: string;
  commanderName: string;
  allianceTag: string;
  partySize: DungeonPartySize;
  partySynergyBps: number;
  victory: boolean;
  phasesCleared: number;
  totalPhases: number;
  phaseBreakdown: DungeonPhaseOutcome[];
  attackerPowerWire: string;
  bossPowerWire: string;
  lootWoodWire: string;
  lootSteelWire: string;
  lootCopperWire: string;
  lootDiamondsWire: string;
  warScoreDelta: number;
  resolvedAtIso: string;
}

export interface ArenaLadderEntry {
  commanderId: string;
  commanderName: string;
  allianceTag: string;
  elo: number;
  division: ArenaDivision;
  wins: number;
  losses: number;
  winStreak: number;
  bestStreak: number;
  updatedAtIso: string;
}

export interface PvpArenaMatchOutcome {
  id: string;
  mode: PvpArenaMode;
  opponentTier: PvpOpponentTier;
  opponentName: string;
  opponentElo: number;
  commanderId: string;
  commanderName: string;
  allianceTag: string;
  victory: boolean;
  eloBefore: number;
  eloAfter: number;
  eloDelta: number;
  division: ArenaDivision;
  winStreak: number;
  attackerPowerWire: string;
  opponentPowerWire: string;
  rewardWoodWire: string;
  rewardSteelWire: string;
  rewardDiamondsWire: string;
  resolvedAtIso: string;
}

export interface AllianceDiplomacyTreaty {
  id: string;
  actorAllianceTag: string;
  targetAllianceTag: string;
  kind: DiplomacyTreatyKind;
  warScoreModifierBps: number;
  summary: string;
  enactedByCommanderId: string;
  enactedByName: string;
  enactedAtIso: string;
  expiresAtIso: string;
}

export interface TournamentMatchup {
  matchId: string;
  round: 'Qualification' | 'Quarterfinals' | 'Semifinals' | 'Crown Championship';
  seedA: number;
  allianceA: string;
  scoreA: number;
  seedB: number;
  allianceB: string;
  scoreB: number;
  leaderTag: string;
  status: 'LIVE' | 'SCHEDULED';
}

export interface SeasonalTournamentSnapshot {
  seasonId: string;
  seasonName: string;
  currentStage: 'Qualification' | 'Quarterfinals' | 'Semifinals' | 'Crown Championship';
  matchups: TournamentMatchup[];
  activeTreaties: AllianceDiplomacyTreaty[];
  updatedAtIso: string;
}

export interface PersistedDungeonArenaState {
  seasonId: string;
  seasonName: string;
  arenaLadder: Record<string, ArenaLadderEntry>;
  recentArenaMatches: PvpArenaMatchOutcome[];
  recentRaidRuns: DungeonRaidOutcome[];
  diplomacyTreaties: AllianceDiplomacyTreaty[];
  lastRaidByCommanderMs: Record<string, number>;
  lastArenaByCommanderMs: Record<string, number>;
  lastDiplomacyByAllianceMs: Record<string, number>;
  processedIdempotencyKeys: string[];
  updatedAtIso: string;
}

export function classifyArenaDivision(elo: number): ArenaDivision {
  if (elo >= 2200) return 'Sovereign';
  if (elo >= 1900) return 'Diamond';
  if (elo >= 1650) return 'Platinum';
  if (elo >= 1400) return 'Gold';
  if (elo >= 1150) return 'Silver';
  return 'Bronze';
}

export function getDungeonById(dungeonId: string): BiomeDungeonDefinition | null {
  return CANONICAL_BIOME_DUNGEONS.find((d) => d.id === dungeonId) ?? null;
}

export function normalizePartySize(raw: unknown): DungeonPartySize {
  if (raw === 4 || raw === '4') return 4;
  if (raw === 2 || raw === '2') return 2;
  return 1;
}

export function computePartySynergyBps(partySize: DungeonPartySize): number {
  if (partySize === 4) return 13_500;
  if (partySize === 2) return 11_500;
  return 10_000;
}

export function createInitialDungeonArenaState(
  nowIso = new Date().toISOString()
): PersistedDungeonArenaState {
  return {
    seasonId: 'S2026-W4',
    seasonName: 'Season IV — Obsidian Crown',
    arenaLadder: {
      'sovereign-han-jue': {
        commanderId: 'sovereign-han-jue',
        commanderName: 'Han Jue',
        allianceTag: 'DAO',
        elo: 2340,
        division: 'Sovereign',
        wins: 48,
        losses: 6,
        winStreak: 9,
        bestStreak: 14,
        updatedAtIso: nowIso,
      },
      'sovereign-aurelia': {
        commanderId: 'sovereign-aurelia',
        commanderName: 'Empress Aurelia',
        allianceTag: 'SOL',
        elo: 2085,
        division: 'Diamond',
        wins: 39,
        losses: 11,
        winStreak: 5,
        bestStreak: 10,
        updatedAtIso: nowIso,
      },
      'warlord-drake': {
        commanderId: 'warlord-drake',
        commanderName: 'Kaelen Ironcrown',
        allianceTag: 'VALOR',
        elo: 1790,
        division: 'Platinum',
        wins: 27,
        losses: 14,
        winStreak: 3,
        bestStreak: 7,
        updatedAtIso: nowIso,
      },
    },
    recentArenaMatches: [],
    recentRaidRuns: [],
    diplomacyTreaties: [
      {
        id: 'treaty-seed-sol-dao',
        actorAllianceTag: 'SOL',
        targetAllianceTag: 'DAO',
        kind: 'TRADE_CHARTER',
        warScoreModifierBps: 1000,
        summary: 'Shared Aether Caravan Charter (+10% war logistics bonus)',
        enactedByCommanderId: 'sovereign-aurelia',
        enactedByName: 'Empress Aurelia',
        enactedAtIso: nowIso,
        expiresAtIso: new Date(Date.parse(nowIso) + 7 * 86_400_000).toISOString(),
      },
    ],
    lastRaidByCommanderMs: {},
    lastArenaByCommanderMs: {},
    lastDiplomacyByAllianceMs: {},
    processedIdempotencyKeys: [],
    updatedAtIso: nowIso,
  };
}

/**
 * Deterministic fixed-point (10,000 bps) Elo rating delta mirrored in C++20.
 * Uses integer piecewise-linear expected score curve to prevent float drift.
 */
export function computeFixedPointEloDelta(params: {
  playerElo: number;
  opponentElo: number;
  victory: boolean;
  mode: PvpArenaMode;
}): number {
  const kFactor = params.mode === 'skirmish_3v3' ? 40 : 32;
  const diff = Math.max(-400, Math.min(400, Math.trunc(params.opponentElo - params.playerElo)));
  // Expected score in bps (1000..9000): 5000 - diff * 10
  const expectedBps = Math.max(1000, Math.min(9000, 5000 - diff * 10));
  const actualBps = params.victory ? 10_000 : 0;
  const rawDelta = Math.trunc(((actualBps - expectedBps) * kFactor) / 10_000);
  if (params.victory) return Math.max(6, rawDelta);
  return Math.min(-5, rawDelta);
}

export interface ResolveBiomeDungeonRaidInput {
  raidId: string;
  dungeon: BiomeDungeonDefinition;
  partySize: DungeonPartySize;
  weather: WeatherType;
  castleLevel: number;
  heroAttackBonusPct: number;
  shieldbearersCommitted: bigint;
  shootersCommitted: bigint;
  bombersCommitted: bigint;
  commanderId: string;
  commanderName: string;
  allianceTag: string;
  nowIso: string;
}

/**
 * Pure deterministic fixed-point (10,000 bps) multi-phase dungeon boss encounter resolver.
 */
export function resolveBiomeDungeonRaid(input: ResolveBiomeDungeonRaidInput): DungeonRaidOutcome {
  const castleLvl = BigInt(Math.max(1, Math.min(1000, Math.trunc(input.castleLevel))));
  const heroAtkBps = BigInt(
    Math.max(0, Math.min(50_000, Math.trunc(input.heroAttackBonusPct * 100)))
  );
  const partySynergyBps = computePartySynergyBps(input.partySize);
  const weatherAlignmentBps = input.weather === input.dungeon.favoredWeather ? 11_000n : 10_000n;

  const baseTroopPower =
    input.shieldbearersCommitted * 16n +
    input.shootersCommitted * 22n +
    input.bombersCommitted * 28n;
  const castleMultiplierBps = 10_000n + castleLvl * 180n;

  const attackerPower =
    (baseTroopPower *
      (BPS_SCALE + heroAtkBps) *
      BigInt(partySynergyBps) *
      castleMultiplierBps *
      weatherAlignmentBps) /
    (BPS_SCALE * BPS_SCALE * BPS_SCALE * BPS_SCALE);

  const bossPower = BigInt(input.dungeon.baseBossPower);
  const totalPhases = input.dungeon.phases.length;
  const phaseThreshold = bossPower / BigInt(totalPhases);

  let phasesCleared = 0;
  const phaseBreakdown: DungeonPhaseOutcome[] = [];
  for (let i = 0; i < totalPhases; i++) {
    const requiredForPhase = phaseThreshold * BigInt(i + 1);
    const cleared = attackerPower >= requiredForPhase;
    if (cleared) phasesCleared++;
    const phaseDamage =
      attackerPower >= requiredForPhase
        ? phaseThreshold
        : attackerPower > phaseThreshold * BigInt(i)
          ? attackerPower - phaseThreshold * BigInt(i)
          : 0n;
    phaseBreakdown.push({
      phaseIndex: i + 1,
      phaseName: input.dungeon.phases[i],
      cleared,
      damageDealtWire: phaseDamage.toString(),
    });
  }

  const victory = phasesCleared === totalPhases;
  const scaleFactor = BigInt(input.dungeon.recommendedLevel) * BigInt(input.partySize);
  const phaseRatioBps = BigInt(Math.trunc((phasesCleared * 10_000) / totalPhases));
  const rewardMultiplierBps = victory ? 12_500n : (phaseRatioBps * 4_500n) / BPS_SCALE;

  const lootWood = (scaleFactor * 900n * rewardMultiplierBps) / BPS_SCALE;
  const lootSteel = (scaleFactor * 650n * rewardMultiplierBps) / BPS_SCALE;
  const lootCopper = (scaleFactor * 420n * rewardMultiplierBps) / BPS_SCALE;
  const lootDiamonds = victory
    ? BigInt(12 + input.dungeon.recommendedLevel + input.partySize * 6)
    : BigInt(Math.max(0, phasesCleared * 2));

  const warScoreDelta = victory
    ? 60 + input.dungeon.recommendedLevel * 2 + input.partySize * 15
    : phasesCleared * 10;

  return {
    id: input.raidId,
    dungeonId: input.dungeon.id,
    dungeonName: input.dungeon.name,
    biomeLabel: input.dungeon.biomeLabel,
    bossName: input.dungeon.bossName,
    sector: input.dungeon.sector,
    commanderId: input.commanderId,
    commanderName: input.commanderName,
    allianceTag: sanitizeAllianceTag(input.allianceTag),
    partySize: input.partySize,
    partySynergyBps,
    victory,
    phasesCleared,
    totalPhases,
    phaseBreakdown,
    attackerPowerWire: attackerPower.toString(),
    bossPowerWire: bossPower.toString(),
    lootWoodWire: lootWood.toString(),
    lootSteelWire: lootSteel.toString(),
    lootCopperWire: lootCopper.toString(),
    lootDiamondsWire: lootDiamonds.toString(),
    warScoreDelta,
    resolvedAtIso: input.nowIso,
  };
}

export interface ResolvePvpArenaDuelInput {
  matchId: string;
  mode: PvpArenaMode;
  opponentTier: PvpOpponentTier;
  commanderId: string;
  commanderName: string;
  allianceTag: string;
  castleLevel: number;
  heroAttackBonusPct: number;
  troopsCommitted: bigint;
  currentEntry?: ArenaLadderEntry;
  nowIso: string;
}

const OPPONENT_PRESETS: Record<
  PvpOpponentTier,
  { name: string; elo: number; basePower: bigint; rewardMult: bigint }
> = {
  vanguard: {
    name: 'Vanguard Sentinel',
    elo: 1200,
    basePower: 140_000n,
    rewardMult: 1n,
  },
  champion: {
    name: 'Ironcrown Duelist',
    elo: 1680,
    basePower: 380_000n,
    rewardMult: 2n,
  },
  sovereign: {
    name: 'Astral Warlord',
    elo: 2150,
    basePower: 760_000n,
    rewardMult: 3n,
  },
};

export function resolvePvpArenaDuel(input: ResolvePvpArenaDuelInput): {
  match: PvpArenaMatchOutcome;
  updatedEntry: ArenaLadderEntry;
} {
  const preset = OPPONENT_PRESETS[input.opponentTier];
  const prev: ArenaLadderEntry = input.currentEntry ?? {
    commanderId: input.commanderId,
    commanderName: input.commanderName,
    allianceTag: sanitizeAllianceTag(input.allianceTag),
    elo: 1200,
    division: classifyArenaDivision(1200),
    wins: 0,
    losses: 0,
    winStreak: 0,
    bestStreak: 0,
    updatedAtIso: input.nowIso,
  };

  const modeBonusBps = input.mode === 'skirmish_3v3' ? 11_200n : 10_000n;
  const castleBps = 10_000n + BigInt(Math.max(1, Math.min(1000, input.castleLevel))) * 160n;
  const heroBps =
    10_000n + BigInt(Math.max(0, Math.min(50_000, Math.trunc(input.heroAttackBonusPct * 100))));

  const attackerPower =
    (input.troopsCommitted * 24n * castleBps * heroBps * modeBonusBps) /
    (BPS_SCALE * BPS_SCALE * BPS_SCALE);
  const opponentPower =
    input.mode === 'skirmish_3v3' ? (preset.basePower * 12_000n) / BPS_SCALE : preset.basePower;

  const victory = attackerPower >= opponentPower;
  const eloDelta = computeFixedPointEloDelta({
    playerElo: prev.elo,
    opponentElo: preset.elo,
    victory,
    mode: input.mode,
  });
  const eloAfter = Math.max(800, Math.min(3500, prev.elo + eloDelta));
  const division = classifyArenaDivision(eloAfter);
  const winStreak = victory ? prev.winStreak + 1 : 0;
  const bestStreak = Math.max(prev.bestStreak, winStreak);

  const modeScale = input.mode === 'skirmish_3v3' ? 2n : 1n;
  const rewardWood = victory ? 12_000n * preset.rewardMult * modeScale : 2_000n;
  const rewardSteel = victory ? 8_500n * preset.rewardMult * modeScale : 1_200n;
  const rewardDiamonds = victory
    ? 10n * preset.rewardMult * modeScale + BigInt(Math.min(winStreak, 5) * 2)
    : 2n;

  const updatedEntry: ArenaLadderEntry = {
    commanderId: input.commanderId,
    commanderName: input.commanderName.slice(0, 64),
    allianceTag: sanitizeAllianceTag(input.allianceTag),
    elo: eloAfter,
    division,
    wins: prev.wins + (victory ? 1 : 0),
    losses: prev.losses + (victory ? 0 : 1),
    winStreak,
    bestStreak,
    updatedAtIso: input.nowIso,
  };

  const match: PvpArenaMatchOutcome = {
    id: input.matchId,
    mode: input.mode,
    opponentTier: input.opponentTier,
    opponentName: preset.name,
    opponentElo: preset.elo,
    commanderId: input.commanderId,
    commanderName: updatedEntry.commanderName,
    allianceTag: updatedEntry.allianceTag,
    victory,
    eloBefore: prev.elo,
    eloAfter,
    eloDelta,
    division,
    winStreak,
    attackerPowerWire: attackerPower.toString(),
    opponentPowerWire: opponentPower.toString(),
    rewardWoodWire: rewardWood.toString(),
    rewardSteelWire: rewardSteel.toString(),
    rewardDiamondsWire: rewardDiamonds.toString(),
    resolvedAtIso: input.nowIso,
  };

  return { match, updatedEntry };
}

export function sortArenaLadder(ladder: Record<string, ArenaLadderEntry>): ArenaLadderEntry[] {
  return Object.values(ladder)
    .sort((a, b) => b.elo - a.elo || b.wins - a.wins || a.commanderId.localeCompare(b.commanderId))
    .slice(0, MAX_ARENA_LADDER);
}

export function getTreatyModifierBps(kind: DiplomacyTreatyKind): number {
  switch (kind) {
    case 'WAR_DECLARATION':
      return 2000;
    case 'TRADE_CHARTER':
      return 1000;
    case 'NON_AGGRESSION':
      return 500;
    case 'CEASEFIRE':
      return 0;
  }
}

export function getTreatySummary(
  kind: DiplomacyTreatyKind,
  actorTag: string,
  targetTag: string
): string {
  switch (kind) {
    case 'NON_AGGRESSION':
      return `${actorTag} & ${targetTag} Non-Aggression Pact (+5% defense stability)`;
    case 'TRADE_CHARTER':
      return `${actorTag} & ${targetTag} Trade Charter (+10% war supply bonus)`;
    case 'WAR_DECLARATION':
      return `${actorTag} declared Seasonal War on ${targetTag} (+20% battle stakes)`;
    case 'CEASEFIRE':
      return `${actorTag} & ${targetTag} Ceasefire Accord (hostilities paused)`;
  }
}

export function applyAllianceDiplomacyTreaty(params: {
  state: PersistedDungeonArenaState;
  treatyId: string;
  actorAllianceTag: string;
  targetAllianceTag: string;
  kind: DiplomacyTreatyKind;
  commanderId: string;
  commanderName: string;
  nowMs: number;
}):
  { ok: true; treaty: AllianceDiplomacyTreaty } | { ok: false; status: 400 | 429; error: string } {
  const actorTag = sanitizeAllianceTag(params.actorAllianceTag);
  const targetTag = sanitizeAllianceTag(params.targetAllianceTag);

  if (actorTag === targetTag) {
    return {
      ok: false,
      status: 400,
      error: 'An alliance cannot enact a diplomatic treaty with itself.',
    };
  }

  const lastAt = params.state.lastDiplomacyByAllianceMs[actorTag] ?? 0;
  if (lastAt > 0 && params.nowMs - lastAt < DIPLOMACY_TREATY_COOLDOWN_MS) {
    const remainingSec = Math.ceil((DIPLOMACY_TREATY_COOLDOWN_MS - (params.nowMs - lastAt)) / 1000);
    return {
      ok: false,
      status: 429,
      error: `Alliance diplomacy envoy is on cooldown (${remainingSec}s remaining).`,
    };
  }

  const nowIso = new Date(params.nowMs).toISOString();
  const expiresAtIso = new Date(params.nowMs + 7 * 86_400_000).toISOString();
  const treaty: AllianceDiplomacyTreaty = {
    id: params.treatyId,
    actorAllianceTag: actorTag,
    targetAllianceTag: targetTag,
    kind: params.kind,
    warScoreModifierBps: getTreatyModifierBps(params.kind),
    summary: getTreatySummary(params.kind, actorTag, targetTag),
    enactedByCommanderId: params.commanderId,
    enactedByName: params.commanderName.slice(0, 64),
    enactedAtIso: nowIso,
    expiresAtIso,
  };

  // Replace existing active treaty between the same ordered/unordered pair
  const pairMatches = (t: AllianceDiplomacyTreaty) =>
    (t.actorAllianceTag === actorTag && t.targetAllianceTag === targetTag) ||
    (t.actorAllianceTag === targetTag && t.targetAllianceTag === actorTag);

  params.state.diplomacyTreaties = [
    treaty,
    ...params.state.diplomacyTreaties.filter((t) => !pairMatches(t)),
  ].slice(0, MAX_DIPLOMACY_TREATIES);
  params.state.lastDiplomacyByAllianceMs[actorTag] = params.nowMs;
  params.state.updatedAtIso = nowIso;

  return { ok: true, treaty };
}

/**
 * Deterministically builds the seasonal 4-stage guild war tournament bracket
 * from live alliance standings and active diplomacy treaties.
 */
export function buildSeasonalTournamentSnapshot(params: {
  standings: Record<string, GuildWarAllianceStanding>;
  arenaState: PersistedDungeonArenaState;
}): SeasonalTournamentSnapshot {
  const sorted = sortGuildWarStandings(params.standings);
  const ensureSeed = (idx: number, fallbackTag: string): GuildWarAllianceStanding =>
    sorted[idx] ?? {
      allianceTag: fallbackTag,
      warScore: 0,
      beaconsControlled: 0,
      ralliesWon: 0,
      totalBossDamageWire: '0',
      updatedAtIso: params.arenaState.updatedAtIso,
    };

  const s1 = ensureSeed(0, 'SOL');
  const s2 = ensureSeed(1, 'DAO');
  const s3 = ensureSeed(2, 'VALOR');
  const s4 = ensureSeed(3, 'AETHER');

  const topScore = s1.warScore;
  const currentStage: SeasonalTournamentSnapshot['currentStage'] =
    topScore >= 5000
      ? 'Crown Championship'
      : topScore >= 3000
        ? 'Semifinals'
        : topScore >= 1500
          ? 'Quarterfinals'
          : 'Qualification';

  const matchups: TournamentMatchup[] = [
    {
      matchId: `${params.arenaState.seasonId}-SF1`,
      round: 'Semifinals',
      seedA: 1,
      allianceA: s1.allianceTag,
      scoreA: s1.warScore,
      seedB: 4,
      allianceB: s4.allianceTag,
      scoreB: s4.warScore,
      leaderTag: s1.warScore >= s4.warScore ? s1.allianceTag : s4.allianceTag,
      status: 'LIVE',
    },
    {
      matchId: `${params.arenaState.seasonId}-SF2`,
      round: 'Semifinals',
      seedA: 2,
      allianceA: s2.allianceTag,
      scoreA: s2.warScore,
      seedB: 3,
      allianceB: s3.allianceTag,
      scoreB: s3.warScore,
      leaderTag: s2.warScore >= s3.warScore ? s2.allianceTag : s3.allianceTag,
      status: 'LIVE',
    },
    {
      matchId: `${params.arenaState.seasonId}-FINAL`,
      round: 'Crown Championship',
      seedA: 1,
      allianceA: s1.allianceTag,
      scoreA: s1.warScore,
      seedB: 2,
      allianceB: s2.allianceTag,
      scoreB: s2.warScore,
      leaderTag: s1.warScore >= s2.warScore ? s1.allianceTag : s2.allianceTag,
      status: currentStage === 'Crown Championship' ? 'LIVE' : 'SCHEDULED',
    },
  ];

  return {
    seasonId: params.arenaState.seasonId,
    seasonName: params.arenaState.seasonName,
    currentStage,
    matchups,
    activeTreaties: params.arenaState.diplomacyTreaties,
    updatedAtIso: params.arenaState.updatedAtIso,
  };
}
