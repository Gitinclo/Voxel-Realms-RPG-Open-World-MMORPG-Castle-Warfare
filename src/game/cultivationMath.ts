/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  AnyCultivationPath,
  BreakthroughGrade,
  BreakthroughMode,
  BreakthroughTrialSpec,
  CultivationAuraVisualSpec,
  CultivationManual,
  CultivationPath,
  CultivationPathMeta,
  CultivationPathProgress,
  CultivationPill,
  CultivationRealmDef,
  DaoValidationDoctrine,
  DaoValidationDoctrineSpec,
  Disciple,
  DualAxisCombatResult,
  FogOfKnowledgeHorizon,
  HybridResonanceSkill,
  KarmaAlignment,
  MacroTierIndex,
  MysticalPowerSkill,
  OwnedManualState,
  PlayerCultivationState,
  PlayerKarmaState,
  RenormalizedLocalStatSpec,
  SkillScrollItem,
  SpecialtyCultivationPath,
} from '../types/cultivation';
import type { WeatherType } from './weather';
import {
  ALCHEMY_REALMS,
  ALL_CULTIVATION_PATH_LIST,
  ALL_PATHS_META,
  ARRAY_REALMS,
  BLOODLINE_REALMS,
  BODY_REALMS,
  CLASSIC_FOUR_PATH_LIST,
  CORE_SUB_REALMS,
  CRAFT_LAW_PATH_LIST,
  CULTIVATION_PATH_LIST,
  CULTIVATION_PATHS_META,
  CULTIVATION_REALMS,
  formatLayerTitle,
  formatPathTitle,
  formatRealmTitle,
  getCleanEnglishRealmName,
  getLayerNameForPath,
  getLuoshuLayerMeta,
  getMacroTierForRealmIndex,
  getPathsForFilterGroup,
  getRealmForPath,
  getRealmsForPath,
  KARMA_REALMS,
  LAW_REALMS,
  LIMIT_BREAK_SUB_REALMS,
  LINEAGE_SPECIALTY_PATH_LIST,
  LUOSHU_LAYERS,
  MACRO_TIER_LIST,
  MACRO_TIER_META,
  MAX_REALM_INDEX,
  MIND_REALMS,
  PATH_LAYER_NAMES,
  PATH_REALMS_MAP,
  PUPPET_REALMS,
  QI_REALMS,
  SOUL_REALMS,
  SPECIALTY_PATH_LIST,
  SPECIALTY_PATHS_META,
  TALISMAN_REALMS,
  TOTAL_MAJOR_REALMS,
  TOTAL_MAJOR_REALMS_PER_MACRO,
  TOTAL_SUB_REALMS,
  WEAPON_REALMS,
} from './cultivationRealmsData';
import { createInitialLifespanState } from './cultivationWorldSystems';
import {
  createInitialCraftingState,
  createInitialHeritageState,
  createInitialMeridianState,
} from './cultivationDeepSystems';

export {
  ALCHEMY_REALMS,
  ALL_CULTIVATION_PATH_LIST,
  ALL_PATHS_META,
  ARRAY_REALMS,
  BLOODLINE_REALMS,
  BODY_REALMS,
  CLASSIC_FOUR_PATH_LIST,
  CORE_SUB_REALMS,
  CRAFT_LAW_PATH_LIST,
  CULTIVATION_PATH_LIST,
  CULTIVATION_PATHS_META,
  CULTIVATION_REALMS,
  formatLayerTitle,
  formatPathTitle,
  formatRealmTitle,
  getCleanEnglishRealmName,
  getLayerNameForPath,
  getLuoshuLayerMeta,
  getMacroTierForRealmIndex,
  getPathsForFilterGroup,
  getRealmForPath,
  getRealmsForPath,
  KARMA_REALMS,
  LAW_REALMS,
  LIMIT_BREAK_SUB_REALMS,
  LINEAGE_SPECIALTY_PATH_LIST,
  LUOSHU_LAYERS,
  MACRO_TIER_LIST,
  MACRO_TIER_META,
  MAX_REALM_INDEX,
  MIND_REALMS,
  PATH_LAYER_NAMES,
  PATH_REALMS_MAP,
  PUPPET_REALMS,
  QI_REALMS,
  SOUL_REALMS,
  SPECIALTY_PATH_LIST,
  SPECIALTY_PATHS_META,
  TALISMAN_REALMS,
  TOTAL_MAJOR_REALMS,
  TOTAL_MAJOR_REALMS_PER_MACRO,
  TOTAL_SUB_REALMS,
  WEAPON_REALMS,
};

export * from './cultivationWorldSystems';
export * from './cultivationMiniTrials';
export * from './cultivationDeepSystems';

/**
 * Backward-compatible alias for core path metadata map.
 */
export const CULTIVATION_PATH_META: Record<CultivationPath, CultivationPathMeta> =
  CULTIVATION_PATHS_META;

/**
 * Core 5-path realm table map (Qi, Body, Soul, Mind, Weapon).
 */
export const CULTIVATION_PATHS_REALMS: Record<CultivationPath, CultivationRealmDef[]> = {
  qi: QI_REALMS,
  body: BODY_REALMS,
  soul: SOUL_REALMS,
  mind: MIND_REALMS,
  weapon: WEAPON_REALMS,
};

export const CULTIVATION_PILLS: CultivationPill[] = [
  {
    id: 'pill_qi_condensation',
    name: 'Spirit Gathering Pellet',
    targetPath: 'qi',
    tier: 'mortal',
    requiredRealmIndex: 0,
    successRateBoostPct: 35,
    qiBonus: 3_000n,
    costHerbWood: 50_000n,
    costHerbGrain: 60_000n,
    costDiamonds: 100n,
    description:
      'Refined from hundred-year spirit herbs to soothe Qi meridians and stabilize Mortal Realm breakthroughs.',
    icon: '🟢',
  },
  {
    id: 'pill_foundation',
    name: 'Heavenly Foundation Pill',
    targetPath: 'qi',
    tier: 'mortal',
    requiredRealmIndex: 7,
    successRateBoostPct: 40,
    qiBonus: 25_000n,
    costHerbWood: 150_000n,
    costHerbGrain: 180_000n,
    costDiamonds: 300n,
    description:
      'Liquefies spiritual energy inside the dantian pool, preventing backlash during Foundation Establishment (M08+).',
    icon: '🔵',
  },
  {
    id: 'pill_dragon_blood_temper',
    name: 'True Dragon Blood Tempering Pill',
    targetPath: 'body',
    tier: 'mortal',
    requiredRealmIndex: 0,
    successRateBoostPct: 42,
    qiBonus: 85_000n,
    costHerbWood: 220_000n,
    costHerbGrain: 260_000n,
    costDiamonds: 450n,
    description:
      'Boiled from flood-dragon marrow and volcanic iron lotus to temper indestructible bones and flesh.',
    icon: '🔴',
  },
  {
    id: 'pill_core_condense',
    name: 'Nine-Revolutions Golden Core Pill',
    targetPath: 'qi',
    tier: 'mortal',
    requiredRealmIndex: 10,
    successRateBoostPct: 45,
    qiBonus: 180_000n,
    costHerbWood: 400_000n,
    costHerbGrain: 500_000n,
    costDiamonds: 800n,
    description:
      'Imbues the condensing core with purple sun flame, solidifying an unblemished Golden Core (M11+).',
    icon: '🟡',
  },
  {
    id: 'pill_nascent_soul',
    name: 'Soul Solidifying Nectar',
    targetPath: 'soul',
    tier: 'mortal',
    requiredRealmIndex: 0,
    successRateBoostPct: 50,
    qiBonus: 500_000n,
    costHerbWood: 1_200_000n,
    costHerbGrain: 1_500_000n,
    costDiamonds: 2_000n,
    description:
      'Nurtures the Sea of Consciousness and Primordial Spirit with astral vitality, expanding Divine Sense.',
    icon: '🟣',
  },
  {
    id: 'pill_bodhi_heart',
    name: 'Bodhi Clear-Heart Enlightenment Elixir',
    targetPath: 'mind',
    tier: 'mortal',
    requiredRealmIndex: 0,
    successRateBoostPct: 52,
    qiBonus: 650_000n,
    costHerbWood: 1_400_000n,
    costHerbGrain: 1_600_000n,
    costDiamonds: 2_200n,
    description:
      'Distilled from sacred Bodhi leaves; banishes inner demons and crystallizes an unshakeable Dao Heart.',
    icon: '🪷',
  },
  {
    id: 'pill_sword_intent_temper',
    name: 'Star-Iron Sword Intent Elixir',
    targetPath: 'weapon',
    tier: 'mortal',
    requiredRealmIndex: 0,
    successRateBoostPct: 48,
    qiBonus: 550_000n,
    costHerbWood: 1_100_000n,
    costHerbGrain: 1_300_000n,
    costDiamonds: 1_800n,
    description:
      'Infused with fallen meteoric edge-essence; sharpens Weapon Intent and stabilizes extreme limit-breaking.',
    icon: '⚔️',
  },
  {
    id: 'pill_celestial_immortal',
    name: 'Celestial Jade Longevity Elixir',
    targetPath: 'all',
    tier: 'immortal',
    requiredRealmIndex: 20,
    successRateBoostPct: 55,
    qiBonus: 10_000_000_000n,
    costHerbWood: 5_000_000n,
    costHerbGrain: 6_000_000n,
    costDiamonds: 5_000n,
    description:
      'Brewed with celestial peach blossoms and immortal dew. Elevates any path across the Immortal Realm (I01–I20).',
    icon: '💎',
  },
  {
    id: 'pill_chaos_origin',
    name: 'Primordial Chaos Grand Dao Fruit',
    targetPath: 'all',
    tier: 'dao',
    requiredRealmIndex: 40,
    successRateBoostPct: 60,
    qiBonus: 500_000_000_000_000_000n,
    costHerbWood: 25_000_000n,
    costHerbGrain: 30_000_000n,
    costDiamonds: 20_000n,
    description:
      'Condensation of chaotic Dao Source born before creation. Grants supreme insight across the Dao Realm (D01–D20).',
    icon: '🌌',
  },
];

/**
 * Retrieves the realm definition for any core or specialty path and realmIndex (0..59).
 */
export function getRealmDef(path: AnyCultivationPath, realmIndex: number): CultivationRealmDef {
  return getRealmForPath(path, realmIndex);
}

/**
 * Unit Renormalization Engine:
 * Computes human-readable bounded local stats (100 .. 44,320 base per Macro-Tier) across:
 * - Macro-Tier 0 (Mortal Realm M01–M20): Mortal Qi
 * - Macro-Tier 1 (Immortal Realm I01–I20): Immortal Essence
 * - Macro-Tier 2 (Dao Realm D01–D20): Dao Source
 *
 * Formula:
 *   BaseStat_local(M, S) = 100 * 1.35^(M - 1) * (1 + 0.03 * min(S - 1, 8) + 0.04 * max(S - 9, 0))
 */
export function calculateRenormalizedLocalStats(
  realmIndex: number,
  layer: number,
  daoFoundationMult: number = 1.0
): RenormalizedLocalStatSpec {
  const clampedRealm = Math.max(0, Math.min(MAX_REALM_INDEX, Math.trunc(realmIndex)));
  const clampedLayer = Math.max(1, Math.min(TOTAL_SUB_REALMS, Math.trunc(layer)));
  const macroMeta = getMacroTierForRealmIndex(clampedRealm);
  const majorRealm = (clampedRealm % TOTAL_MAJOR_REALMS_PER_MACRO) + 1; // 1..20

  const coreSteps = Math.min(clampedLayer - 1, CORE_SUB_REALMS - 1); // 0..8
  const limitBreakSteps = Math.max(clampedLayer - CORE_SUB_REALMS, 0); // 0..6
  const layerBonusFraction = 0.03 * coreSteps + 0.04 * limitBreakSteps;
  const baseLocalStat = Math.round(100 * Math.pow(1.35, majorRealm - 1) * (1 + layerBonusFraction));
  const safeFoundation = Math.max(
    1.0,
    Math.min(10.0, Number.isFinite(daoFoundationMult) ? daoFoundationMult : 1.0)
  );
  const effectiveLocalStat = Math.round(baseLocalStat * safeFoundation);

  return {
    macroTier: macroMeta.macroTier,
    era: macroMeta.id,
    majorRealm,
    subRealm: clampedLayer,
    energyUnit: macroMeta.energyUnit,
    baseLocalStat,
    effectiveLocalStat,
    daoFoundationMult: Number(safeFoundation.toFixed(2)),
    isLimitBreakLayer: clampedLayer > CORE_SUB_REALMS,
    layerBonusPct: Math.round(layerBonusFraction * 100),
  };
}

