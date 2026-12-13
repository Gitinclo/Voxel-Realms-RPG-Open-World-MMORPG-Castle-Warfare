/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Open-World Cultivation Systems:
 * 1. Mortal Lifespan & Immortal Five Decays of Heaven & Man (天人五衰)
 * 2. Static Ecological Realm Zones (non-scaled world geography)
 * 3. Realm-Suppressed Secret Realms (capped portals where Dao Foundation shines)
 * 4. Versioned Bilingual JSON Cultivation Data Pack Exporter
 */

import type {
  AnyCultivationPath,
  CultivationDataPackExport,
  CultivationLifespanState,
  CultivationNomenclaturePreset,
  CultivationPath,
  EcologicalRealmZone,
  LifespanStatusEvaluation,
  PlayerCultivationState,
  SecretRealmExpeditionResult,
  SecretRealmSpec,
} from '../types/cultivation';
import {
  ALL_CULTIVATION_PATH_LIST,
  ALL_PATHS_META,
  CULTIVATION_PATH_LIST,
  LUOSHU_LAYERS,
  MACRO_TIER_LIST,
  MACRO_TIER_META,
  MAX_REALM_INDEX,
  PATH_LAYER_NAMES,
  getLuoshuLayerMeta,
  getRealmsForPath,
} from './cultivationRealmsData';

export const IMMORTAL_DECAY_CYCLE_YEARS = 10_000;
export const MAX_FIVE_DECAYS_STACKS = 5;

export function createInitialLifespanState(): CultivationLifespanState {
  return {
    ageYears: 18,
    bonusLifespanYears: 0,
    immortalDecayCycleYears: 0,
    immortalDecayStacks: 0,
    longevityElixirsUsed: 0,
    lastPurificationYear: 18,
  };
}

/**
 * Deterministic Mortal lifespan ceiling per Major Realm (M01 = 120 yrs .. M20 = 100,000 yrs).
 */
const MORTAL_LIFESPAN_TABLE: readonly number[] = [
  120, 145, 180, 220, 270, 340, 420, 560, 720, 950, 1_300, 1_800, 2_600, 3_800, 5_500, 8_500,
  14_000, 25_000, 50_000, 100_000,
];

export function getBaseMaxLifespanForRealm(realmIndex: number): number {
  const clamped = Math.max(0, Math.min(MAX_REALM_INDEX, Math.trunc(realmIndex)));
  if (clamped < 20) {
    return MORTAL_LIFESPAN_TABLE[clamped];
  }
  return 999_999_999; // Immortal / Dao sentinel
}

export function evaluateLifespanStatus(
  highestRealmIndex: number,
  lifespanInput?: CultivationLifespanState,
  alchemyRealmIndex = 0
): LifespanStatusEvaluation {
  const clampedRealm = Math.max(0, Math.min(MAX_REALM_INDEX, Math.trunc(highestRealmIndex)));
  const ls = lifespanInput ?? createInitialLifespanState();

  // Plane III — Dao Realm (D01–D20): Eternal Epoch-Transcendent
  if (clampedRealm >= 40) {
    return {
      mode: 'dao_eternal',
      ageYears: Math.max(18, Math.floor(ls.ageYears)),
      maxLifespanYears: 999_999_999,
      remainingYears: 999_999_999,
      utilizationPct: 0,
      decayStacks: 0,
      decayCycleProgressPct: 0,
      riskLevel: 'stable',
      riskLabel: 'Epoch-Transcendent · Eternal',
      passiveRateMultiplier: 1.0,
      vitalityBottleneckActive: false,
      actionHint: 'Your Dao Source transcends mortal lifespans and the Five Decays.',
    };
  }

  // Plane II — Immortal Realm (I01–I20): Five Decays of Heaven & Man (天人五衰)
  if (clampedRealm >= 20) {
    const stacks = Math.max(
      0,
      Math.min(MAX_FIVE_DECAYS_STACKS, Math.trunc(ls.immortalDecayStacks))
    );
    const cyclePct = Math.min(
      100,
      Math.max(0, Math.round((ls.immortalDecayCycleYears / IMMORTAL_DECAY_CYCLE_YEARS) * 100))
    );
    const passiveRateMultiplier = Number(Math.max(0.3, 1 - stacks * 0.14).toFixed(2));
    const bottleneck = stacks >= 4;
    const riskLevel = stacks >= 3 ? 'critical' : stacks >= 1 ? 'caution' : 'stable';
    const riskLabel =
      stacks === 0
        ? 'Five Decays · Clear (0/5)'
        : stacks < 3
          ? `Five Decays · Caution (${stacks}/5)`
          : `Five Decays · Critical (${stacks}/5)`;

    return {
      mode: 'immortal_five_decays',
      ageYears: Math.max(18, Math.floor(ls.ageYears)),
      maxLifespanYears: IMMORTAL_DECAY_CYCLE_YEARS,
      remainingYears: Math.max(
        0,
        IMMORTAL_DECAY_CYCLE_YEARS - Math.floor(ls.immortalDecayCycleYears)
      ),
      utilizationPct: cyclePct,
      decayStacks: stacks,
      decayCycleProgressPct: cyclePct,
      riskLevel,
      riskLabel,
      passiveRateMultiplier,
      vitalityBottleneckActive: bottleneck,
      actionHint:
        stacks > 0
          ? 'Perform Dao Purification or consume a Longevity Elixir to cleanse Five Decays stacks.'
          : 'Immortal essence is clear; keep Soul & Mind harmonized before the 10,000-year calamity cycle.',
    };
  }

  // Plane I — Mortal Realm (M01–M20): Finite Lifespan Budget
  const alchemyBonusYears = Math.max(0, Math.trunc(alchemyRealmIndex)) * 25;
  const maxLifespanYears =
    getBaseMaxLifespanForRealm(clampedRealm) +
    Math.max(0, ls.bonusLifespanYears) +
    alchemyBonusYears;
  const ageYears = Math.max(18, Math.floor(ls.ageYears));
  const remainingYears = Math.max(0, maxLifespanYears - ageYears);
  const utilizationPct = Math.min(
    100,
    Math.round((ageYears / Math.max(1, maxLifespanYears)) * 100)
  );
  const bottleneck = remainingYears <= 0;
  const riskLevel =
    bottleneck || utilizationPct >= 92 ? 'critical' : utilizationPct >= 75 ? 'caution' : 'stable';
  const riskLabel = bottleneck
    ? 'Lifespan Bottleneck · Critical'
    : riskLevel === 'caution'
      ? 'Aging Pressure · Caution'
      : 'Vitality · Stable';
  const passiveRateMultiplier = bottleneck ? 0.35 : riskLevel === 'caution' ? 0.85 : 1.0;

  return {
    mode: 'mortal_lifespan',
    ageYears,
    maxLifespanYears,
    remainingYears,
    utilizationPct,
    decayStacks: 0,
    decayCycleProgressPct: 0,
    riskLevel,
    riskLabel,
    passiveRateMultiplier,
    vitalityBottleneckActive: bottleneck,
    actionHint: bottleneck
      ? 'Lifespan ceiling reached — consume a Longevity Elixir or break through to the next Major Realm to restore full cultivation speed.'
      : 'Break through Major Realms or refine Longevity Elixirs to extend mortal lifespan.',
  };
}