/**
 * Calculates total Energy required to break through a specific layer (1..15) of a realm (0..59).
 * - Core Layers (1..9): smooth 1.22^(L-1) curve.
 * - Optional Limit-Breaking Layers (10..15): steeper 1.45^(L-9) extreme forging curve.
 */
export function calculateQiRequired(
  realmIndex: number,
  layer: number,
  path: AnyCultivationPath = 'qi'
): bigint {
  const realm = getRealmDef(path, realmIndex);
  const layerClamped = Math.max(1, Math.min(TOTAL_SUB_REALMS, Math.trunc(layer)));
  const coreScale = Math.pow(1.22, Math.min(layerClamped - 1, CORE_SUB_REALMS - 1));
  const extremeScale =
    layerClamped > CORE_SUB_REALMS ? Math.pow(1.45, layerClamped - CORE_SUB_REALMS) : 1;
  const base = Number(realm.baseQiPerLayer);
  return BigInt(Math.max(100, Math.floor(base * coreScale * extremeScale)));
}

/**
 * Calculates the multiplicative power boost granted by a single cultivation path
 * across all 60 Major Realms × 15 Sub-Realms, factoring in permanent Dao Foundation.
 */
export function calculateCultivationMultiplier(
  realmIndex: number,
  layer: number,
  path: AnyCultivationPath = 'qi',
  daoFoundationMult: number = 1.0
): number {
  const realm = getRealmDef(path, realmIndex);
  const layerClamped = Math.max(1, Math.min(TOTAL_SUB_REALMS, Math.trunc(layer)));
  const coreSteps = Math.min(layerClamped - 1, CORE_SUB_REALMS - 1);
  const limitBreakSteps = Math.max(layerClamped - CORE_SUB_REALMS, 0);
  const layerBonus = 1 + coreSteps * 0.03 + limitBreakSteps * 0.04;
  const safeFoundation = Math.max(
    1.0,
    Number.isFinite(daoFoundationMult) ? daoFoundationMult : 1.0
  );
  return Number((realm.basePowerMultiplier * layerBonus * safeFoundation).toFixed(4));
}

/**
 * Passive Cross-Training Catch-Up Aura:
 * Lagging paths automatically absorb energy faster based on the gap below your highest path realm.
 */
export function calculateCatchUpAuraMultiplier(
  pathRealmIndex: number,
  highestGlobalRealmIndex: number
): number {
  const gap = Math.max(0, highestGlobalRealmIndex - pathRealmIndex);
  if (gap >= 10) return 4.0;
  if (gap >= 5) return 3.0;
  if (gap >= 2) return 2.0;
  return 1.0;
}

/**
 * Calculates Mind Cultivation (心修) Dao Heart bonuses across 60 Major Realms × 15 Sub-Realms.
 */
export function calculateMindCultivationBonuses(
  mindRealmIndex: number,
  mindLayer: number
): {
  breakthroughBonusPct: number;
  cultivationSpeedMult: number;
  innerDemonImmunityPct: number;
} {
  const clampedRealm = Math.max(0, Math.min(MAX_REALM_INDEX, Math.trunc(mindRealmIndex)));
  const clampedLayer = Math.max(1, Math.min(TOTAL_SUB_REALMS, Math.trunc(mindLayer)));
  const totalMindSteps = clampedRealm * TOTAL_SUB_REALMS + clampedLayer; // 1 to 900

  const breakthroughBonusPct = Math.min(
    45,
    Math.floor(2 + clampedRealm * 0.72 + (clampedLayer - 1) * 0.15)
  );
  const cultivationSpeedMult = Number((1 + totalMindSteps * 0.03).toFixed(2));
  const innerDemonImmunityPct = Math.min(100, Math.floor(15 + totalMindSteps * 0.12));

  return {
    breakthroughBonusPct,
    cultivationSpeedMult,
    innerDemonImmunityPct,
  };
}

/**
 * Calculates Multi-Path Resonance & Combined Cultivation Multiplier across all 5 core paths
 * (Qi, Body, Soul, Mind, Weapon) plus any awakened specialty paths (Bloodline, Array, Karma).
 */
export function calculateFourPathSynergy(
  paths: Partial<Record<CultivationPath, CultivationPathProgress>> &
    Pick<Record<CultivationPath, CultivationPathProgress>, 'qi' | 'body' | 'soul' | 'mind'>,
  specialtyPaths?: Partial<Record<SpecialtyCultivationPath, CultivationPathProgress>>
): {
  qiMult: number;
  bodyMult: number;
  soulMult: number;
  mindMult: number;
  weaponMult: number;
  minRealmIndex: number;
  highestRealmIndex: number;
  syncedPathCount: number;
  resonanceTierLabel: string;
  resonanceBonusMult: number;
  totalCombinedMultiplier: number;
  troopHpDefenseBonusPct: number;
  troopAttackCritBonusPct: number;
  weaponPenetrationBonusPct: number;
  breakthroughSuccessBonusPct: number;
  allPathSpeedMult: number;
  specialtySynergyBonusPct: number;
} {
  const weaponProgress: CultivationPathProgress = paths.weapon ?? {
    realmIndex: 0,
    layer: 1,
    currentEnergy: 0n,
    daoFoundationMult: 1,
  };

  const qiMult = calculateCultivationMultiplier(
    paths.qi.realmIndex,
    paths.qi.layer,
    'qi',
    paths.qi.daoFoundationMult ?? 1
  );
  const bodyMult = calculateCultivationMultiplier(
    paths.body.realmIndex,
    paths.body.layer,
    'body',
    paths.body.daoFoundationMult ?? 1
  );
  const soulMult = calculateCultivationMultiplier(
    paths.soul.realmIndex,
    paths.soul.layer,
    'soul',
    paths.soul.daoFoundationMult ?? 1
  );
  const mindMult = calculateCultivationMultiplier(
    paths.mind.realmIndex,
    paths.mind.layer,
    'mind',
    paths.mind.daoFoundationMult ?? 1
  );
  const weaponMult = calculateCultivationMultiplier(
    weaponProgress.realmIndex,
    weaponProgress.layer,
    'weapon',
    weaponProgress.daoFoundationMult ?? 1
  );

  const coreRealms = [
    paths.qi.realmIndex,
    paths.body.realmIndex,
    paths.soul.realmIndex,
    paths.mind.realmIndex,
    weaponProgress.realmIndex,
  ];
  const minRealmIndex = Math.min(...coreRealms);
  const highestRealmIndex = Math.max(...coreRealms);

  // Count how many core paths are synchronized within 2 major realms of the leading path
  const syncedPathCount = coreRealms.filter((r) => highestRealmIndex - r <= 2).length;

  let syncMultiplierBonus = 0;
  let resonanceTierLabel = 'Single-Path Focus';
  if (syncedPathCount >= 5) {
    syncMultiplierBonus = 0.5;
    resonanceTierLabel = 'Five-Path Omni-Sync (Same-Realm Invincible)';
  } else if (syncedPathCount === 4) {
    syncMultiplierBonus = 0.35;
    resonanceTierLabel = 'Quad-Path Dao Harmony';
  } else if (syncedPathCount === 3) {
    syncMultiplierBonus = 0.25;
    resonanceTierLabel = 'Three-Path Jing-Qi-Shen Convergence';
  } else if (syncedPathCount === 2) {
    syncMultiplierBonus = 0.1;
    resonanceTierLabel = 'Dual-Path Resonance';
  }

  let specialtySteps = 0;
  if (specialtyPaths) {
    for (const sp of SPECIALTY_PATH_LIST) {
      const prog = specialtyPaths[sp];
      if (prog) {
        specialtySteps += prog.realmIndex * TOTAL_SUB_REALMS + prog.layer;
      }
    }
  }
  const specialtySynergyBonusPct = Math.min(300, Math.floor(specialtySteps * 0.45));

  const resonanceBonusMult = Number(
    (1 + minRealmIndex * 0.18 + syncMultiplierBonus + specialtySynergyBonusPct / 400).toFixed(2)
  );

  const secondaryHarmony =
    1 +
    Math.log10(Math.max(1, bodyMult)) * 0.35 +
    Math.log10(Math.max(1, soulMult)) * 0.35 +
    Math.log10(Math.max(1, mindMult)) * 0.28 +
    Math.log10(Math.max(1, weaponMult)) * 0.32;

  const totalCombinedMultiplier = Number(
    (qiMult * secondaryHarmony * resonanceBonusMult).toFixed(4)
  );

  const bodySteps = paths.body.realmIndex * TOTAL_SUB_REALMS + paths.body.layer;
  const soulSteps = paths.soul.realmIndex * TOTAL_SUB_REALMS + paths.soul.layer;
  const weaponSteps = weaponProgress.realmIndex * TOTAL_SUB_REALMS + weaponProgress.layer;
  const mindBonuses = calculateMindCultivationBonuses(paths.mind.realmIndex, paths.mind.layer);

  return {
    qiMult,
    bodyMult,
    soulMult,
    mindMult,
    weaponMult,
    minRealmIndex,
    highestRealmIndex,
    syncedPathCount,
    resonanceTierLabel,
    resonanceBonusMult,
    totalCombinedMultiplier,
    troopHpDefenseBonusPct: bodySteps * 12,
    troopAttackCritBonusPct: soulSteps * 10,
    weaponPenetrationBonusPct: Math.min(95, Math.floor(4 + weaponSteps * 0.12)),
    breakthroughSuccessBonusPct: mindBonuses.breakthroughBonusPct,
    allPathSpeedMult: mindBonuses.cultivationSpeedMult,
    specialtySynergyBonusPct,
  };
}

export const calculateMultiPathSynergy = calculateFourPathSynergy;