export function advanceLifespanByYears(
  lifespanInput: CultivationLifespanState | undefined,
  highestRealmIndex: number,
  deltaYears: number
): CultivationLifespanState {
  const safeDelta = Math.max(0, Math.floor(deltaYears));
  const base = lifespanInput ?? createInitialLifespanState();
  if (safeDelta === 0) return base;

  const clampedRealm = Math.max(0, Math.min(MAX_REALM_INDEX, Math.trunc(highestRealmIndex)));
  const nextAge = base.ageYears + safeDelta;

  if (clampedRealm >= 20 && clampedRealm < 40) {
    const totalCycle = base.immortalDecayCycleYears + safeDelta;
    const newlyTriggeredStacks = Math.floor(totalCycle / IMMORTAL_DECAY_CYCLE_YEARS);
    const remainderCycle = totalCycle % IMMORTAL_DECAY_CYCLE_YEARS;
    return {
      ...base,
      ageYears: nextAge,
      immortalDecayCycleYears: remainderCycle,
      immortalDecayStacks: Math.min(
        MAX_FIVE_DECAYS_STACKS,
        base.immortalDecayStacks + newlyTriggeredStacks
      ),
    };
  }

  return {
    ...base,
    ageYears: nextAge,
  };
}

export function consumeLongevityElixir(
  state: PlayerCultivationState,
  highestRealmIndex: number
): {
  success: boolean;
  spiritStoneCost: bigint;
  updatedState: PlayerCultivationState;
  message: string;
} {
  const isImmortal = highestRealmIndex >= 20 && highestRealmIndex < 40;
  const isDao = highestRealmIndex >= 40;
  if (isDao) {
    return {
      success: false,
      spiritStoneCost: 0n,
      updatedState: state,
      message: 'Dao Realm cultivators already possess Epoch-Transcendent longevity.',
    };
  }

  const cost = isImmortal ? 5_000n : 500n;
  const stones = state.spiritStones ?? 0n;
  if (stones < cost) {
    return {
      success: false,
      spiritStoneCost: cost,
      updatedState: state,
      message: `Need ${cost.toLocaleString()} Spirit Stones to refine and consume a Longevity Elixir.`,
    };
  }

  const alchemyRealm = state.specialtyPaths?.alchemy?.realmIndex ?? 0;
  const ls = state.lifespan ?? createInitialLifespanState();

  if (isImmortal) {
    const nextStacks = Math.max(0, ls.immortalDecayStacks - 2);
    const nextCycle = Math.floor(ls.immortalDecayCycleYears * 0.5);
    return {
      success: true,
      spiritStoneCost: cost,
      updatedState: {
        ...state,
        spiritStones: stones - cost,
        lifespan: {
          ...ls,
          immortalDecayStacks: nextStacks,
          immortalDecayCycleYears: nextCycle,
          longevityElixirsUsed: ls.longevityElixirsUsed + 1,
        },
      },
      message: `Longevity Elixir consumed! Five Decays reduced to ${nextStacks}/5 and calamity cycle calmed.`,
    };
  }

  const addedYears = 120 + alchemyRealm * 15;
  return {
    success: true,
    spiritStoneCost: cost,
    updatedState: {
      ...state,
      spiritStones: stones - cost,
      lifespan: {
        ...ls,
        bonusLifespanYears: ls.bonusLifespanYears + addedYears,
        longevityElixirsUsed: ls.longevityElixirsUsed + 1,
      },
    },
    message: `Longevity Elixir consumed! Extended Mortal Lifespan ceiling by +${addedYears} years.`,
  };
}

export function performDaoPurification(
  state: PlayerCultivationState,
  highestRealmIndex: number
): {
  success: boolean;
  spiritStoneCost: bigint;
  updatedState: PlayerCultivationState;
  message: string;
} {
  const cost = 1_500n;
  const stones = state.spiritStones ?? 0n;
  if (stones < cost) {
    return {
      success: false,
      spiritStoneCost: cost,
      updatedState: state,
      message: `Need ${cost.toLocaleString()} Spirit Stones to open a Dao Purification array.`,
    };
  }

  const ls = state.lifespan ?? createInitialLifespanState();
  const soulMindAvg = Math.floor((state.paths.soul.realmIndex + state.paths.mind.realmIndex) / 2);

  if (highestRealmIndex >= 20 && highestRealmIndex < 40) {
    const cleanseCount = soulMindAvg >= 25 ? 3 : soulMindAvg >= 15 ? 2 : 1;
    const nextStacks = Math.max(0, ls.immortalDecayStacks - cleanseCount);
    return {
      success: true,
      spiritStoneCost: cost,
      updatedState: {
        ...state,
        spiritStones: stones - cost,
        lifespan: {
          ...ls,
          immortalDecayStacks: nextStacks,
          immortalDecayCycleYears: Math.max(0, ls.immortalDecayCycleYears - 3_500),
          lastPurificationYear: ls.ageYears,
        },
      },
      message: `Dao Purification complete! Cleansed ${ls.immortalDecayStacks - nextStacks} Five Decays stack(s) via Soul-Mind resonance.`,
    };
  }

  const vitalityRestore = 45 + Math.min(120, soulMindAvg * 5);
  return {
    success: true,
    spiritStoneCost: cost,
    updatedState: {
      ...state,
      spiritStones: stones - cost,
      lifespan: {
        ...ls,
        bonusLifespanYears: ls.bonusLifespanYears + vitalityRestore,
        lastPurificationYear: ls.ageYears,
      },
    },
    message: `Dao Purification complete! Harmonized meridians and restored +${vitalityRestore} years of mortal vitality.`,
  };
}

// ============================================================================
// STATIC ECOLOGICAL REALM ZONES (No lazy level-scaling!)
// ============================================================================
export const ECOLOGICAL_REALM_ZONES: readonly EcologicalRealmZone[] = [
  {
    id: 'zone_mortal_outer_wilds',
    name: 'Outer Spirit Wilds',
    chineseName: '凡界外荒',
    cleanEnglishName: 'Outer Mortal Wilds',
    era: 'mortal',
    minRealmIndex: 0,
    maxRealmIndex: 4,
    energyDensityMult: 1.0,
    ambientHazardLabel: 'Calm Mortal Qi',
    description:
      'Verdant starter basins and bamboo herb valleys suited for Qi Sensing through Qi Gathering (M01–M05).',
    accentColor: '#38bdf8',
    icon: '🌿',
  },
  {
    id: 'zone_spiritual_mountains',
    name: 'Azure Spirit Peaks',
    chineseName: '青灵仙脉',
    cleanEnglishName: 'Spiritual Mountain Range',
    era: 'mortal',
    minRealmIndex: 5,
    maxRealmIndex: 11,
    energyDensityMult: 1.8,
    ambientHazardLabel: 'Dense Vein Pressure',
    description:
      'High-altitude sect mountain chains rich in liquefied Spirit Veins for Foundation and Golden Core cultivators (M06–M12).',
    accentColor: '#22d3ee',
    icon: '⛰️',
  },
  {
    id: 'zone_tribulation_wastes',
    name: 'Forbidden Tribulation Wastes',
    chineseName: '渡劫禁墟',
    cleanEnglishName: 'Forbidden Tribulation Wastes',
    era: 'mortal',
    minRealmIndex: 12,
    maxRealmIndex: 19,
    energyDensityMult: 3.2,
    ambientHazardLabel: 'Lightning Storms',
    description:
      'Shattered ancient continents where Nascent Soul through Mahayana Peak cultivators temper against heavenly storms (M13–M20).',
    accentColor: '#818cf8',
    icon: '⛈️',
  },
  {
    id: 'zone_celestial_citadel',
    name: 'Celestial Star Citadel',
    chineseName: '仙界星阙',
    cleanEnglishName: 'Celestial Star Citadel',
    era: 'immortal',
    minRealmIndex: 20,
    maxRealmIndex: 29,
    energyDensityMult: 6.5,
    ambientHazardLabel: 'Immortal Pressure',
    description:
      'Floating jade star-continents saturated with Immortal Essence for Loose Immortal through Immortal King cultivators (I01–I10).',
    accentColor: '#fbbf24',
    icon: '🏛️',
  },
  {
    id: 'zone_primordial_void',
    name: 'Primordial Immortal Void',
    chineseName: '太初仙渊',
    cleanEnglishName: 'Primordial Immortal Void',
    era: 'immortal',
    minRealmIndex: 30,
    maxRealmIndex: 39,
    energyDensityMult: 12.0,
    ambientHazardLabel: 'Spatial Shear',
    description:
      'Deep astral rifts where Immortal Emperors and Quasi-Sages sever cosmic laws before the Dao Gate (I11–I20).',
    accentColor: '#f59e0b',
    icon: '🌌',
  },
  {
    id: 'zone_chaos_dao_expanse',
    name: 'Chaos Dao Expanse',
    chineseName: '混沌道海',
    cleanEnglishName: 'Chaos Dao Expanse',
    era: 'dao',
    minRealmIndex: 40,
    maxRealmIndex: 59,
    energyDensityMult: 24.0,
    ambientHazardLabel: 'Primal Chaos Tide',
    description:
      'Formless sea of raw Dao Source beyond universes for Heavenly Dao Saints through Limitless Grandmist Supremes (D01–D20).',
    accentColor: '#d946ef',
    icon: '♾️',
  },
];