export const CULTIVATION_MANUALS: CultivationManual[] = [
  // QI CULTIVATION MANUALS (气修功法)
  {
    id: 'manual_qi_jade_pure',
    name: 'Jade Pure Nine-Heavens Mantra',
    chineseName: '玉清九天玄功',
    path: 'qi',
    tier: 'mortal',
    icon: '📜',
    description:
      'Orthodox foundation scripture of the Jade Pure Sacred Sect. Harmonizes dantian meridians across Mortal Realm (M01–M20).',
    lore: 'Recorded on ancient jade slips inside the Hidden Sect Peak; steady, safe, and free of Qi deviation.',
    basePassiveRateBoostPct: 35,
    passiveBoostPerLevelPct: 18,
    baseBreakthroughBoostPct: 6,
    breakthroughBoostPerLevelPct: 2,
    maxLevel: 10,
    baseUpgradeCostFragments: 15,
    baseUpgradeCostDiamonds: 250n,
  },
  {
    id: 'manual_qi_six_paths',
    name: 'Six Paths Reincarnation Art',
    chineseName: '六道轮回仙经',
    path: 'qi',
    tier: 'immortal',
    icon: '☯️',
    description:
      'Cycles Immortal Essence through six reincarnation vortices, multiplying celestial absorption speed.',
    lore: 'Each breath mirrors a complete cycle of cosmic rebirth across the Immortal Realm.',
    basePassiveRateBoostPct: 95,
    passiveBoostPerLevelPct: 40,
    baseBreakthroughBoostPct: 12,
    breakthroughBoostPerLevelPct: 3,
    maxLevel: 10,
    baseUpgradeCostFragments: 35,
    baseUpgradeCostDiamonds: 800n,
  },
  {
    id: 'manual_qi_ultimate_origin',
    name: 'Ultimate Origin Great Dao Sutra',
    chineseName: '终元鸿蒙大道经',
    path: 'qi',
    tier: 'dao',
    icon: '🌌',
    description:
      'Supreme Dao Realm scripture transcending the Three Thousand Great Daos. Converts chaotic void into Dao Source.',
    lore: 'Inscribed upon comprehending an independent Limitless Grandmist World.',
    basePassiveRateBoostPct: 240,
    passiveBoostPerLevelPct: 85,
    baseBreakthroughBoostPct: 22,
    breakthroughBoostPerLevelPct: 4,
    maxLevel: 10,
    baseUpgradeCostFragments: 80,
    baseUpgradeCostDiamonds: 2500n,
  },

  // BODY CULTIVATION MANUALS (体修功法)
  {
    id: 'manual_body_vajra_marrow',
    name: 'Indestructible Vajra Marrow Sutra',
    chineseName: '不坏金刚洗髓经',
    path: 'body',
    tier: 'mortal',
    icon: '🛡️',
    description:
      'Tempers bone marrow and sinews like golden diamond, accelerating Blood Essence refinement.',
    lore: 'Forged by ancient martial monks who bathed in subterranean magma veins.',
    basePassiveRateBoostPct: 40,
    passiveBoostPerLevelPct: 20,
    baseBreakthroughBoostPct: 7,
    breakthroughBoostPerLevelPct: 2,
    maxLevel: 10,
    baseUpgradeCostFragments: 15,
    baseUpgradeCostDiamonds: 250n,
  },
  {
    id: 'manual_body_ancestral_witch',
    name: 'Twelve Ancestral Titan Blood Art',
    chineseName: '十二祖巫真血诀',
    path: 'body',
    tier: 'immortal',
    icon: '🩸',
    description:
      'Ignites twelve ancient titan bloodline furnaces within the heart to devour celestial lightning.',
    lore: 'Every heartbeat shakes the firmament, turning physical breakthroughs into effortless instinct.',
    basePassiveRateBoostPct: 105,
    passiveBoostPerLevelPct: 45,
    baseBreakthroughBoostPct: 13,
    breakthroughBoostPerLevelPct: 3,
    maxLevel: 10,
    baseUpgradeCostFragments: 35,
    baseUpgradeCostDiamonds: 850n,
  },
  {
    id: 'manual_body_chaos_fiendcelestial',
    name: 'Primordial Fiendcelestial Body Codex',
    chineseName: '混沌魔神不灭体典',
    path: 'body',
    tier: 'dao',
    icon: '👹',
    description:
      'Reconstructs every cell into a miniature Chaos Fiendcelestial capable of swallowing stars.',
    lore: 'Even Dao Sovereigns dare not clash physically against a vessel forged by this codex.',
    basePassiveRateBoostPct: 210,
    passiveBoostPerLevelPct: 75,
    baseBreakthroughBoostPct: 20,
    breakthroughBoostPerLevelPct: 4,
    maxLevel: 10,
    baseUpgradeCostFragments: 65,
    baseUpgradeCostDiamonds: 2000n,
  },

  // SOUL CULTIVATION MANUALS (魂修功法)
  {
    id: 'manual_soul_astral_visualization',
    name: 'Nine-Stars Divine Sense Visualization',
    chineseName: '九曜神识观想法',
    path: 'soul',
    tier: 'mortal',
    icon: '🌟',
    description:
      'Visualizes nine ancient stars inside the Sea of Consciousness to rapidly condense Soul Force.',
    lore: 'Allows a cultivator’s divine sense to pierce illusions and lock onto enemies leagues away.',
    basePassiveRateBoostPct: 38,
    passiveBoostPerLevelPct: 19,
    baseBreakthroughBoostPct: 6,
    breakthroughBoostPerLevelPct: 2,
    maxLevel: 10,
    baseUpgradeCostFragments: 15,
    baseUpgradeCostDiamonds: 250n,
  },
  {
    id: 'manual_soul_myriad_thought',
    name: 'Myriad Primordial Spirit Splitting Art',
    chineseName: '万化元神分念诀',
    path: 'soul',
    tier: 'immortal',
    icon: '👁️',
    description: 'Splits the Yuan Shen into ten thousand simultaneous meditating thought-clones.',
    lore: 'Ten thousand thoughts cultivate in parallel, multiplying soul condensation speed astronomically.',
    basePassiveRateBoostPct: 110,
    passiveBoostPerLevelPct: 46,
    baseBreakthroughBoostPct: 14,
    breakthroughBoostPerLevelPct: 3,
    maxLevel: 10,
    baseUpgradeCostFragments: 40,
    baseUpgradeCostDiamonds: 900n,
  },
  {
    id: 'manual_soul_omniscient_eye',
    name: 'Great Dao Omniscient True Spirit Canon',
    chineseName: '大道全知真灵宝典',
    path: 'soul',
    tier: 'dao',
    icon: '🔮',
    description:
      'Anchors the True Spirit above the River of Fate, absorbing soul force from all timelines.',
    lore: 'Grants absolute soul invulnerability and effortless comprehension of Dao realm barriers.',
    basePassiveRateBoostPct: 220,
    passiveBoostPerLevelPct: 78,
    baseBreakthroughBoostPct: 21,
    breakthroughBoostPerLevelPct: 4,
    maxLevel: 10,
    baseUpgradeCostFragments: 70,
    baseUpgradeCostDiamonds: 2100n,
  },

  // MIND CULTIVATION MANUALS (心修功法)
  {
    id: 'manual_mind_longevity_seclusion',
    name: 'Quiet Seclusion Longevity Heart Sutra',
    chineseName: '苦修长生静心咒',
    path: 'mind',
    tier: 'mortal',
    icon: '🪷',
    description:
      'Calms all impatience and worldly attachments, turning secluded meditation into pure Dao Clarity.',
    lore: 'Outlive every enemy from inside your cave abode with an undisturbed heart.',
    basePassiveRateBoostPct: 42,
    passiveBoostPerLevelPct: 22,
    baseBreakthroughBoostPct: 8,
    breakthroughBoostPerLevelPct: 2,
    maxLevel: 10,
    baseUpgradeCostFragments: 15,
    baseUpgradeCostDiamonds: 250n,
  },
  {
    id: 'manual_mind_simulated_trial',
    name: 'Simulated Trial Demon-Slaying Canon',
    chineseName: '模拟试炼斩魔心经',
    path: 'mind',
    tier: 'immortal',
    icon: '⚔️',
    description:
      'Hones the Dao Heart through millions of mental combat simulations, erasing inner demons before breakthroughs.',
    lore: 'When you have already defeated an enemy ten thousand times in your mind, no bottleneck can shake your heart.',
    basePassiveRateBoostPct: 115,
    passiveBoostPerLevelPct: 48,
    baseBreakthroughBoostPct: 15,
    breakthroughBoostPerLevelPct: 3,
    maxLevel: 10,
    baseUpgradeCostFragments: 40,
    baseUpgradeCostDiamonds: 950n,
  },
  {
    id: 'manual_mind_supreme_detachment',
    name: 'Eternal Transcendence Supreme Heart Art',
    chineseName: '永恒超脱至高心典',
    path: 'mind',
    tier: 'dao',
    icon: '👑',
    description: 'Elevates the Dao Heart above causality, karma, and cosmic destruction.',
    lore: 'Even if universes collapse into nothingness, the Eternal Heart remains unmoved and lucid.',
    basePassiveRateBoostPct: 250,
    passiveBoostPerLevelPct: 90,
    baseBreakthroughBoostPct: 24,
    breakthroughBoostPerLevelPct: 4,
    maxLevel: 10,
    baseUpgradeCostFragments: 85,
    baseUpgradeCostDiamonds: 2600n,
  },

  // WEAPON / INTENT CULTIVATION MANUALS (器/剑修功法)
  {
    id: 'manual_weapon_iron_edge',
    name: 'Azure Peak Sword-Drawing Manual',
    chineseName: '青峰拔剑诀',
    path: 'weapon',
    tier: 'mortal',
    icon: '🗡️',
    description:
      'Tempers grip, breath, and initial Sword Intent across Mortal Realm stages (M01–M20).',
    lore: 'Ten thousand slow draws forge one strike faster than lightning.',
    basePassiveRateBoostPct: 40,
    passiveBoostPerLevelPct: 20,
    baseBreakthroughBoostPct: 7,
    breakthroughBoostPerLevelPct: 2,
    maxLevel: 10,
    baseUpgradeCostFragments: 15,
    baseUpgradeCostDiamonds: 250n,
  },
  {
    id: 'manual_weapon_celestial_sword_sea',
    name: 'Nine-Heavens Celestial Sword Sea Canon',
    chineseName: '九天星海剑典',
    path: 'weapon',
    tier: 'immortal',
    icon: '⚔️',
    description:
      'Refines constellations of Immortal Essence into orbiting sword arrays that cleave stellar fortresses.',
    lore: 'A single salute awakens ten thousand spirit blades across the Astral Sea.',
    basePassiveRateBoostPct: 112,
    passiveBoostPerLevelPct: 46,
    baseBreakthroughBoostPct: 14,
    breakthroughBoostPerLevelPct: 3,
    maxLevel: 10,
    baseUpgradeCostFragments: 40,
    baseUpgradeCostDiamonds: 920n,
  },
  {
    id: 'manual_weapon_origin_severance',
    name: 'Grandmist Creation-Severing Sword Sutra',
    chineseName: '鸿蒙破创剑经',
    path: 'weapon',
    tier: 'dao',
    icon: '🔥',
    description:
      'Supreme Dao Realm weapon scripture capable of severing causality, timelines, and Great Dao barriers.',
    lore: 'No blade is needed when pure Origin Intent itself divides heaven from earth.',
    basePassiveRateBoostPct: 235,
    passiveBoostPerLevelPct: 84,
    baseBreakthroughBoostPct: 23,
    breakthroughBoostPerLevelPct: 4,
    maxLevel: 10,
    baseUpgradeCostFragments: 80,
    baseUpgradeCostDiamonds: 2450n,
  },
];

export function getManualById(manualId: string | null | undefined): CultivationManual | undefined {
  if (!manualId) return undefined;
  return CULTIVATION_MANUALS.find((m) => m.id === manualId);
}

export function calculateManualEffects(
  manualId: string | null | undefined,
  level: number = 1
): {
  passiveRateBoostPct: number;
  breakthroughBoostPct: number;
} {
  const manual = getManualById(manualId);
  if (!manual) {
    return { passiveRateBoostPct: 0, breakthroughBoostPct: 0 };
  }
  const clampedLevel = Math.max(1, Math.min(manual.maxLevel, level));
  const extraLevels = clampedLevel - 1;
  return {
    passiveRateBoostPct:
      manual.basePassiveRateBoostPct + extraLevels * manual.passiveBoostPerLevelPct,
    breakthroughBoostPct:
      manual.baseBreakthroughBoostPct + extraLevels * manual.breakthroughBoostPerLevelPct,
  };
}

export function calculateManualUpgradeCost(
  manual: CultivationManual,
  currentLevel: number
): {
  fragments: number;
  diamonds: bigint;
  isMaxLevel: boolean;
} {
  if (currentLevel >= manual.maxLevel) {
    return { fragments: 0, diamonds: 0n, isMaxLevel: true };
  }
  const levelScale = Math.pow(1.45, currentLevel - 1);
  const fragments = Math.ceil(manual.baseUpgradeCostFragments * levelScale);
  const diamonds = BigInt(Math.ceil(Number(manual.baseUpgradeCostDiamonds) * levelScale));
  return { fragments, diamonds, isMaxLevel: false };
}

export function calculateEquippedManualsSummary(
  equippedManuals: Partial<Record<CultivationPath, string | null>>,
  ownedManuals: Record<string, OwnedManualState>
): {
  byPath: Record<
    CultivationPath,
    {
      passiveRateBoostPct: number;
      breakthroughBoostPct: number;
      manual?: CultivationManual;
      level: number;
    }
  >;
  totalPassiveBonusPct: number;
  totalBreakthroughBonusPct: number;
} {
  const byPath = {} as Record<
    CultivationPath,
    {
      passiveRateBoostPct: number;
      breakthroughBoostPct: number;
      manual?: CultivationManual;
      level: number;
    }
  >;

  let totalPassiveBonusPct = 0;
  let totalBreakthroughBonusPct = 0;

  for (const path of CULTIVATION_PATH_LIST) {
    const eqId = equippedManuals[path] ?? null;
    const owned = eqId ? ownedManuals[eqId] : undefined;
    const level = owned ? owned.level : 1;
    const manual = getManualById(eqId);
    const effects =
      owned && manual
        ? calculateManualEffects(eqId, level)
        : { passiveRateBoostPct: 0, breakthroughBoostPct: 0 };
    byPath[path] = {
      passiveRateBoostPct: effects.passiveRateBoostPct,
      breakthroughBoostPct: effects.breakthroughBoostPct,
      manual,
      level,
    };
    totalPassiveBonusPct += effects.passiveRateBoostPct;
    totalBreakthroughBonusPct += effects.breakthroughBoostPct;
  }

  return {
    byPath,
    totalPassiveBonusPct,
    totalBreakthroughBonusPct,
  };
}