export function getEcologicalZoneById(zoneId?: string): EcologicalRealmZone {
  return ECOLOGICAL_REALM_ZONES.find((z) => z.id === zoneId) ?? ECOLOGICAL_REALM_ZONES[0];
}

export function evaluateZonePressure(
  playerHighestRealmIndex: number,
  zone: EcologicalRealmZone,
  lawRealmIndex = 0
): {
  status: 'optimal' | 'underleveled' | 'dominant';
  statusLabel: string;
  effectiveEnergyMult: number;
  realmGap: number;
  warningText: string | null;
} {
  const clampedRealm = Math.max(0, Math.min(MAX_REALM_INDEX, Math.trunc(playerHighestRealmIndex)));
  const lawMitigation = Math.min(2, Math.floor(Math.max(0, lawRealmIndex) / 10));

  if (clampedRealm < zone.minRealmIndex) {
    const gap = Math.max(1, zone.minRealmIndex - clampedRealm - lawMitigation);
    // Still gives a small risky incentive, capped so under-leveled players can't exploit Dao zones
    const cappedMult = Number(
      Math.max(0.5, zone.energyDensityMult / Math.pow(2.2, gap)).toFixed(2)
    );
    return {
      status: 'underleveled',
      statusLabel: `High Pressure · -${gap} Realm Gap`,
      effectiveEnergyMult: cappedMult,
      realmGap: gap,
      warningText: `Ambient realm pressure suppresses absorption efficiency here (recommended index ${zone.minRealmIndex + 1}+).`,
    };
  }

  if (clampedRealm > zone.maxRealmIndex + 4) {
    return {
      status: 'dominant',
      statusLabel: 'Zone Mastered · Calm',
      effectiveEnergyMult: zone.energyDensityMult,
      realmGap: 0,
      warningText: null,
    };
  }

  return {
    status: 'optimal',
    statusLabel: `Optimal Resonance · ${zone.energyDensityMult.toFixed(1)}x`,
    effectiveEnergyMult: zone.energyDensityMult,
    realmGap: 0,
    warningText: null,
  };
}

// ============================================================================
// REALM-SUPPRESSED SECRET REALMS (Capped portals where Dao Foundation wins!)
// ============================================================================
export const SECRET_REALMS: readonly SecretRealmSpec[] = [
  {
    id: 'secret_outer_herb_grotto',
    name: 'Misty Herb Grotto',
    chineseName: '迷雾药窟',
    cleanEnglishName: 'Misty Herb Grotto',
    era: 'mortal',
    realmCapIndex: 4, // M05
    minEntryRealmIndex: 0,
    recommendedFoundationMult: 1.05,
    baseDifficultyScore: 115,
    rewardSpiritStones: 450n,
    rewardFragments: 2,
    rewardPillId: 'pill_qi_condensation',
    description:
      'A veiled valley portal that suppresses all visitors to M05 max. Ideal for testing early multi-path synergy.',
    lore: 'Left behind by an wandering herb sage who valued pure foundations over brute cultivation age.',
    icon: '🌱',
  },
  {
    id: 'secret_ancient_foundation_ruins',
    name: 'Ancient Foundation Ruins',
    chineseName: '古筑基秘境',
    cleanEnglishName: 'Ancient Foundation Ruins',
    era: 'mortal',
    realmCapIndex: 7, // M08
    minEntryRealmIndex: 2,
    recommendedFoundationMult: 1.15,
    baseDifficultyScore: 165,
    rewardSpiritStones: 1_200n,
    rewardFragments: 4,
    rewardPillId: 'pill_foundation',
    description:
      'Strict M08 suppression barrier. Higher-realm masters are clamped to M08—only Dao Foundation % and Limit-Break layers tip the scales.',
    lore: 'Every pillar bears carved Luoshu diagrams that strip away borrowed power.',
    icon: '🗿',
  },
  {
    id: 'secret_golden_core_sword_tomb',
    name: 'Golden Core Sword Tomb',
    chineseName: '金丹剑冢',
    cleanEnglishName: 'Golden Core Sword Tomb',
    era: 'mortal',
    realmCapIndex: 10, // M11
    minEntryRealmIndex: 6,
    recommendedFoundationMult: 1.25,
    baseDifficultyScore: 225,
    rewardSpiritStones: 3_500n,
    rewardFragments: 6,
    rewardPillId: 'pill_core_condense',
    description:
      'Strict M11 Golden Core cap. Weapon Intent, Talisman Seals, and Extreme Limit-Break foundations excel against the Sword Wills.',
    lore: 'Ten thousand broken blades hum in judgment of every intruder.',
    icon: '⚔️',
  },
  {
    id: 'secret_nascent_void_palace',
    name: 'Nascent Void Palace',
    chineseName: '元婴虚殿',
    cleanEnglishName: 'Nascent Void Palace',
    era: 'mortal',
    realmCapIndex: 15, // M16
    minEntryRealmIndex: 10,
    recommendedFoundationMult: 1.35,
    baseDifficultyScore: 310,
    rewardSpiritStones: 9_000n,
    rewardFragments: 10,
    rewardPillId: 'pill_nascent_soul',
    description:
      'Strict M16 spatial lock. Soul, Mind, and Puppet constructs shine when raw mortal Qi is normalized.',
    lore: 'A drifting spatial palace anchored between the Mortal Continent and the Celestial Gate.',
    icon: '🏯',
  },
  {
    id: 'secret_true_immortal_star_vault',
    name: 'True Immortal Star Vault',
    chineseName: '真仙星库',
    cleanEnglishName: 'True Immortal Star Vault',
    era: 'immortal',
    realmCapIndex: 25, // I06
    minEntryRealmIndex: 20,
    recommendedFoundationMult: 1.45,
    baseDifficultyScore: 420,
    rewardSpiritStones: 30_000n,
    rewardFragments: 18,
    rewardPillId: 'pill_celestial_immortal',
    description:
      'Immortal Plane vault capped at I06. Tests whether an Immortal forged genuine Extreme Foundations before ascending.',
    lore: 'Sealed by starlight arrays that recognize only balanced Dao foundations.',
    icon: '⭐',
  },
  {
    id: 'secret_quasi_saint_dao_library',
    name: 'Quasi-Saint Dao Library',
    chineseName: '准圣道藏',
    cleanEnglishName: 'Quasi-Saint Dao Library',
    era: 'immortal',
    realmCapIndex: 34, // I15
    minEntryRealmIndex: 28,
    recommendedFoundationMult: 1.6,
    baseDifficultyScore: 560,
    rewardSpiritStones: 95_000n,
    rewardFragments: 32,
    rewardPillId: 'pill_chaos_origin',
    description:
      'High-Immortal archive capped at I15. Demands Law & Element mastery, synced multi-path resonance, and Supreme Foundations.',
    lore: 'Houses jade slips inscribed with Primordial Dao fragments.',
    icon: '📚',
  },
];