export function rollManualDiscovery(
  ownedManuals: Record<string, OwnedManualState>,
  deterministicIndex?: number
): {
  manual: CultivationManual;
  isNewDiscovery: boolean;
  fragmentsGained: number;
  message: string;
} {
  const unowned = CULTIVATION_MANUALS.filter((m) => !ownedManuals[m.id]);
  let chosen: CultivationManual;

  if (typeof deterministicIndex === 'number') {
    const idx = Math.abs(deterministicIndex) % CULTIVATION_MANUALS.length;
    chosen = CULTIVATION_MANUALS[idx];
  } else if (unowned.length > 0 && Math.random() < 0.75) {
    chosen = unowned[Math.floor(Math.random() * unowned.length)];
  } else {
    chosen = CULTIVATION_MANUALS[Math.floor(Math.random() * CULTIVATION_MANUALS.length)];
  }

  const isNewDiscovery = !ownedManuals[chosen.id];
  const fragmentsGained = isNewDiscovery ? 20 : 45;
  const pathMeta = CULTIVATION_PATH_META[chosen.path];

  const message = isNewDiscovery
    ? `📜 Unearthed Ancient [${pathMeta.name}] Manual: ${chosen.name} (${chosen.chineseName}) + ${fragmentsGained} Scripture Fragments!`
    : `📜 Comprehended duplicate insights from ${chosen.name}! Converted into +${fragmentsGained} Scripture Fragments!`;

  return {
    manual: chosen,
    isNewDiscovery,
    fragmentsGained,
    message,
  };
}

/**
 * Ambient passive cultivation energy collection per second, influenced by weather, clan buffs,
 * Mind Cultivation, Equipped Manual, and Passive Cross-Training Catch-Up Aura.
 */
export function calculatePassiveQiRate(
  realmIndex: number,
  weather: WeatherType = 'clear',
  clanBuffActive: boolean = false,
  path: AnyCultivationPath = 'qi',
  mindRealmIndex: number = 0,
  mindLayer: number = 1,
  manualPassiveBoostPct: number = 0,
  catchUpAuraMult: number = 1.0
): bigint {
  const realm = getRealmDef(path, realmIndex);
  let baseRate = realm.baseQiPerLayer / 300n;
  if (baseRate < 10n) baseRate = 10n;

  let weatherMult = 1.0;
  if (weather === 'storm') {
    weatherMult = path === 'body' || path === 'weapon' ? 1.65 : 1.5;
  } else if (weather === 'rain') {
    weatherMult = path === 'mind' || path === 'array' ? 1.4 : 1.25;
  } else if (weather === 'snow') {
    weatherMult = path === 'soul' || path === 'karma' ? 1.4 : 1.2;
  } else if (weather === 'clear') {
    weatherMult = 1.15;
  }

  if (clanBuffActive) weatherMult *= 1.3;

  if (mindRealmIndex > 0 || mindLayer > 1) {
    const { cultivationSpeedMult } = calculateMindCultivationBonuses(mindRealmIndex, mindLayer);
    weatherMult *= cultivationSpeedMult;
  }

  if (manualPassiveBoostPct > 0) {
    weatherMult *= 1 + manualPassiveBoostPct / 100;
  }

  if (catchUpAuraMult > 1) {
    weatherMult *= catchUpAuraMult;
  }

  return BigInt(Math.max(10, Math.floor(Number(baseRate) * weatherMult)));
}

/**
 * Resolves a breakthrough attempt under the 9+6 Luoshu Sub-Realm Architecture:
 * - Layers 1..8: Advances to Layer + 1 (Mandatory Core progression).
 * - Layers 9..14:
 *   - mode === 'ascend_major': Advances to next Major Realm (realmIndex + 1, layer = 1),
 *     triggering Heavenly Tribulation if tribulationRounds > 0 (including Macro-Tier Ascension Gates M20→I01 and I20→D01).
 *   - mode === 'next_layer' (default): Pushes Optional Limit-Breaking Layer (L10..L15),
 *     granting permanent +5% Dao Foundation (+0.05 daoFoundationMult) on success!
 * - Layer 15 (Realm Peak): Ascends to next Major Realm (realmIndex + 1, layer = 1).
 */
export function evaluateBreakthroughAttempt(params: {
  realmIndex: number;
  layer: number;
  currentQi: bigint;
  requiredQi: bigint;
  pillBonusPct?: number;
  mindBonusPct?: number;
  manualBonusPct?: number;
  trialBonusPct?: number;
  trialGradeSteps?: number;
  path?: AnyCultivationPath;
  mode?: BreakthroughMode;
  isGodImmune?: boolean;
}): {
  success: boolean;
  needsTribulation: boolean;
  isAscensionGate: boolean;
  daoFoundationGainPct: number;
  breakthroughGrade?: BreakthroughGrade;
  skippedExtremeDelta: number;
  trial: BreakthroughTrialSpec;
  message: string;
  newRealmIndex: number;
  newLayer: number;
  tribulationDamage: bigint;
} {
  const {
    realmIndex,
    layer,
    currentQi,
    requiredQi,
    pillBonusPct = 0,
    mindBonusPct = 0,
    manualBonusPct = 0,
    trialBonusPct = 0,
    trialGradeSteps = 0,
    path = 'qi',
    mode,
    isGodImmune = false,
  } = params;

  const realmList = getRealmsForPath(path);
  const clampedRealm = Math.max(0, Math.min(realmList.length - 1, Math.trunc(realmIndex)));
  const clampedLayer = Math.max(1, Math.min(TOTAL_SUB_REALMS, Math.trunc(layer)));
  const realm = realmList[clampedRealm] || realmList[0];
  const pathMeta = ALL_PATHS_META[path];
  const trial = getBreakthroughTrialForRealm(clampedRealm);

  // Determine whether this breakthrough leaps to the next Major Realm or next Sub-Realm Layer
  const canAscendMajor = clampedLayer >= CORE_SUB_REALMS && clampedRealm < realmList.length - 1;
  const wantsMajorLeap =
    canAscendMajor && (mode === 'ascend_major' || clampedLayer >= TOTAL_SUB_REALMS);
  const isAtAbsolutePeak = clampedRealm >= realmList.length - 1 && clampedLayer >= TOTAL_SUB_REALMS;

  if (isAtAbsolutePeak) {
    return {
      success: false,
      needsTribulation: false,
      isAscensionGate: false,
      daoFoundationGainPct: 0,
      skippedExtremeDelta: 0,
      trial,
      message: `${pathMeta.name} has already reached the absolute pinnacle (${realm.realmCode} ${realm.name} · Layer 15/15).`,
      newRealmIndex: clampedRealm,
      newLayer: clampedLayer,
      tribulationDamage: 0n,
    };
  }

  const nextRealm = wantsMajorLeap
    ? Math.min(realmList.length - 1, clampedRealm + 1)
    : clampedRealm;
  const nextLayer = wantsMajorLeap ? 1 : Math.min(TOTAL_SUB_REALMS, clampedLayer + 1);
  const isPushingLimitBreak = !wantsMajorLeap && nextLayer > CORE_SUB_REALMS;
  const isAscensionGate = wantsMajorLeap && (clampedRealm === 19 || clampedRealm === 39);
  const skippedExtremeDelta = wantsMajorLeap ? Math.max(0, TOTAL_SUB_REALMS - clampedLayer) : 0;

  const qualityScore =
    pillBonusPct +
    mindBonusPct +
    manualBonusPct +
    trialBonusPct +
    Math.max(0, trialGradeSteps) * 20 +
    Math.max(0, clampedLayer - CORE_SUB_REALMS) * 8 +
    (isGodImmune ? 100 : 0);
  const breakthroughGrade: BreakthroughGrade | undefined = wantsMajorLeap
    ? qualityScore >= 65
      ? 'supreme'
      : qualityScore >= 40
        ? 'heaven'
        : qualityScore >= 20
          ? 'earth'
          : 'mortal'
    : undefined;
  const gradeFoundationBonusPct =
    breakthroughGrade === 'supreme'
      ? 10
      : breakthroughGrade === 'heaven'
        ? 5
        : breakthroughGrade === 'earth'
          ? 2
          : 0;
  const daoFoundationGainPct = (isPushingLimitBreak ? 5 : 0) + gradeFoundationBonusPct;

  if (isGodImmune) {
    const nextRealmDef = realmList[nextRealm];
    const nextLayerName = getLayerNameForPath(path, nextLayer);
    return {
      success: true,
      needsTribulation: false,
      isAscensionGate,
      daoFoundationGainPct,
      breakthroughGrade,
      skippedExtremeDelta,
      trial,
      message: `👑 [Creator God Immunity] ${pathMeta.name} Breakthrough Guaranteed! Ascended to [${nextRealmDef.realmCode} · ${nextRealmDef.chineseName}] ${nextRealmDef.name} — L${nextLayer}/15 (${nextLayerName})${breakthroughGrade ? ` · ${breakthroughGrade.toUpperCase()} Grade` : ''}${daoFoundationGainPct > 0 ? ` · +${daoFoundationGainPct}% Permanent Dao Foundation!` : ''}`,
      newRealmIndex: nextRealm,
      newLayer: nextLayer,
      tribulationDamage: 0n,
    };
  }

  if (currentQi < requiredQi) {
    return {
      success: false,
      needsTribulation: false,
      isAscensionGate: false,
      daoFoundationGainPct: 0,
      skippedExtremeDelta: 0,
      trial,
      message: `Insufficient ${pathMeta.energyName} to attempt breakthrough.`,
      newRealmIndex: clampedRealm,
      newLayer: clampedLayer,
      tribulationDamage: 0n,
    };
  }

  // Base success rate: Core Layers 82%, Limit-Break Layers 68%, Major Realm Leap 62%, Ascension Gate 55%
  const baseRate = isAscensionGate ? 55 : wantsMajorLeap ? 62 : isPushingLimitBreak ? 68 : 82;
  const totalRate = Math.min(
    100,
    baseRate + pillBonusPct + mindBonusPct + manualBonusPct + trialBonusPct
  );

  // Trigger Heavenly Tribulation on major realm leaps with tribulation rounds
  if (wantsMajorLeap && realm.tribulationRounds > 0) {
    const gateMult = isAscensionGate ? 3n : 2n;
    const tribDmg = requiredQi * BigInt(realm.tribulationRounds) * gateMult;
    const gateBanner = isAscensionGate
      ? `⚡ [${MACRO_TIER_META[realm.era].ascensionGateName}] `
      : '';
    return {
      success: true,
      needsTribulation: true,
      isAscensionGate,
      daoFoundationGainPct: 0,
      breakthroughGrade,
      skippedExtremeDelta,
      trial,
      message: `${gateBanner}Trial of ${trial.title} (${trial.chineseTitle})! ${pathMeta.name} Tribulation descends for ${realm.realmCode} ${realm.name} Ascension!`,
      newRealmIndex: clampedRealm,
      newLayer: clampedLayer,
      tribulationDamage: tribDmg,
    };
  }

  const roll = Math.random() * 100;
  if (roll <= totalRate) {
    const nextRealmDef = realmList[nextRealm];
    const nextLayerName = getLayerNameForPath(path, nextLayer);
    const gradeNote = breakthroughGrade ? ` [${breakthroughGrade.toUpperCase()} Grade]` : '';
    const limitNote =
      daoFoundationGainPct > 0 ? ` 🔥 +${daoFoundationGainPct}% Permanent Dao Foundation!` : '';
    return {
      success: true,
      needsTribulation: false,
      isAscensionGate,
      daoFoundationGainPct,
      breakthroughGrade,
      skippedExtremeDelta,
      trial,
      message: `${pathMeta.name} Breakthrough Successful!${gradeNote} Reached [${nextRealmDef.realmCode} · ${nextRealmDef.chineseName}] ${nextRealmDef.name} — L${nextLayer}/15 (${nextLayerName}).${limitNote}`,
      newRealmIndex: nextRealm,
      newLayer: nextLayer,
      tribulationDamage: 0n,
    };
  }

  return {
    success: false,
    needsTribulation: false,
    isAscensionGate: false,
    daoFoundationGainPct: 0,
    skippedExtremeDelta: 0,
    trial,
    message: `Breakthrough failed during ${trial.title}! ${pathMeta.energyName} experienced turbulence, but your ${pathMeta.vesselName} remains intact.`,
    newRealmIndex: clampedRealm,
    newLayer: clampedLayer,
    tribulationDamage: 0n,
  };
}