export function evaluateSecretRealmExpedition(
  state: PlayerCultivationState,
  secretRealmId: string,
  activePath: AnyCultivationPath
): SecretRealmExpeditionResult {
  const spec = SECRET_REALMS.find((r) => r.id === secretRealmId) ?? SECRET_REALMS[0];
  const isCore = (CULTIVATION_PATH_LIST as readonly string[]).includes(activePath);
  const prog = isCore
    ? state.paths[activePath as CultivationPath]
    : state.specialtyPaths?.[
        activePath as keyof NonNullable<PlayerCultivationState['specialtyPaths']>
      ];

  const playerRealm = prog?.realmIndex ?? state.paths.qi.realmIndex;
  const playerLayer = prog?.layer ?? 1;
  const daoFoundation = prog?.daoFoundationMult ?? 1.0;

  const effectiveClampedRealmIndex = Math.min(playerRealm, spec.realmCapIndex);
  const wasSuppressed = playerRealm > spec.realmCapIndex;

  // Base clamped realm score (normalized around cap)
  const realmRatio = (effectiveClampedRealmIndex + 1) / (spec.realmCapIndex + 1);
  const baseRealmScore = 100 * realmRatio + (playerLayer - 1) * 3.5;

  // Multi-path resonance + Craft/Law contribution (rewards true multi-path breadth)
  const coreRealms = CULTIVATION_PATH_LIST.map((p) => state.paths[p].realmIndex);
  const minCore = Math.min(...coreRealms);
  const maxCore = Math.max(...coreRealms);
  const syncedBonusPct = maxCore - minCore <= 1 ? 22 : maxCore - minCore <= 3 ? 12 : 4;
  const craftLawBonusPct =
    Math.min(18, (state.specialtyPaths?.talisman?.realmIndex ?? 0) * 1.2) +
    Math.min(18, (state.specialtyPaths?.puppet?.realmIndex ?? 0) * 1.2) +
    Math.min(24, (state.specialtyPaths?.law?.realmIndex ?? 0) * 1.5);

  const foundationContributionPct = Math.round((daoFoundation - 1) * 100);
  const resonanceContributionPct = Math.round(syncedBonusPct + craftLawBonusPct);

  const effectivePlayerScore = Math.round(
    baseRealmScore * daoFoundation * (1 + resonanceContributionPct / 100)
  );
  const requiredScore = spec.baseDifficultyScore;
  const success = playerRealm >= spec.minEntryRealmIndex && effectivePlayerScore >= requiredScore;

  if (playerRealm < spec.minEntryRealmIndex) {
    return {
      success: false,
      secretRealmId: spec.id,
      effectiveClampedRealmIndex,
      wasSuppressed: false,
      effectivePlayerScore,
      requiredScore,
      foundationContributionPct,
      resonanceContributionPct,
      rewardSpiritStones: 0n,
      rewardFragments: 0,
      rewardPillId: null,
      summary: `Entry denied — minimum realm index ${spec.minEntryRealmIndex + 1} required to stabilize the portal.`,
    };
  }

  return {
    success,
    secretRealmId: spec.id,
    effectiveClampedRealmIndex,
    wasSuppressed,
    effectivePlayerScore,
    requiredScore,
    foundationContributionPct,
    resonanceContributionPct,
    rewardSpiritStones: success ? spec.rewardSpiritStones : 0n,
    rewardFragments: success ? spec.rewardFragments : 0,
    rewardPillId: success ? spec.rewardPillId : null,
    summary: success
      ? `Secret Realm Cleared! Clamped score ${effectivePlayerScore} vs ${requiredScore} (${wasSuppressed ? 'Realm Suppressed to cap — Dao Foundation prevailed' : 'Unclamped entry'}). Earned +${spec.rewardSpiritStones.toLocaleString()} Spirit Stones & +${spec.rewardFragments} Scripture Fragments.`
      : `Expedition Repelled (${effectivePlayerScore}/${requiredScore}). Push Extreme Limit-Break layers (L10–L15) or harmonize Craft/Law paths to raise your clamped score.`,
  };
}

// ============================================================================
// EXPORTABLE BILINGUAL JSON CULTIVATION DATA PACK
// ============================================================================
export function buildCultivationDataPackExport(options: {
  scope: 'active_path' | 'all_paths' | 'full_snapshot';
  activePath: AnyCultivationPath;
  preset: CultivationNomenclaturePreset;
  cultivation?: PlayerCultivationState;
  exportedAt?: string;
}): CultivationDataPackExport {
  const { scope, activePath, preset, cultivation } = options;
  const exportedAt = options.exportedAt ?? new Date().toISOString();
  const selectedPaths: readonly AnyCultivationPath[] =
    scope === 'active_path' ? [activePath] : ALL_CULTIVATION_PATH_LIST;

  const pack: CultivationDataPackExport = {
    schemaVersion: 'voxel-realms-cultivation-pack/v2.0',
    exportedAt,
    preset,
    scope,
    macroTiers: MACRO_TIER_LIST.map((era) => MACRO_TIER_META[era]),
    luoshuLayers: LUOSHU_LAYERS.map((l) => getLuoshuLayerMeta(l.layer)),
    paths: selectedPaths.map((p) => {
      const realms = getRealmsForPath(p);
      return {
        meta: ALL_PATHS_META[p],
        layerNames: PATH_LAYER_NAMES[p],
        realms: realms.map((r) => ({
          index: r.index,
          realmCode: r.realmCode,
          era: r.era,
          name: r.name,
          chineseName: r.chineseName,
          cleanEnglishName: r.cleanEnglishName ?? r.name,
          subArc: r.subArc,
          lifespanOrEraLabel: r.lifespanOrEraLabel,
          worldUnlock: r.worldUnlock,
          basePowerMultiplier: r.basePowerMultiplier,
          baseQiPerLayer: r.baseQiPerLayer.toString(),
          tribulationRounds: r.tribulationRounds,
        })),
      };
    }),
    ecologicalZones: [...ECOLOGICAL_REALM_ZONES],
    secretRealms: SECRET_REALMS.map((sr) => ({
      ...sr,
      rewardSpiritStones: sr.rewardSpiritStones.toString(),
    })),
  };

  if (scope === 'full_snapshot' && cultivation) {
    const corePaths = {} as NonNullable<CultivationDataPackExport['playerSnapshot']>['corePaths'];
    for (const p of CULTIVATION_PATH_LIST) {
      const pr = cultivation.paths[p];
      corePaths[p] = {
        realmIndex: pr.realmIndex,
        layer: pr.layer,
        currentEnergy: pr.currentEnergy.toString(),
        daoFoundationMult: pr.daoFoundationMult ?? 1,
        extremeLayersCleared: pr.extremeLayersCleared ?? 0,
      };
    }

    const specialtyPaths: NonNullable<
      CultivationDataPackExport['playerSnapshot']
    >['specialtyPaths'] = {};
    if (cultivation.specialtyPaths) {
      for (const [k, pr] of Object.entries(cultivation.specialtyPaths)) {
        if (!pr) continue;
        specialtyPaths[k] = {
          realmIndex: pr.realmIndex,
          layer: pr.layer,
          currentEnergy: pr.currentEnergy.toString(),
          daoFoundationMult: pr.daoFoundationMult ?? 1,
          extremeLayersCleared: pr.extremeLayersCleared ?? 0,
        };
      }
    }

    pack.playerSnapshot = {
      nomenclaturePreset: cultivation.nomenclaturePreset ?? preset,
      activeEcologicalZoneId: cultivation.activeEcologicalZoneId ?? 'zone_mortal_outer_wilds',
      secludedYears: cultivation.secludedYears,
      completedTrialCount: cultivation.completedTrialCount ?? 0,
      corePaths,
      specialtyPaths,
      lifespan: cultivation.lifespan,
      secretRealmClears: cultivation.secretRealmClears ?? {},
    };
  }

  return pack;
}

export function serializeCultivationDataPackJson(pack: CultivationDataPackExport): string {
  return JSON.stringify(pack, null, 2);
}