export function calculateTribulationStrikeDefense(
  strikeDamage: bigint,
  playerCombatPower: bigint,
  isGodImmune: boolean = false
): { survived: boolean; damageTaken: bigint; message: string } {
  if (isGodImmune) {
    return {
      survived: true,
      damageTaken: 0n,
      message:
        '👑 [Creator God Immunity] Heavenly Tribulation Lightning dissolved cleanly (0 Damage Taken)!',
    };
  }

  const defenseThreshold = strikeDamage / 3n;
  const survived = playerCombatPower >= defenseThreshold;
  const actualDamage = playerCombatPower > strikeDamage ? strikeDamage / 5n : strikeDamage / 2n;

  return {
    survived,
    damageTaken: actualDamage,
    message: survived
      ? 'The heavenly thunder strike was dispersed by your impenetrable aura!'
      : 'The heavenly tribulation shattered your defenses! Fortify your body, army, and Dao Heart!',
  };
}

// ============================================================================
// 1. DUAL-AXIS REALM SUPPRESSION & HYPERBOLIC COMBAT (双轴境界压制)
//    S_macro(ΔT) = 1000^ΔT across Mortal / Immortal / Dao planes
//    S_major(ΔM) = 1.25^ΔM inside the same Macro-Tier (20 Major Realms)
// ============================================================================

export function calculateRealmSuppression(
  attackerRealmIndex: number,
  defenderRealmIndex: number,
  defenderIsGodImmune: boolean = false,
  bypassTierDelta: boolean = false
): {
  realmDifference: number;
  macroTierDifference: number;
  damageMultiplier: number;
  incomingDamageReductionPct: number;
  suppressionLabel: string;
} {
  const clampedAttacker = Math.max(0, Math.min(MAX_REALM_INDEX, Math.trunc(attackerRealmIndex)));
  const clampedDefender = Math.max(0, Math.min(MAX_REALM_INDEX, Math.trunc(defenderRealmIndex)));
  const realmDifference = clampedAttacker - clampedDefender;
  const attackerMacro = Math.floor(clampedAttacker / TOTAL_MAJOR_REALMS_PER_MACRO);
  const defenderMacro = Math.floor(clampedDefender / TOTAL_MAJOR_REALMS_PER_MACRO);
  const macroTierDifference = attackerMacro - defenderMacro;

  if (defenderIsGodImmune) {
    return {
      realmDifference,
      macroTierDifference,
      damageMultiplier: 0,
      incomingDamageReductionPct: 100,
      suppressionLabel:
        'Supreme Creator God Immunity (0.0x Incoming Damage · Suppression Nullified)',
    };
  }

  const effectiveMacroDelta = bypassTierDelta ? 0 : macroTierDifference;
  const macroMult =
    effectiveMacroDelta > 0
      ? Math.pow(1000, effectiveMacroDelta)
      : effectiveMacroDelta < 0
        ? Math.pow(0.001, Math.abs(effectiveMacroDelta))
        : 1;

  const intraMajorDelta =
    macroTierDifference === 0
      ? realmDifference
      : (clampedAttacker % TOTAL_MAJOR_REALMS_PER_MACRO) -
        (clampedDefender % TOTAL_MAJOR_REALMS_PER_MACRO);
  const majorMult = Math.pow(1.25, intraMajorDelta);

  const damageMultiplier = Number((macroMult * majorMult).toPrecision(6));

  let incomingDamageReductionPct = 0;
  if (damageMultiplier > 1) {
    incomingDamageReductionPct = Number(((1 - 1 / damageMultiplier) * 100).toFixed(2));
  }

  let suppressionLabel = 'Equal Realm Clash (1.0x Damage)';
  if (effectiveMacroDelta >= 2) {
    suppressionLabel = `Dao-Over-Mortal Absolute Crushing (${damageMultiplier.toLocaleString()}x Damage)`;
  } else if (effectiveMacroDelta === 1) {
    suppressionLabel = `Cross-Plane Macro Suppression (${damageMultiplier.toLocaleString()}x Damage)`;
  } else if (effectiveMacroDelta <= -1) {
    suppressionLabel = `Crushed by Higher Plane (${damageMultiplier}x Damage)`;
  } else if (realmDifference >= 5) {
    suppressionLabel = `Sub-Arc Dominance (${damageMultiplier.toFixed(2)}x Damage)`;
  } else if (realmDifference > 0) {
    suppressionLabel = `Major Realm Suppression (${damageMultiplier.toFixed(2)}x Damage)`;
  } else if (realmDifference < 0) {
    suppressionLabel = `Suppressed by Higher Realm (${damageMultiplier.toFixed(3)}x Damage)`;
  }

  return {
    realmDifference,
    macroTierDifference,
    damageMultiplier,
    incomingDamageReductionPct,
    suppressionLabel,
  };
}

/**
 * Dual-Axis Hyperbolic Defense & Realm Suppression Combat Exchange:
 *   FinalDamage = (ATK_eff^2 / (ATK_eff + DEF_eff)) * S_macro(ΔT) * S_major(ΔM)
 */
export function calculateDualAxisCombatExchange(params: {
  attackerRealmIndex: number;
  attackerLayer: number;
  attackerFoundationMult?: number;
  defenderRealmIndex: number;
  defenderLayer: number;
  defenderFoundationMult?: number;
  weaponPenetrationPct?: number;
  bypassTierDelta?: boolean;
}): DualAxisCombatResult {
  const {
    attackerRealmIndex,
    attackerLayer,
    attackerFoundationMult = 1,
    defenderRealmIndex,
    defenderLayer,
    defenderFoundationMult = 1,
    weaponPenetrationPct = 0,
    bypassTierDelta = false,
  } = params;

  const atkLocal = calculateRenormalizedLocalStats(
    attackerRealmIndex,
    attackerLayer,
    attackerFoundationMult
  );
  const defLocal = calculateRenormalizedLocalStats(
    defenderRealmIndex,
    defenderLayer,
    defenderFoundationMult
  );

  const penFactor = Math.max(0.05, 1 - Math.min(95, Math.max(0, weaponPenetrationPct)) / 100);
  const atkEff = atkLocal.effectiveLocalStat;
  const defEff = defLocal.effectiveLocalStat * penFactor;

  const hyperbolicBaseDamage = (atkEff * atkEff) / Math.max(1, atkEff + defEff);
  const suppression = calculateRealmSuppression(
    attackerRealmIndex,
    defenderRealmIndex,
    false,
    bypassTierDelta
  );

  const macroMultiplier = bypassTierDelta
    ? 1
    : suppression.macroTierDifference > 0
      ? Math.pow(1000, suppression.macroTierDifference)
      : suppression.macroTierDifference < 0
        ? Math.pow(0.001, Math.abs(suppression.macroTierDifference))
        : 1;
  const majorMultiplier = Number((suppression.damageMultiplier / macroMultiplier).toPrecision(5));

  return {
    attackerMacroTier: atkLocal.macroTier as MacroTierIndex,
    defenderMacroTier: defLocal.macroTier as MacroTierIndex,
    macroTierDelta: suppression.macroTierDifference,
    majorRealmDelta: suppression.realmDifference,
    macroMultiplier,
    majorMultiplier,
    hyperbolicBaseDamage: Number(hyperbolicBaseDamage.toFixed(2)),
    finalDamage: Number((hyperbolicBaseDamage * suppression.damageMultiplier).toFixed(2)),
    suppressionTierLabel: suppression.suppressionLabel,
  };
}

// ============================================================================
// 2. THE KARMA SYSTEM (因果红名与天罚系统)
// ============================================================================

export function getKarmaAlignment(karmaValue: number): KarmaAlignment {
  if (karmaValue < 0) return 'red_fiend';
  if (karmaValue >= 300) return 'gold_justice';
  if (karmaValue >= 50) return 'green_innocent';
  return 'white_neutral';
}

export const INITIAL_KARMA_STATE: PlayerKarmaState = {
  karmaValue: 120,
  alignment: 'green_innocent',
  unlawfulKills: 0,
  righteousKills: 0,
  stationarySeconds: 0,
  maxStationaryThresholdSec: 8,
  bountySpiritStones: 0n,
  isLocationRevealed: false,
  lastLightningStrikeMsg: null,
  droppedLootHistory: [],
};

export function evaluatePvPKillKarma(params: {
  currentKarma: PlayerKarmaState;
  attackerRealmIndex: number;
  victimRealmIndex: number;
  victimKarmaValue: number;
  victimName: string;
  isGodImmune?: boolean;
}): {
  updatedKarma: PlayerKarmaState;
  bountyEarnedSpiritStones: bigint;
  message: string;
} {
  const {
    currentKarma,
    attackerRealmIndex,
    victimRealmIndex,
    victimKarmaValue,
    victimName,
    isGodImmune = false,
  } = params;
  const realmGap = Math.max(1, attackerRealmIndex - victimRealmIndex);

  if (isGodImmune) {
    const bountyReward = victimKarmaValue < 0 ? BigInt(Math.abs(victimKarmaValue) * 400) : 0n;
    const updatedKarma: PlayerKarmaState = {
      ...currentKarma,
      karmaValue: Math.max(100_000, currentKarma.karmaValue),
      alignment: 'gold_justice',
      stationarySeconds: 0,
      bountySpiritStones: 0n,
      isLocationRevealed: false,
      lastLightningStrikeMsg: null,
      righteousKills:
        victimKarmaValue < 0 ? currentKarma.righteousKills + 1 : currentKarma.righteousKills,
    };
    return {
      updatedKarma,
      bountyEarnedSpiritStones: bountyReward,
      message: `👑 [Creator God Immunity] Slaying ${victimName} incurred 0 Karma Penalty, 0 Red-Name Reveal & 0 Bounty (Golden Justice Sovereignty intact)!`,
    };
  }

  if (victimKarmaValue >= 0 && attackerRealmIndex > victimRealmIndex) {
    const karmaPenalty = Math.max(250, realmGap * 200);
    const nextVal = Math.min(-100, currentKarma.karmaValue - karmaPenalty);
    const addedBounty = BigInt(realmGap * 50_000);
    const nextBounty = currentKarma.bountySpiritStones + addedBounty;

    const updatedKarma: PlayerKarmaState = {
      ...currentKarma,
      karmaValue: nextVal,
      alignment: 'red_fiend',
      unlawfulKills: currentKarma.unlawfulKills + 1,
      bountySpiritStones: nextBounty,
      isLocationRevealed: true,
    };

    return {
      updatedKarma,
      bountyEarnedSpiritStones: 0n,
      message: `🩸 [RED NAME FIEND] You slaughtered innocent lower-realm cultivator ${victimName}! Karma dropped to ${nextVal}. Map coordinates revealed to Justice Enforcers & Heavenly Tribulation Lightning locked on!`,
    };
  } else if (victimKarmaValue < 0) {
    const nextVal = currentKarma.karmaValue + 150;
    const rewardStones = BigInt(Math.abs(victimKarmaValue) * 400);
    const updatedKarma: PlayerKarmaState = {
      ...currentKarma,
      karmaValue: nextVal,
      alignment: getKarmaAlignment(nextVal),
      righteousKills: currentKarma.righteousKills + 1,
      bountySpiritStones: nextVal >= 0 ? 0n : currentKarma.bountySpiritStones,
      isLocationRevealed: nextVal < 0,
    };

    return {
      updatedKarma,
      bountyEarnedSpiritStones: rewardStones,
      message: `⚖️ [HEAVENLY JUSTICE] Executed Red-Name Fiend ${victimName}! Karma +150 (${nextVal}) & claimed ${rewardStones.toLocaleString()} Spirit Stones Bounty!`,
    };
  }

  const nextVal = currentKarma.karmaValue - 20;
  const updatedKarma: PlayerKarmaState = {
    ...currentKarma,
    karmaValue: nextVal,
    alignment: getKarmaAlignment(nextVal),
    isLocationRevealed: nextVal < 0,
  };

  return {
    updatedKarma,
    bountyEarnedSpiritStones: 0n,
    message: `⚔️ Defeated ${victimName} in an equal-realm duel (Karma ${nextVal}).`,
  };
}

export function tickRedNameStationaryLightning(params: {
  karma: PlayerKarmaState;
  isMoving: boolean;
  deltaSec?: number;
  isGodImmune?: boolean;
}): {
  updatedKarma: PlayerKarmaState;
  struckByInstantKillLightning: boolean;
  warningMessage: string | null;
} {
  const { karma, isMoving, deltaSec = 1, isGodImmune = false } = params;

  if (isGodImmune) {
    return {
      updatedKarma: {
        ...karma,
        stationarySeconds: 0,
        lastLightningStrikeMsg: '👑 [Creator God Immunity] Heavenly Judgment Lightning nullified.',
      },
      struckByInstantKillLightning: false,
      warningMessage: '👑 [Creator God Immunity] Immune to Heavenly Judgment Lightning.',
    };
  }

  if (karma.karmaValue >= 0) {
    return {
      updatedKarma: { ...karma, stationarySeconds: 0, lastLightningStrikeMsg: null },
      struckByInstantKillLightning: false,
      warningMessage: null,
    };
  }

  if (isMoving) {
    return {
      updatedKarma: {
        ...karma,
        stationarySeconds: 0,
        lastLightningStrikeMsg: null,
      },
      struckByInstantKillLightning: false,
      warningMessage: null,
    };
  }

  const nextStationary = karma.stationarySeconds + deltaSec;
  if (nextStationary >= karma.maxStationaryThresholdSec) {
    const strikeMsg =
      '⚡ [HEAVENLY JUDGMENT LIGHTNING] You lingered stationary as a Red-Name Fiend! Instant-Kill Crimson Tribulation Bolt struck your vessel!';
    return {
      updatedKarma: {
        ...karma,
        stationarySeconds: 0,
        lastLightningStrikeMsg: strikeMsg,
      },
      struckByInstantKillLightning: true,
      warningMessage: strikeMsg,
    };
  }

  const remaining = Math.max(0, karma.maxStationaryThresholdSec - nextStationary);
  return {
    updatedKarma: {
      ...karma,
      stationarySeconds: nextStationary,
    },
    struckByInstantKillLightning: false,
    warningMessage:
      remaining <= 3
        ? `⚠️ Tribulation Clouds Locking On! Move immediately (${remaining}s until Instant-Kill Lightning)!`
        : null,
  };
}

export function resolveRedNameDeathLootDrop(params: {
  karma: PlayerKarmaState;
  equippedManuals: Record<CultivationPath, string | null>;
  inventoryPills: Record<string, number>;
  isGodImmune?: boolean;
}): {
  updatedEquippedManuals: Record<CultivationPath, string | null>;
  updatedInventoryPills: Record<string, number>;
  updatedKarma: PlayerKarmaState;
  droppedItemName: string;
} {
  const { karma, equippedManuals, inventoryPills, isGodImmune = false } = params;
  if (isGodImmune) {
    return {
      updatedEquippedManuals: { ...equippedManuals },
      updatedInventoryPills: { ...inventoryPills },
      updatedKarma: { ...karma },
      droppedItemName: 'NONE — IMMUNE (Creator God Sovereignty)',
    };
  }

  const nextEquipped = { ...equippedManuals };
  const nextPills = { ...inventoryPills };
  let droppedItemName = '10,000 Spirit Stones Pouch';

  for (const path of CULTIVATION_PATH_LIST) {
    const eqId = nextEquipped[path];
    if (eqId) {
      const manual = getManualById(eqId);
      droppedItemName = manual
        ? `Equipped Manual: ${manual.name} (${manual.chineseName})`
        : `Equipped Manual (${eqId})`;
      nextEquipped[path] = null;
      break;
    }
  }

  if (droppedItemName === '10,000 Spirit Stones Pouch') {
    for (const [pillId, count] of Object.entries(nextPills)) {
      if (count > 0) {
        const pillDef = CULTIVATION_PILLS.find((p) => p.id === pillId);
        droppedItemName = `Spirit Pill: ${pillDef ? pillDef.name : pillId} x1`;
        nextPills[pillId] = count - 1;
        break;
      }
    }
  }

  const nextHistory = [droppedItemName, ...karma.droppedLootHistory].slice(0, 8);

  return {
    updatedEquippedManuals: nextEquipped,
    updatedInventoryPills: nextPills,
    updatedKarma: {
      ...karma,
      droppedLootHistory: nextHistory,
    },
    droppedItemName,
  };
}

// ============================================================================
// 3. SOCIAL STRUCTURE: MASTER & DISCIPLE HIERARCHY (师徒传承与气运反哺)
// ============================================================================

export const MYSTICAL_POWER_SKILLS: MysticalPowerSkill[] = [
  {
    id: 'skill_heaven_earth_sleeve',
    name: 'Mystical Power: Heaven Earth Sleeve',
    chineseName: '大神通 · 袖里乾坤',
    tier: 'mortal',
    requiredRealmIndex: 10, // M11 Golden Core+
    description:
      'Compresses an entire pocket dimension inside your robe sleeve to trap enemy armies and harvest spirit veins.',
    combatMultiplierBonus: 0.45,
    transcriptionCostQi: 150_000n,
    transcriptionCostDiamonds: 400n,
    marketValueSpiritStones: 25_000n,
    icon: '🌌',
  },
  {
    id: 'skill_six_paths_seal',
    name: 'Mystical Power: Six Paths Reincarnation Seal',
    chineseName: '大神通 · 六道轮回印',
    tier: 'immortal',
    requiredRealmIndex: 20, // I01 Loose Immortal+
    description:
      'Manifests the Six Paths of Reincarnation in a single palm strike, banishing enemy souls into rebirth.',
    combatMultiplierBonus: 0.75,
    transcriptionCostQi: 500_000n,
    transcriptionCostDiamonds: 800n,
    marketValueSpiritStones: 65_000n,
    icon: '☯️',
  },
  {
    id: 'skill_sword_qi_meridian',
    name: 'Mystical Power: Primordial Chaos Sword Qi',
    chineseName: '无上神通 · 鸿蒙剑气',
    tier: 'immortal',
    requiredRealmIndex: 30, // I11 Immortal Emperor+
    description:
      'Fires an invisible thread of primordial chaos sword intent across star domains, piercing formations.',
    combatMultiplierBonus: 1.25,
    transcriptionCostQi: 2_000_000n,
    transcriptionCostDiamonds: 1_500n,
    marketValueSpiritStones: 180_000n,
    icon: '⚔️',
  },
  {
    id: 'skill_simulated_curse_book',
    name: 'Mystical Power: Book of Misfortune & Karma',
    chineseName: '至高神通 · 厄运天书',
    tier: 'dao',
    requiredRealmIndex: 40, // D01 Heavenly Dao Saint+
    description:
      'Secluded cursing art that silently erodes an enemy sovereign’s luck and triggers sudden Qi deviation.',
    combatMultiplierBonus: 2.5,
    transcriptionCostQi: 10_000_000n,
    transcriptionCostDiamonds: 3_500n,
    marketValueSpiritStones: 500_000n,
    icon: '📕',
  },
];

export const INITIAL_DISCIPLES: Disciple[] = [
  {
    id: 'disciple_yang_tiandong',
    name: 'Yang Tiandong',
    chineseName: '杨天冬 · 亲传大弟子',
    realmIndex: 10, // M11 Golden Core
    layer: 5,
    loyalty: 98,
    distanceMeters: 12,
    baseSpiritStonesPerSec: 450n,
    baseQiPerSec: 1_800n,
    equippedSkills: ['skill_heaven_earth_sleeve'],
    avatarIcon: '🗡️',
  },
  {
    id: 'disciple_su_qi',
    name: 'Su Qi (Fortune Calamity)',
    chineseName: '苏岐 · 气运之子',
    realmIndex: 7, // M08 Foundation Establishment
    layer: 8,
    loyalty: 94,
    distanceMeters: 28,
    baseSpiritStonesPerSec: 320n,
    baseQiPerSec: 1_100n,
    equippedSkills: [],
    avatarIcon: '🍀',
  },
  {
    id: 'disciple_tu_linger',
    name: 'Tu Ling’er',
    chineseName: '屠灵儿 · 护洞灵侍',
    realmIndex: 10, // M11 Golden Core
    layer: 2,
    loyalty: 100,
    distanceMeters: 8,
    baseSpiritStonesPerSec: 390n,
    baseQiPerSec: 1_500n,
    equippedSkills: [],
    avatarIcon: '🦊',
  },
  {
    id: 'disciple_murong_qi',
    name: 'Murong Qi',
    chineseName: '慕容起 · 剑道传人',
    realmIndex: 7, // M08 Foundation Establishment
    layer: 6,
    loyalty: 91,
    distanceMeters: 140,
    baseSpiritStonesPerSec: 520n,
    baseQiPerSec: 950n,
    equippedSkills: [],
    avatarIcon: '⚡',
  },
];

export function calculateMasterDiscipleEconomy(params: {
  masterRealmIndex: number;
  disciples: Disciple[];
  masterTaxRatePct: number;
}): {
  proximitySpeedBuffPct: number;
  nearDisciplesCount: number;
  totalMasterTaxSpiritStonesPerSec: bigint;
  totalMasterTaxQiPerSec: bigint;
  discipleBreakdowns: Array<{
    discipleId: string;
    isNearMaster: boolean;
    effectiveBuffPct: number;
    grossSpiritStonesPerSec: bigint;
    taxedToMasterSpiritStones: bigint;
    netDiscipleQiPerSec: bigint;
    taxedToMasterQi: bigint;
  }>;
} {
  const { masterRealmIndex, disciples, masterTaxRatePct } = params;
  const clampedTaxPct = Math.max(5, Math.min(50, masterTaxRatePct));
  const proximitySpeedBuffPct = 40 + Math.min(180, masterRealmIndex * 5);

  let nearDisciplesCount = 0;
  let totalMasterTaxSpiritStonesPerSec = 0n;
  let totalMasterTaxQiPerSec = 0n;

  const discipleBreakdowns = disciples.map((d) => {
    const isNearMaster = d.distanceMeters <= 50 && masterRealmIndex >= d.realmIndex;
    if (isNearMaster) nearDisciplesCount += 1;

    const skillBonusPct = d.equippedSkills.length * 35;
    const effectiveBuffPct = (isNearMaster ? proximitySpeedBuffPct : 0) + skillBonusPct;
    const buffMult = 1 + effectiveBuffPct / 100;

    const grossStones = BigInt(Math.floor(Number(d.baseSpiritStonesPerSec) * buffMult));
    const grossQi = BigInt(Math.floor(Number(d.baseQiPerSec) * buffMult));

    const taxedStones = (grossStones * BigInt(clampedTaxPct)) / 100n;
    const taxedQi = (grossQi * BigInt(clampedTaxPct)) / 100n;
    const netDiscipleQi = grossQi - taxedQi;

    totalMasterTaxSpiritStonesPerSec += taxedStones;
    totalMasterTaxQiPerSec += taxedQi;

    return {
      discipleId: d.id,
      isNearMaster,
      effectiveBuffPct,
      grossSpiritStonesPerSec: grossStones,
      taxedToMasterSpiritStones: taxedStones,
      netDiscipleQiPerSec: netDiscipleQi,
      taxedToMasterQi: taxedQi,
    };
  });

  return {
    proximitySpeedBuffPct,
    nearDisciplesCount,
    totalMasterTaxSpiritStonesPerSec,
    totalMasterTaxQiPerSec,
    discipleBreakdowns,
  };
}

export function createTransmissionSkillScroll(params: {
  skillId: string;
  masterName: string;
  currentQi: bigint;
  currentDiamonds: bigint;
  learnedSkills: string[];
}): {
  success: boolean;
  scroll?: SkillScrollItem;
  qiCost: bigint;
  diamondCost: bigint;
  message: string;
} {
  const { skillId, masterName, currentQi, currentDiamonds, learnedSkills } = params;
  const skill = MYSTICAL_POWER_SKILLS.find((s) => s.id === skillId);
  if (!skill) {
    return {
      success: false,
      qiCost: 0n,
      diamondCost: 0n,
      message: 'Mystical Power technique not found in Sect Archives.',
    };
  }

  if (!learnedSkills.includes(skillId)) {
    return {
      success: false,
      qiCost: 0n,
      diamondCost: 0n,
      message: `You must first comprehend [${skill.name}] before transcribing a Skill Scroll.`,
    };
  }

  if (currentQi < skill.transcriptionCostQi || currentDiamonds < skill.transcriptionCostDiamonds) {
    return {
      success: false,
      qiCost: skill.transcriptionCostQi,
      diamondCost: skill.transcriptionCostDiamonds,
      message: `Insufficient Qi or Diamonds to transcribe [${skill.name}] into a Jade Skill Scroll.`,
    };
  }

  const scroll: SkillScrollItem = {
    scrollId: `scroll_${skill.id}_${Date.now()}`,
    skillId: skill.id,
    skillName: skill.name,
    chineseName: skill.chineseName,
    creatorMasterName: masterName,
    combatMultiplierBonus: skill.combatMultiplierBonus,
    marketValueSpiritStones: skill.marketValueSpiritStones,
    createdAt: Date.now(),
  };

  return {
    success: true,
    scroll,
    qiCost: skill.transcriptionCostQi,
    diamondCost: skill.transcriptionCostDiamonds,
    message: `📜 Transcribed [${skill.name} (${skill.chineseName})] into a transferable Jade Skill Scroll!`,
  };
}

// ============================================================================
// 4. VISUALIZING POWER: THE "AURA" (60-REALM PROGRESSION CUES)
// ============================================================================

/**
 * Resolves the 3D & HDR10+ visual cue across all 60 Major Realms (M01–D20):
 * - M01..M07 (0..6): Mortal Awakening — no external aura.
 * - M08..M10 (7..9): Foundation Establishment to Core Formation — faint white glow.
 * - M11 (10): Golden Core — spinning Golden Core in translucent chest & back.
 * - M12..I20 (11..39): Nascent Soul through Hunyuan Golden Immortal — floating astral avatar (+ Immortal halos at I01+).
 * - D01..D20 (40..59): Dao Realm — Divine Halos (4000 nits HDR10+, scaled by masteredGreatDaos).
 */
export function getCultivationAuraVisualSpec(
  realmIndex: number,
  masteredGreatDaos: number = 3
): CultivationAuraVisualSpec {
  const clampedRealm = Math.max(0, Math.min(MAX_REALM_INDEX, Math.trunc(realmIndex)));
  const clampedDaos = Math.max(1, Math.min(12, masteredGreatDaos));

  if (clampedRealm <= 6) {
    const r = QI_REALMS[clampedRealm];
    return {
      cueType: 'none',
      label: `${r.realmCode} ${r.name} (Mortal Vessel — No External Aura)`,
      chineseLabel: `${r.chineseName} · 返璞归真`,
      description:
        'No external aura or overhead level tag. Ambient Mortal Qi circulates quietly within your meridians.',
      primaryColorHex: '#94a3b8',
      secondaryColorHex: '#475569',
      hdrPeakLuminanceNits: 120,
      haloCount: 0,
      hasTranslucentChestCore: false,
      hasFloatingBabyAvatar: false,
      suppressOverheadLevelTag: true,
    };
  }

  if (clampedRealm <= 9) {
    const r = QI_REALMS[clampedRealm];
    return {
      cueType: 'faint_white_glow',
      label: `${r.realmCode} ${r.name} (Faint White Mist Glow)`,
      chineseLabel: `${r.chineseName} · 莹白微光`,
      description:
        'A translucent white spiritual mist radiates softly from purified pores and open meridians.',
      primaryColorHex: '#f8fafc',
      secondaryColorHex: '#bae6fd',
      hdrPeakLuminanceNits: 420,
      haloCount: 0,
      hasTranslucentChestCore: false,
      hasFloatingBabyAvatar: false,
      suppressOverheadLevelTag: true,
    };
  }

  if (clampedRealm === 10) {
    return {
      cueType: 'spinning_golden_core',
      label: 'M11 Golden Core (Spinning Golden Core in Translucent Chest & Back)',
      chineseLabel: '金丹大成 · 胸腹金丹旋转',
      description:
        'A literal solid Golden Core spins rapidly behind the back and gleams inside a translucent chest dantian.',
      primaryColorHex: '#fbbf24',
      secondaryColorHex: '#f59e0b',
      hdrPeakLuminanceNits: 1150,
      haloCount: 1,
      hasTranslucentChestCore: true,
      hasFloatingBabyAvatar: false,
      suppressOverheadLevelTag: true,
    };
  }

  if (clampedRealm >= 40) {
    const r = QI_REALMS[clampedRealm];
    return {
      cueType: 'divine_halos',
      label: `${r.realmCode} ${r.name} (${clampedDaos} Great Dao Divine Halos)`,
      chineseLabel: `${r.chineseName} · ${clampedDaos}道法则神轮`,
      description: `Supreme Dao Realm Divine Halos revolve behind the sovereign. Each mastered Great Dao law manifests an additional HDR10+ Halo (${clampedDaos} active).`,
      primaryColorHex: '#fde047',
      secondaryColorHex: '#c084fc',
      hdrPeakLuminanceNits: 4000,
      haloCount: clampedDaos,
      hasTranslucentChestCore: true,
      hasFloatingBabyAvatar: false,
      suppressOverheadLevelTag: true,
    };
  }

  // Realm indices 11..39 (M12 Nascent Soul through I20 Hunyuan Golden Immortal)
  const r = QI_REALMS[clampedRealm];
  const isImmortal = clampedRealm >= 20;
  return {
    cueType: 'floating_nascent_baby',
    label: isImmortal
      ? `${r.realmCode} ${r.name} (Immortal Astral Avatar & Celestial Rings)`
      : `${r.realmCode} ${r.name} (Floating Astral Nascent Avatar)`,
    chineseLabel: isImmortal ? `${r.chineseName} · 仙界法相` : `${r.chineseName} · 元婴显圣`,
    description: isImmortal
      ? 'An Immortal Astral Avatar hovers serenely above your crown, ringed by shimmering Immortal Essence halos.'
      : 'A luminous astral Nascent Soul avatar floats above the cultivator’s crown, meditating in lotus posture.',
    primaryColorHex: isImmortal ? '#fbbf24' : '#38bdf8',
    secondaryColorHex: '#a855f7',
    hdrPeakLuminanceNits: isImmortal ? 2600 : 1850,
    haloCount: isImmortal ? 2 : 0,
    hasTranslucentChestCore: false,
    hasFloatingBabyAvatar: true,
    suppressOverheadLevelTag: true,
  };
}

// ============================================================================
// 5. FRESH MORTAL REALM STARTING STATE (Starts at Mortal Realm M01 · Layer 1)
// ============================================================================

/**
 * Creates a clean starting cultivation state rooted at Mortal Realm M01, Layer 1
 * across all 5 core paths (Qi, Body, Soul, Mind, Weapon), with starter Mortal manuals
 * and ready-to-awaken specialty paths (Bloodline, Array, Karma).
 */
export function createInitialMortalCultivationState(): PlayerCultivationState {
  const starterManuals: Record<string, OwnedManualState> = {
    manual_qi_jade_pure: { manualId: 'manual_qi_jade_pure', level: 1 },
    manual_body_vajra_marrow: { manualId: 'manual_body_vajra_marrow', level: 1 },
    manual_soul_astral_visualization: { manualId: 'manual_soul_astral_visualization', level: 1 },
    manual_mind_longevity_seclusion: { manualId: 'manual_mind_longevity_seclusion', level: 1 },
    manual_weapon_iron_edge: { manualId: 'manual_weapon_iron_edge', level: 1 },
  };

  return {
    currentRealmIndex: 0, // Mortal Realm M01: Qi Sensing
    currentLayer: 1, // Layer 1/15: Initial Flow
    currentQi: 0n,
    passiveQiPerSec: calculatePassiveQiRate(0, 'clear', false, 'qi', 0, 1, 35),
    paths: {
      qi: {
        realmIndex: 0,
        layer: 1,
        currentEnergy: 0n,
        daoFoundationMult: 1,
        extremeLayersCleared: 0,
      },
      body: {
        realmIndex: 0,
        layer: 1,
        currentEnergy: 0n,
        daoFoundationMult: 1,
        extremeLayersCleared: 0,
      },
      soul: {
        realmIndex: 0,
        layer: 1,
        currentEnergy: 0n,
        daoFoundationMult: 1,
        extremeLayersCleared: 0,
      },
      mind: {
        realmIndex: 0,
        layer: 1,
        currentEnergy: 0n,
        daoFoundationMult: 1,
        extremeLayersCleared: 0,
      },
      weapon: {
        realmIndex: 0,
        layer: 1,
        currentEnergy: 0n,
        daoFoundationMult: 1,
        extremeLayersCleared: 0,
      },
    },
    specialtyPaths: {},
    ownedManuals: starterManuals,
    equippedManuals: {
      qi: 'manual_qi_jade_pure',
      body: 'manual_body_vajra_marrow',
      soul: 'manual_soul_astral_visualization',
      mind: 'manual_mind_longevity_seclusion',
      weapon: 'manual_weapon_iron_edge',
    },
    scriptureFragments: 30,
    secludedYears: 0,
    tribulationUnderway: false,
    tribulationStrikesLeft: 0,
    tribulationDamageRating: 0n,
    inventoryPills: {
      pill_qi_condensation: 3,
      pill_dragon_blood_temper: 2,
      pill_nascent_soul: 2,
      pill_bodhi_heart: 2,
      pill_sword_intent_temper: 2,
    },
    selectedRoot: 'chaos',
    rootPurityPct: 100,
    karma: { ...INITIAL_KARMA_STATE },
    disciples: INITIAL_DISCIPLES.map((d) => ({ ...d, realmIndex: 0, layer: 1 })),
    masterTaxRatePct: 20,
    learnedMysticalSkills: [],
    skillScrollInventory: [],
    spiritStones: 5_000n,
    masteredGreatDaos: 0,
    auraOverrideRealmIndex: null,
    veteranScrolls: 1,
    veteranScrollsComprehended: 0,
    daoValidationDoctrine: 'force',
    nomenclaturePreset: 'bilingual',
    lifespan: createInitialLifespanState(),
    activeEcologicalZoneId: 'zone_mortal_outer_wilds',
    activePocketRealmId: null,
    secretRealmClears: {},
    completedTrialCount: 0,
    heritage: createInitialHeritageState('chaos', 100),
    meridians: createInitialMeridianState(),
    crafting: createInitialCraftingState(),
  };
}

// ============================================================================
// 6. ROTATING BREAKTHROUGH TRIALS, FOUNDATION RECASTING, HYBRID SKILLS & FOG OF KNOWLEDGE
// ============================================================================

export const BREAKTHROUGH_TRIAL_SPECS: readonly BreakthroughTrialSpec[] = [
  {
    type: 'alchemical_feng_shui',
    title: 'Alchemical & Feng Shui Resonance',
    chineseTitle: '丹道风水共鸣',
    icon: '⚗️',
    description:
      'Align ambient Spirit Vein weather, seasonal ley-lines, and refined alchemy pills to maximize breakthrough grade.',
    bonusSourceHint: 'Boosted by Alchemy Pills & Storm/Aurora Weather',
  },
  {
    type: 'meridian_puzzle',
    title: 'Meridian Circulation Convergence',
    chineseTitle: '经脉周天运转',
    icon: '🌀',
    description:
      'Route Yin-Yang Qi through all 9 Luoshu Palaces in balance to stabilize your inner core without meridian overload.',
    bonusSourceHint: 'Boosted by Equipped Cultivation Manuals',
  },
  {
    type: 'tribulation_heart_demon',
    title: 'Heavenly Tribulation & Heart-Demon Trial',
    chineseTitle: '天劫心魔试炼',
    icon: '⚡',
    description:
      'Endure cascading celestial lightning and shatter mirrored Heart-Demon illusions with pure Dao Heart resolve.',
    bonusSourceHint: 'Boosted by Mind Cultivation & Body Defense',
  },
  {
    type: 'dao_debate_pilgrimage',
    title: 'Dao Debate & World Pilgrimage',
    chineseTitle: '论道红尘历练',
    icon: '📜',
    description:
      'Debate rival sect elders, comprehend ancient steles, and fulfill karmic vows across the open world.',
    bonusSourceHint: 'Boosted by Multi-Path Sync & Secluded Comprehension',
  },
];

export function getBreakthroughTrialForRealm(realmIndex: number): BreakthroughTrialSpec {
  const safeIndex = Math.max(0, Math.trunc(realmIndex));
  return BREAKTHROUGH_TRIAL_SPECS[safeIndex % BREAKTHROUGH_TRIAL_SPECS.length];
}

export const DAO_VALIDATION_DOCTRINES: Record<DaoValidationDoctrine, DaoValidationDoctrineSpec> = {
  force: {
    id: 'force',
    name: 'Prove Dao by Force',
    chineseName: '以力证道',
    icon: '⚔️',
    unlockRealmIndex: 36, // I17
    summary:
      'Shatter Heavenly Dao shackles through absolute personal power and raw Chaos-cleaving might—completely unbound by universe limits.',
    combatBonusLabel: '+25% Dual-Axis Combat ATK · Unbound outside Home Universe',
    tradeoffLabel: 'Highest Heavenly Tribulation lethality at Dao Gate',
    atkBonusPct: 25,
    breakthroughBonusPct: 0,
    passiveSpeedBonusPct: 10,
  },
  three_corpses: {
    id: 'three_corpses',
    name: 'Sever the Three Corpses',
    chineseName: '斩三尸证道',
    icon: '☯️',
    unlockRealmIndex: 36, // I17
    summary:
      'Sever Good, Evil, and Self obsessions into autonomous Innate-Treasure Avatars for steady, harmonious Sainthood.',
    combatBonusLabel: '+15% Breakthrough Odds · Autonomous Good/Evil/Self Avatars',
    tradeoffLabel: 'Tied to Heavenly Dao Karma inside Home Realmverse',
    atkBonusPct: 10,
    breakthroughBonusPct: 15,
    passiveSpeedBonusPct: 15,
  },
  inner_world: {
    id: 'inner_world',
    name: 'Inner World Validation',
    chineseName: '以界证道',
    icon: '🌌',
    unlockRealmIndex: 36, // I17
    summary:
      'Evolve your personal Cave-Heaven into a self-sustaining Immortal Universe that feeds infinite providence back to its creator.',
    combatBonusLabel: '+35% Passive Energy Rate · Living Inner Grotto-Heaven Yield',
    tradeoffLabel: 'Requires heavy Spirit Vein & resource investment',
    atkBonusPct: 12,
    breakthroughBonusPct: 8,
    passiveSpeedBonusPct: 35,
  },
};

export const HYBRID_RESONANCE_SKILLS: readonly HybridResonanceSkill[] = [
  {
    id: 'hybrid_flying_sword_storm',
    name: 'Flying Sword Storm',
    chineseName: '万剑归宗阵',
    icon: '🗡️',
    requiredPaths: ['qi', 'weapon'],
    minSyncedRealmIndex: 0,
    minSyncedPathCount: 2,
    effectSummary: 'Qi + Weapon Sync: +15% Spell & Armor-Piercing Sword Barrage.',
    daoFoundationBonusPct: 15,
  },
  {
    id: 'hybrid_blood_spirit_berserk',
    name: 'Blood-Spirit Berserk',
    chineseName: '血魂狂战体',
    icon: '🔥',
    requiredPaths: ['body', 'soul'],
    minSyncedRealmIndex: 0,
    minSyncedPathCount: 2,
    effectSummary: 'Body + Soul Sync: +18% Max HP, Soul Crit & Tribulation Poise.',
    daoFoundationBonusPct: 15,
  },
  {
    id: 'hybrid_heavenly_dao_insight',
    name: 'Heavenly Dao Insight',
    chineseName: '天心明悟诀',
    icon: '💎',
    requiredPaths: ['qi', 'mind'],
    minSyncedRealmIndex: 0,
    minSyncedPathCount: 2,
    effectSummary: 'Qi + Mind Sync: +20% Cultivation Speed & Inner Demon Guard.',
    daoFoundationBonusPct: 15,
  },
  {
    id: 'hybrid_jing_qi_shen_unity',
    name: 'Jing-Qi-Shen Unity',
    chineseName: '精气神三花合一',
    icon: '🪷',
    requiredPaths: ['qi', 'body', 'soul'],
    minSyncedRealmIndex: 1,
    minSyncedPathCount: 3,
    effectSummary: '3-Path Sync: +40% Dao Foundation & -35% Heavenly Tribulation Damage.',
    daoFoundationBonusPct: 40,
  },
  {
    id: 'hybrid_same_realm_invincible',
    name: 'Same-Realm Invincible',
    chineseName: '五道圆满·同境无敌',
    icon: '👑',
    requiredPaths: ['qi', 'body', 'soul', 'mind', 'weapon'],
    minSyncedRealmIndex: 2,
    minSyncedPathCount: 5,
    effectSummary:
      '5-Path Omni-Sync: Unlocks cross-realm dominance (+1 to +2 Major Realms challenge parity).',
    daoFoundationBonusPct: 60,
  },
];

export function getUnlockedHybridResonanceSkills(
  paths: Partial<Record<CultivationPath, CultivationPathProgress>> &
    Pick<Record<CultivationPath, CultivationPathProgress>, 'qi' | 'body' | 'soul' | 'mind'>
): Array<HybridResonanceSkill & { unlocked: boolean; activeSyncedRealmIndex: number }> {
  const allCore: Record<CultivationPath, CultivationPathProgress> = {
    qi: paths.qi,
    body: paths.body,
    soul: paths.soul,
    mind: paths.mind,
    weapon: paths.weapon ?? { realmIndex: 0, layer: 1, currentEnergy: 0n },
  };
  const synergy = calculateFourPathSynergy(allCore);

  return HYBRID_RESONANCE_SKILLS.map((skill) => {
    const reqRealms = skill.requiredPaths.map((p) => allCore[p].realmIndex);
    const minReqRealm = Math.min(...reqRealms);
    const maxReqRealm = Math.max(...reqRealms);
    const pathsWithinOne = maxReqRealm - minReqRealm <= 1;
    const unlocked =
      pathsWithinOne &&
      minReqRealm >= skill.minSyncedRealmIndex &&
      synergy.syncedPathCount >= skill.minSyncedPathCount;

    return {
      ...skill,
      unlocked,
      activeSyncedRealmIndex: minReqRealm,
    };
  });
}

/**
 * Progressive Disclosure ("Fog of Knowledge"):
 * Unveils cultivation horizons organically so new M01 mortals aren't overwhelmed on Hour 1.
 */
export function getFogOfKnowledgeHorizon(highestRealmIndex: number): FogOfKnowledgeHorizon {
  const clamped = Math.max(0, Math.min(MAX_REALM_INDEX, Math.trunc(highestRealmIndex)));
  if (clamped < 7) {
    return {
      maxVisibleRealmIndex: 6, // M01–M07
      horizonTitle: 'Mortal Martial Horizon (M01–M07)',
      nextMilestoneHint:
        'Reach M08 Foundation Establishment to unveil Core & Soul Realms (M08–M14).',
      immortalRevealed: false,
      daoRevealed: false,
    };
  }
  if (clamped < 12) {
    return {
      maxVisibleRealmIndex: 13, // M01–M14
      horizonTitle: 'Inner Sect Horizon (M01–M14)',
      nextMilestoneHint: 'Reach M13 Spirit Severing to unveil Mortal Ascension Realms (M15–M20).',
      immortalRevealed: false,
      daoRevealed: false,
    };
  }
  if (clamped < 17) {
    return {
      maxVisibleRealmIndex: 19, // M01–M20
      horizonTitle: 'Mortal Plane Zenith (M01–M20)',
      nextMilestoneHint: 'Reach M18 to pierce the celestial veil of the Immortal Plane (I01–I20).',
      immortalRevealed: false,
      daoRevealed: false,
    };
  }
  if (clamped < 20) {
    return {
      maxVisibleRealmIndex: 39, // M01–I20
      horizonTitle: 'Immortal Ascension Horizon (M01–I20)',
      nextMilestoneHint:
        'Ascend to Immortal Realm (I01) to glimpse the Primordial Dao Plane (D01–D20).',
      immortalRevealed: true,
      daoRevealed: false,
    };
  }
  return {
    maxVisibleRealmIndex: 59, // Full 60 Realms
    horizonTitle: 'Cosmic Omniscience (M01–D20)',
    nextMilestoneHint: 'All three planes (Mortal, Immortal, and Dao) are unveiled.',
    immortalRevealed: true,
    daoRevealed: true,
  };
}

/**
 * Anti-Bricking Foundation Recasting Cost:
 * Lets players who ascended at Layer 9 retroactively temper skipped Extreme Layers (L10–L15).
 */
export function calculateFoundationRecastCost(realmIndex: number): bigint {
  const safeRealm = Math.max(0, Math.min(MAX_REALM_INDEX, Math.trunc(realmIndex)));
  return BigInt(Math.round(500 * Math.pow(1.18, safeRealm)));
}

export function recastSkippedFoundationLayer(
  state: PlayerCultivationState,
  path: AnyCultivationPath
): {
  success: boolean;
  spiritStoneCost: bigint;
  updatedState: PlayerCultivationState;
  message: string;
} {
  const isCore = (CULTIVATION_PATH_LIST as readonly string[]).includes(path);
  const progress: CultivationPathProgress | undefined = isCore
    ? state.paths[path as CultivationPath]
    : state.specialtyPaths?.[path as SpecialtyCultivationPath];

  if (!progress || (progress.skippedExtremeLayers ?? 0) <= 0) {
    return {
      success: false,
      spiritStoneCost: 0n,
      updatedState: state,
      message: 'No skipped Extreme Layers remain to recast on this path.',
    };
  }

  const cost = calculateFoundationRecastCost(progress.realmIndex);
  const stones = state.spiritStones ?? 0n;
  if (stones < cost) {
    return {
      success: false,
      spiritStoneCost: cost,
      updatedState: state,
      message: `Need ${cost.toLocaleString()} Spirit Stones to recast a skipped Extreme Foundation Layer.`,
    };
  }

  const updatedProgress: CultivationPathProgress = {
    ...progress,
    daoFoundationMult: Number(Math.min(10, (progress.daoFoundationMult ?? 1) + 0.05).toFixed(2)),
    extremeLayersCleared: (progress.extremeLayersCleared ?? 0) + 1,
    skippedExtremeLayers: Math.max(0, (progress.skippedExtremeLayers ?? 0) - 1),
  };

  const updatedState: PlayerCultivationState = isCore
    ? {
        ...state,
        spiritStones: stones - cost,
        paths: {
          ...state.paths,
          [path as CultivationPath]: updatedProgress,
        },
      }
    : {
        ...state,
        spiritStones: stones - cost,
        specialtyPaths: {
          ...(state.specialtyPaths ?? {}),
          [path as SpecialtyCultivationPath]: updatedProgress,
        },
      };

  return {
    success: true,
    spiritStoneCost: cost,
    updatedState,
    message: `🔥 Foundation Recast Complete! Recovered +5% Permanent Dao Foundation (${updatedProgress.daoFoundationMult?.toFixed(2)}x) on ${ALL_PATHS_META[path].name}.`,
  };
}
