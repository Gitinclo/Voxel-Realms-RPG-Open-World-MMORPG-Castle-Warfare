/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Deep Cultivation Systems Engine:
 * 1. Spirit Roots (Weather-Linked Aptitude), Innate Physiques, and Bloodline Awakening
 * 2. 12-Primary + 8-Extraordinary Meridian Veins & Heart-Demon Shadow Doppelgänger Encounters
 * 3. Alchemy Cauldron, Talisman Inscription, and Artifact Forging + Spirit Stone Socketing
 */

import type {
  ActiveTalismanBuff,
  BloodlineLineageId,
  BloodlineLineageSpec,
  CraftingDiscipline,
  CraftingRecipeSpec,
  CultivationCraftingState,
  CultivatorHeritageState,
  ForgedArtifactItem,
  HeritageBonusSummary,
  InnatePhysiqueId,
  InnatePhysiqueSpec,
  MeridianBonusSummary,
  MeridianNodeSpec,
  MeridianSystemState,
  MindDemonEncounterResult,
  MindDemonStatus,
  PlayerCultivationState,
  SpiritRootElement,
  SpiritRootGrade,
  SpiritRootSpec,
} from '../types/cultivation';
import type { WeatherType } from './weather';

// ============================================================================
// 1. SPIRIT ROOTS, INNATE PHYSIQUES & BLOODLINE AWAKENING
// ============================================================================

export const SPIRIT_ROOT_SPECS: Record<SpiritRootElement, SpiritRootSpec> = {
  lightning: {
    element: 'lightning',
    name: 'Heavenly Thunder Root',
    chineseName: '天雷灵根',
    cleanEnglishName: 'Storm-Conductive Root',
    favoredWeather: 'storm',
    favoredWeatherMult: 1.65,
    baseQiMult: 1.25,
    tribulationResistPct: 18,
    accentColor: '#818cf8',
    summary: 'Surges during Tempest Maelstrom storms and tempers incoming Tribulation lightning.',
  },
  void: {
    element: 'void',
    name: 'Spatial Void Root',
    chineseName: '虚空灵根',
    cleanEnglishName: 'Spatial Rift Root',
    favoredWeather: 'clear',
    favoredWeatherMult: 1.45,
    baseQiMult: 1.3,
    tribulationResistPct: 12,
    accentColor: '#c084fc',
    summary: 'Excels in Pocket Realms and Secret Realms while bending spatial pressure.',
  },
  fire: {
    element: 'fire',
    name: 'Vermilion Flame Root',
    chineseName: '离火灵根',
    cleanEnglishName: 'Solar Flame Root',
    favoredWeather: 'clear',
    favoredWeatherMult: 1.5,
    baseQiMult: 1.2,
    tribulationResistPct: 10,
    accentColor: '#f97316',
    summary: 'Boosts Alchemy Cauldron purity (+12%) and Weapon/Artifact forging heat stability.',
  },
  water: {
    element: 'water',
    name: 'Abyssal Tide Root',
    chineseName: '玄水灵根',
    cleanEnglishName: 'Tidal Essence Root',
    favoredWeather: 'rain',
    favoredWeatherMult: 1.6,
    baseQiMult: 1.18,
    tribulationResistPct: 14,
    accentColor: '#38bdf8',
    summary: 'Draws surging Spirit Qi during Abyssal Torrent rain and calms Heart-Demon agitation.',
  },
  earth: {
    element: 'earth',
    name: 'Sovereign Mountain Root',
    chineseName: '厚土灵根',
    cleanEnglishName: 'Bastion Stone Root',
    favoredWeather: 'clear',
    favoredWeatherMult: 1.4,
    baseQiMult: 1.16,
    tribulationResistPct: 20,
    accentColor: '#eab308',
    summary: 'Fortifies Body Path defense, Meridian stability, and Citadel siege resilience.',
  },
  ice: {
    element: 'ice',
    name: 'Glacial Frost Root',
    chineseName: '玄冰灵根',
    cleanEnglishName: 'Cryo-Crystal Root',
    favoredWeather: 'snow',
    favoredWeatherMult: 1.65,
    baseQiMult: 1.22,
    tribulationResistPct: 14,
    accentColor: '#67e8f9',
    summary: 'Crystallizes Mind Clarity during Frostfall Blizzards and sharpens Soul projection.',
  },
  wood: {
    element: 'wood',
    name: 'Evergreen Vitality Root',
    chineseName: '乙木灵根',
    cleanEnglishName: 'Verdant Life Root',
    favoredWeather: 'rain',
    favoredWeatherMult: 1.55,
    baseQiMult: 1.18,
    tribulationResistPct: 12,
    accentColor: '#34d399',
    summary: 'Extends Mortal Lifespan naturally and enriches Spirit Herb alchemy yields.',
  },
  chaos: {
    element: 'chaos',
    name: 'Primordial Chaos Root',
    chineseName: '混沌灵根',
    cleanEnglishName: 'Primordial Origin Root',
    favoredWeather: 'storm',
    favoredWeatherMult: 1.55,
    baseQiMult: 1.4,
    tribulationResistPct: 22,
    accentColor: '#e879f9',
    summary: 'Harmonizes all elements across Mortal, Immortal, and Dao planes without rejection.',
  },
};

export const SPIRIT_ROOT_GRADE_MULT: Record<
  SpiritRootGrade,
  { label: string; chineseLabel: string; mult: number; minPurity: number }
> = {
  mortal_mixed: { label: 'Mortal Mixed', chineseLabel: '杂灵根', mult: 1.0, minPurity: 0 },
  true_element: { label: 'True Element', chineseLabel: '真灵根', mult: 1.25, minPurity: 45 },
  heavenly_single: { label: 'Heavenly Single', chineseLabel: '天灵根', mult: 1.55, minPurity: 72 },
  mutant_sacred: { label: 'Mutant Sacred', chineseLabel: '变异圣灵根', mult: 1.9, minPurity: 88 },
  primordial_chaos: {
    label: 'Primordial Chaos',
    chineseLabel: '混沌道根',
    mult: 2.35,
    minPurity: 96,
  },
};

export const INNATE_PHYSIQUE_SPECS: Record<InnatePhysiqueId, InnatePhysiqueSpec> = {
  iron_meridian_body: {
    id: 'iron_meridian_body',
    name: 'Iron-Bone Meridian Physique',
    chineseName: '铁骨经脉体',
    cleanEnglishName: 'Tempered Meridian Frame',
    bodyDefenseBonusPct: 14,
    fortificationHpBonusPct: 12,
    qiFlowBonusPct: 8,
    maxTier: 9,
    summary:
      'Hardens skeletal marrow and stabilizes high-pressure Qi throughput across 12 Primary Meridians.',
  },
  vajra_titan_body: {
    id: 'vajra_titan_body',
    name: 'Vajra Titan Sacred Body',
    chineseName: '金刚圣体',
    cleanEnglishName: 'Vajra Bastion Physique',
    bodyDefenseBonusPct: 24,
    fortificationHpBonusPct: 22,
    qiFlowBonusPct: 5,
    maxTier: 9,
    summary:
      'Unbreakable golden body built for Body Path brawls, citadel defense, and lightning endurance.',
  },
  azure_lotus_dao_body: {
    id: 'azure_lotus_dao_body',
    name: 'Azure Lotus Dao Physique',
    chineseName: '青莲道体',
    cleanEnglishName: 'Azure Lotus Resonance Frame',
    bodyDefenseBonusPct: 12,
    fortificationHpBonusPct: 10,
    qiFlowBonusPct: 24,
    maxTier: 9,
    summary:
      'Harmonizes Heaven and Earth Qi continuously, accelerating Dual Cultivation and Alchemy.',
  },
  starlight_astral_body: {
    id: 'starlight_astral_body',
    name: 'Starlight Astral Physique',
    chineseName: '星辰灵体',
    cleanEnglishName: 'Astral Conduit Physique',
    bodyDefenseBonusPct: 16,
    fortificationHpBonusPct: 14,
    qiFlowBonusPct: 20,
    maxTier: 9,
    summary:
      'Draws celestial starlight into Soul and Mind sanctuaries, resisting Heart-Demon whispers.',
  },
};

export const BLOODLINE_LINEAGE_SPECS: Record<BloodlineLineageId, BloodlineLineageSpec> = {
  mortal_sovereign: {
    id: 'mortal_sovereign',
    name: 'Ancient Sovereign Bloodline',
    chineseName: '古皇血脉',
    cleanEnglishName: 'Sovereign Ancestral Bloodline',
    maxAwakeningTier: 9,
    combatPowerPerTierPct: 6,
    breakthroughPerTierPct: 1.5,
    auraColorHex: '#f59e0b',
    summary:
      'Imperial authority lineage strengthening Sect leadership, rally power, and Dao Foundation.',
  },
  azure_dragon: {
    id: 'azure_dragon',
    name: 'Primordial Azure Dragon Bloodline',
    chineseName: '太古青龙血脉',
    cleanEnglishName: 'Azure Dragon Lineage',
    maxAwakeningTier: 9,
    combatPowerPerTierPct: 8,
    breakthroughPerTierPct: 1.2,
    auraColorHex: '#10b981',
    summary:
      'Surging vitality and storm-commanding scales boosting Body, Lifespan, and Dragon roar strikes.',
  },
  vermilion_phoenix: {
    id: 'vermilion_phoenix',
    name: 'Nirvana Vermilion Phoenix Bloodline',
    chineseName: '涅槃朱雀血脉',
    cleanEnglishName: 'Vermilion Phoenix Lineage',
    maxAwakeningTier: 9,
    combatPowerPerTierPct: 7,
    breakthroughPerTierPct: 1.8,
    auraColorHex: '#f97316',
    summary:
      'Rebirth flame bloodline fueling Pill Cauldron purity and cleansing Five Decays corruption.',
  },
  void_qilin: {
    id: 'void_qilin',
    name: 'Celestial Void Qilin Bloodline',
    chineseName: '虚空麒麟血脉',
    cleanEnglishName: 'Void Qilin Lineage',
    maxAwakeningTier: 9,
    combatPowerPerTierPct: 7.5,
    breakthroughPerTierPct: 2.0,
    auraColorHex: '#a855f7',
    summary:
      'Auspicious spatial lineage granting fortune in Secret Realms, Talismans, and Law comprehension.',
  },
};

export function resolveSpiritRootGrade(purityPct: number): SpiritRootGrade {
  if (purityPct >= 96) return 'primordial_chaos';
  if (purityPct >= 88) return 'mutant_sacred';
  if (purityPct >= 72) return 'heavenly_single';
  if (purityPct >= 45) return 'true_element';
  return 'mortal_mixed';
}

export function createInitialHeritageState(
  rootElement: SpiritRootElement = 'lightning',
  purityPct = 78
): CultivatorHeritageState {
  const clampedPurity = Math.max(10, Math.min(100, Math.round(purityPct)));
  return {
    rootElement,
    rootPurityPct: clampedPurity,
    rootGrade: resolveSpiritRootGrade(clampedPurity),
    physiqueId: 'iron_meridian_body',
    physiqueTier: 1,
    bloodlineId: 'mortal_sovereign',
    bloodlineAwakeningTier: 1,
  };
}

export function calculateHeritageBonuses(
  heritage: CultivatorHeritageState,
  weather: WeatherType
): HeritageBonusSummary {
  const rootSpec = SPIRIT_ROOT_SPECS[heritage.rootElement] ?? SPIRIT_ROOT_SPECS.lightning;
  const gradeMeta =
    SPIRIT_ROOT_GRADE_MULT[resolveSpiritRootGrade(heritage.rootPurityPct)] ??
    SPIRIT_ROOT_GRADE_MULT.true_element;
  const physique =
    INNATE_PHYSIQUE_SPECS[heritage.physiqueId] ?? INNATE_PHYSIQUE_SPECS.iron_meridian_body;
  const bloodline =
    BLOODLINE_LINEAGE_SPECS[heritage.bloodlineId] ?? BLOODLINE_LINEAGE_SPECS.mortal_sovereign;

  const weatherMatched = rootSpec.favoredWeather === weather;
  const weatherSynergyMult = weatherMatched ? rootSpec.favoredWeatherMult : 1.0;
  const purityScale = 0.75 + (Math.max(0, Math.min(100, heritage.rootPurityPct)) / 100) * 0.5;
  const qiAbsorptionMult = Number(
    (
      rootSpec.baseQiMult *
      gradeMeta.mult *
      weatherSynergyMult *
      purityScale *
      (1 + (physique.qiFlowBonusPct * heritage.physiqueTier) / 200)
    ).toFixed(2)
  );

  const bodyDefenseBonusPct = Math.round(
    physique.bodyDefenseBonusPct * (0.6 + heritage.physiqueTier * 0.25)
  );
  const fortificationHpBonusPct = Math.round(
    physique.fortificationHpBonusPct * (0.6 + heritage.physiqueTier * 0.25)
  );
  const combatPowerBonusPct = Math.round(
    bloodline.combatPowerPerTierPct * heritage.bloodlineAwakeningTier
  );
  const breakthroughBonusPct = Number(
    (bloodline.breakthroughPerTierPct * heritage.bloodlineAwakeningTier).toFixed(1)
  );
  const alchemyPurityBonusPct =
    (heritage.rootElement === 'fire' ? 12 : heritage.rootElement === 'wood' ? 8 : 0) +
    (heritage.bloodlineId === 'vermilion_phoenix' ? heritage.bloodlineAwakeningTier * 2 : 0);

  return {
    qiAbsorptionMult,
    weatherMatched,
    weatherSynergyLabel: weatherMatched
      ? `${rootSpec.name} resonates with ${weather.toUpperCase()} (${weatherSynergyMult.toFixed(2)}x)`
      : `Favors ${rootSpec.favoredWeather.toUpperCase()} weather for ${rootSpec.favoredWeatherMult.toFixed(2)}x resonance`,
    bodyDefenseBonusPct,
    fortificationHpBonusPct,
    combatPowerBonusPct,
    breakthroughBonusPct,
    tribulationResistPct: rootSpec.tribulationResistPct + heritage.physiqueTier * 2,
    alchemyPurityBonusPct,
  };
}

export function temperInnatePhysique(
  state: PlayerCultivationState,
  targetPhysiqueId?: InnatePhysiqueId
): {
  success: boolean;
  spiritStoneCost: bigint;
  updatedState: PlayerCultivationState;
  message: string;
} {
  const current =
    state.heritage ?? createInitialHeritageState(state.selectedRoot, state.rootPurityPct);
  const physiqueId = targetPhysiqueId ?? current.physiqueId;
  const spec = INNATE_PHYSIQUE_SPECS[physiqueId];
  const isSwitch = physiqueId !== current.physiqueId;
  const nextTier = isSwitch ? current.physiqueTier : current.physiqueTier + 1;

  if (!isSwitch && current.physiqueTier >= spec.maxTier) {
    return {
      success: false,
      spiritStoneCost: 0n,
      updatedState: state,
      message: `${spec.name} is already tempered to peak Tier ${spec.maxTier}.`,
    };
  }

  const cost = isSwitch ? 400n : BigInt(300 * nextTier * nextTier);
  const stones = state.spiritStones ?? 0n;
  if (stones < cost) {
    return {
      success: false,
      spiritStoneCost: cost,
      updatedState: state,
      message: `Need ${cost.toLocaleString()} Spirit Stones to ${isSwitch ? 'attune' : 'temper'} ${spec.name}.`,
    };
  }

  return {
    success: true,
    spiritStoneCost: cost,
    updatedState: {
      ...state,
      spiritStones: stones - cost,
      heritage: {
        ...current,
        physiqueId,
        physiqueTier: nextTier,
      },
    },
    message: isSwitch
      ? `Attuned Innate Physique to ${spec.name} (Tier ${nextTier}/${spec.maxTier}).`
      : `Tempered ${spec.name} to Tier ${nextTier}/${spec.maxTier}! Body defense and Qi circulation surged.`,
  };
}

export function awakenBloodlineTier(
  state: PlayerCultivationState,
  targetBloodlineId?: BloodlineLineageId
): {
  success: boolean;
  spiritStoneCost: bigint;
  updatedState: PlayerCultivationState;
  message: string;
} {
  const current =
    state.heritage ?? createInitialHeritageState(state.selectedRoot, state.rootPurityPct);
  const bloodlineId = targetBloodlineId ?? current.bloodlineId;
  const spec = BLOODLINE_LINEAGE_SPECS[bloodlineId];
  const isSwitch = bloodlineId !== current.bloodlineId;
  const nextTier = isSwitch ? current.bloodlineAwakeningTier : current.bloodlineAwakeningTier + 1;

  if (!isSwitch && current.bloodlineAwakeningTier >= spec.maxAwakeningTier) {
    return {
      success: false,
      spiritStoneCost: 0n,
      updatedState: state,
      message: `${spec.name} has already reached full Awakening Tier ${spec.maxAwakeningTier}.`,
    };
  }

  const cost = isSwitch ? 500n : BigInt(450 * nextTier * nextTier);
  const stones = state.spiritStones ?? 0n;
  if (stones < cost) {
    return {
      success: false,
      spiritStoneCost: cost,
      updatedState: state,
      message: `Need ${cost.toLocaleString()} Spirit Stones to awaken ${spec.name}.`,
    };
  }

  return {
    success: true,
    spiritStoneCost: cost,
    updatedState: {
      ...state,
      spiritStones: stones - cost,
      heritage: {
        ...current,
        bloodlineId,
        bloodlineAwakeningTier: nextTier,
      },
    },
    message: isSwitch
      ? `Awakened ${spec.name} resonance (Tier ${nextTier}/${spec.maxAwakeningTier}).`
      : `Bloodline Awakened! ${spec.name} reached Tier ${nextTier}/${spec.maxAwakeningTier}.`,
  };
}

export function purifySpiritRoot(
  state: PlayerCultivationState,
  nextElement?: SpiritRootElement
): {
  success: boolean;
  spiritStoneCost: bigint;
  updatedState: PlayerCultivationState;
  message: string;
} {
  const current =
    state.heritage ?? createInitialHeritageState(state.selectedRoot, state.rootPurityPct);
  const element = nextElement ?? current.rootElement;
  const isElementChange = element !== current.rootElement;
  const nextPurity = isElementChange
    ? current.rootPurityPct
    : Math.min(100, current.rootPurityPct + 4);

  if (!isElementChange && current.rootPurityPct >= 100) {
    return {
      success: false,
      spiritStoneCost: 0n,
      updatedState: state,
      message: 'Spirit Root purity is already perfected at 100%.',
    };
  }

  const cost = isElementChange ? 350n : BigInt(250 + current.rootPurityPct * 12);
  const stones = state.spiritStones ?? 0n;
  if (stones < cost) {
    return {
      success: false,
      spiritStoneCost: cost,
      updatedState: state,
      message: `Need ${cost.toLocaleString()} Spirit Stones to refine your Spirit Root.`,
    };
  }

  const nextGrade = resolveSpiritRootGrade(nextPurity);
  const legacySelectedRoot = element === 'ice' ? 'water' : element === 'wood' ? 'earth' : element;

  return {
    success: true,
    spiritStoneCost: cost,
    updatedState: {
      ...state,
      spiritStones: stones - cost,
      selectedRoot: legacySelectedRoot,
      rootPurityPct: nextPurity,
      heritage: {
        ...current,
        rootElement: element,
        rootPurityPct: nextPurity,
        rootGrade: nextGrade,
      },
    },
    message: isElementChange
      ? `Re-attuned Spirit Root to ${SPIRIT_ROOT_SPECS[element].name} (${nextPurity}% purity).`
      : `Purified ${SPIRIT_ROOT_SPECS[element].name} to ${nextPurity}% (${SPIRIT_ROOT_GRADE_MULT[nextGrade].label}).`,
  };
}

// ============================================================================
// 2. MERIDIAN VEINS (12 PRIMARY + 8 EXTRAORDINARY) & MIND DEMON ENCOUNTERS
// ============================================================================

export const MERIDIAN_NODES: readonly MeridianNodeSpec[] = [
  // 12 Primary Meridians (正经十二脉)
  {
    id: 'm_hand_taiyin',
    group: 'primary_12',
    index: 0,
    name: 'Lung Taiyin Channel',
    chineseName: '手太阴肺经',
    cleanEnglishName: 'Breath Intake Vein',
    x: 38,
    y: 24,
    pathAffinity: 'qi',
    qiRateBonusPct: 4,
    breakthroughStabilityPct: 1.5,
    spiritStoneCost: 120n,
  },
  {
    id: 'm_hand_yangming',
    group: 'primary_12',
    index: 1,
    name: 'Large Yangming Channel',
    chineseName: '手阳明大肠经',
    cleanEnglishName: 'Solar Conduit Vein',
    x: 62,
    y: 24,
    pathAffinity: 'body',
    qiRateBonusPct: 4,
    breakthroughStabilityPct: 1.5,
    spiritStoneCost: 150n,
  },
  {
    id: 'm_foot_yangming',
    group: 'primary_12',
    index: 2,
    name: 'Stomach Yangming Channel',
    chineseName: '足阳明胃经',
    cleanEnglishName: 'Vital Furnace Vein',
    x: 42,
    y: 42,
    pathAffinity: 'body',
    qiRateBonusPct: 5,
    breakthroughStabilityPct: 1.5,
    spiritStoneCost: 190n,
  },
  {
    id: 'm_foot_taiyin',
    group: 'primary_12',
    index: 3,
    name: 'Spleen Taiyin Channel',
    chineseName: '足太阴脾经',
    cleanEnglishName: 'Earth Marrow Vein',
    x: 58,
    y: 42,
    pathAffinity: 'qi',
    qiRateBonusPct: 5,
    breakthroughStabilityPct: 1.5,
    spiritStoneCost: 230n,
  },
  {
    id: 'm_hand_shaoyin',
    group: 'primary_12',
    index: 4,
    name: 'Heart Shaoyin Channel',
    chineseName: '手少阴心经',
    cleanEnglishName: 'Heart Clarity Vein',
    x: 50,
    y: 31,
    pathAffinity: 'mind',
    qiRateBonusPct: 5,
    breakthroughStabilityPct: 2.5,
    spiritStoneCost: 280n,
  },
  {
    id: 'm_hand_taiyang',
    group: 'primary_12',
    index: 5,
    name: 'Small Taiyang Channel',
    chineseName: '手太阳小肠经',
    cleanEnglishName: 'Edge Guard Vein',
    x: 26,
    y: 34,
    pathAffinity: 'weapon',
    qiRateBonusPct: 5,
    breakthroughStabilityPct: 1.5,
    spiritStoneCost: 340n,
  },
  {
    id: 'm_foot_taiyang',
    group: 'primary_12',
    index: 6,
    name: 'Bladder Taiyang Channel',
    chineseName: '足太阳膀胱经',
    cleanEnglishName: 'Spine Pillar Vein',
    x: 74,
    y: 34,
    pathAffinity: 'body',
    qiRateBonusPct: 6,
    breakthroughStabilityPct: 2.0,
    spiritStoneCost: 420n,
  },
  {
    id: 'm_foot_shaoyin',
    group: 'primary_12',
    index: 7,
    name: 'Kidney Shaoyin Channel',
    chineseName: '足少阴肾经',
    cleanEnglishName: 'Origin Essence Vein',
    x: 44,
    y: 58,
    pathAffinity: 'soul',
    qiRateBonusPct: 6,
    breakthroughStabilityPct: 2.0,
    spiritStoneCost: 520n,
  },
  {
    id: 'm_hand_jueyin',
    group: 'primary_12',
    index: 8,
    name: 'Pericardium Jueyin Channel',
    chineseName: '手厥阴心包经',
    cleanEnglishName: 'Inner Bastion Vein',
    x: 56,
    y: 58,
    pathAffinity: 'mind',
    qiRateBonusPct: 6,
    breakthroughStabilityPct: 2.5,
    spiritStoneCost: 640n,
  },
  {
    id: 'm_hand_shaoyang',
    group: 'primary_12',
    index: 9,
    name: 'Triple Burner Channel',
    chineseName: '手少阳三焦经',
    cleanEnglishName: 'Tri-Dantian Vein',
    x: 34,
    y: 68,
    pathAffinity: 'qi',
    qiRateBonusPct: 7,
    breakthroughStabilityPct: 2.0,
    spiritStoneCost: 780n,
  },
  {
    id: 'm_foot_shaoyang',
    group: 'primary_12',
    index: 10,
    name: 'Gallbladder Shaoyang Channel',
    chineseName: '足少阳胆经',
    cleanEnglishName: 'Resolve Blade Vein',
    x: 66,
    y: 68,
    pathAffinity: 'weapon',
    qiRateBonusPct: 7,
    breakthroughStabilityPct: 2.0,
    spiritStoneCost: 920n,
  },
  {
    id: 'm_foot_jueyin',
    group: 'primary_12',
    index: 11,
    name: 'Liver Jueyin Channel',
    chineseName: '足厥阴肝经',
    cleanEnglishName: 'Spirit Tide Vein',
    x: 50,
    y: 74,
    pathAffinity: 'soul',
    qiRateBonusPct: 8,
    breakthroughStabilityPct: 2.5,
    spiritStoneCost: 1_100n,
  },
  // 8 Extraordinary Meridians (奇经八脉)
  {
    id: 'e_ren_mai',
    group: 'extraordinary_8',
    index: 12,
    name: 'Conception Vessel (Ren Mai)',
    chineseName: '任脉',
    cleanEnglishName: 'Front Sea Vessel',
    x: 50,
    y: 48,
    pathAffinity: 'qi',
    qiRateBonusPct: 12,
    breakthroughStabilityPct: 3.5,
    spiritStoneCost: 1_800n,
  },
  {
    id: 'e_du_mai',
    group: 'extraordinary_8',
    index: 13,
    name: 'Governing Vessel (Du Mai)',
    chineseName: '督脉',
    cleanEnglishName: 'Crown Spine Vessel',
    x: 50,
    y: 14,
    pathAffinity: 'soul',
    qiRateBonusPct: 12,
    breakthroughStabilityPct: 3.5,
    spiritStoneCost: 2_400n,
  },
  {
    id: 'e_chong_mai',
    group: 'extraordinary_8',
    index: 14,
    name: 'Penetrating Vessel (Chong Mai)',
    chineseName: '冲脉',
    cleanEnglishName: 'Core Surge Vessel',
    x: 50,
    y: 62,
    pathAffinity: 'body',
    qiRateBonusPct: 14,
    breakthroughStabilityPct: 3.5,
    spiritStoneCost: 3_200n,
  },
  {
    id: 'e_dai_mai',
    group: 'extraordinary_8',
    index: 15,
    name: 'Belt Vessel (Dai Mai)',
    chineseName: '带脉',
    cleanEnglishName: 'Equilibrium Belt Vessel',
    x: 24,
    y: 52,
    pathAffinity: 'qi',
    qiRateBonusPct: 14,
    breakthroughStabilityPct: 4.0,
    spiritStoneCost: 4_200n,
  },
  {
    id: 'e_yin_qiao',
    group: 'extraordinary_8',
    index: 16,
    name: 'Yin Heel Vessel',
    chineseName: '阴跷脉',
    cleanEnglishName: 'Shadow Step Vessel',
    x: 38,
    y: 84,
    pathAffinity: 'mind',
    qiRateBonusPct: 15,
    breakthroughStabilityPct: 4.0,
    spiritStoneCost: 5_500n,
  },
  {
    id: 'e_yang_qiao',
    group: 'extraordinary_8',
    index: 17,
    name: 'Yang Heel Vessel',
    chineseName: '阳跷脉',
    cleanEnglishName: 'Sun Stride Vessel',
    x: 62,
    y: 84,
    pathAffinity: 'weapon',
    qiRateBonusPct: 15,
    breakthroughStabilityPct: 4.0,
    spiritStoneCost: 7_200n,
  },
  {
    id: 'e_yin_wei',
    group: 'extraordinary_8',
    index: 18,
    name: 'Yin Linking Vessel',
    chineseName: '阴维脉',
    cleanEnglishName: 'Astral Link Vessel',
    x: 76,
    y: 52,
    pathAffinity: 'soul',
    qiRateBonusPct: 18,
    breakthroughStabilityPct: 4.5,
    spiritStoneCost: 9_500n,
  },
  {
    id: 'e_yang_wei',
    group: 'extraordinary_8',
    index: 19,
    name: 'Yang Linking Vessel',
    chineseName: '阳维脉',
    cleanEnglishName: 'Heavenly Link Vessel',
    x: 50,
    y: 92,
    pathAffinity: 'mind',
    qiRateBonusPct: 20,
    breakthroughStabilityPct: 5.0,
    spiritStoneCost: 12_500n,
  },
];

export function createInitialMeridianState(): MeridianSystemState {
  const nodes: MeridianSystemState['nodes'] = {};
  for (const node of MERIDIAN_NODES) {
    nodes[node.id] = node.index === 0 ? 'unblocked' : 'locked';
  }
  return {
    nodes,
    mindDemonRiskPct: 0,
    mindDemonsBanished: 0,
    daoHeartClarityBuffPct: 0,
  };
}

export function calculateMeridianBonuses(meridians?: MeridianSystemState): MeridianBonusSummary {
  const state = meridians ?? createInitialMeridianState();
  let unblockedCount = 0;
  let perfectedCount = 0;
  let totalQiRateBonusPct = 0;
  let totalBreakthroughStabilityPct = 0;

  for (const spec of MERIDIAN_NODES) {
    const status = state.nodes[spec.id] ?? 'locked';
    if (status === 'unblocked') {
      unblockedCount += 1;
      totalQiRateBonusPct += spec.qiRateBonusPct;
      totalBreakthroughStabilityPct += spec.breakthroughStabilityPct;
    } else if (status === 'perfected') {
      unblockedCount += 1;
      perfectedCount += 1;
      totalQiRateBonusPct += Math.round(spec.qiRateBonusPct * 1.5);
      totalBreakthroughStabilityPct += Number((spec.breakthroughStabilityPct * 1.5).toFixed(1));
    }
  }

  const grandCycleCompleted = unblockedCount >= MERIDIAN_NODES.length;
  if (grandCycleCompleted) {
    totalQiRateBonusPct += 40;
    totalBreakthroughStabilityPct += 12;
  }

  return {
    unblockedCount,
    perfectedCount,
    totalNodes: MERIDIAN_NODES.length,
    totalQiRateBonusPct,
    totalBreakthroughStabilityPct: Number(totalBreakthroughStabilityPct.toFixed(1)),
    grandCycleCompleted,
  };
}

export function unblockMeridianNode(
  state: PlayerCultivationState,
  nodeId: string
): {
  success: boolean;
  spiritStoneCost: bigint;
  updatedState: PlayerCultivationState;
  message: string;
} {
  const spec = MERIDIAN_NODES.find((n) => n.id === nodeId);
  if (!spec) {
    return {
      success: false,
      spiritStoneCost: 0n,
      updatedState: state,
      message: 'Unknown meridian acupoint.',
    };
  }

  const meridians = state.meridians ?? createInitialMeridianState();
  const currentStatus = meridians.nodes[nodeId] ?? 'locked';
  if (currentStatus === 'perfected') {
    return {
      success: false,
      spiritStoneCost: 0n,
      updatedState: state,
      message: `${spec.name} is already Perfected.`,
    };
  }

  // Enforce sequential opening within group (must unlock prior index first unless it's index 0)
  if (currentStatus === 'locked' && spec.index > 0) {
    const prevNode = MERIDIAN_NODES[spec.index - 1];
    const prevStatus = meridians.nodes[prevNode.id] ?? 'locked';
    if (prevStatus === 'locked') {
      return {
        success: false,
        spiritStoneCost: spec.spiritStoneCost,
        updatedState: state,
        message: `Unblock ${prevNode.name} first before circulating Qi into ${spec.name}.`,
      };
    }
  }

  const cost = currentStatus === 'locked' ? spec.spiritStoneCost : spec.spiritStoneCost * 2n;
  const stones = state.spiritStones ?? 0n;
  if (stones < cost) {
    return {
      success: false,
      spiritStoneCost: cost,
      updatedState: state,
      message: `Need ${cost.toLocaleString()} Spirit Stones to ${currentStatus === 'locked' ? 'unblock' : 'perfect'} ${spec.name}.`,
    };
  }

  const nextStatus = currentStatus === 'locked' ? 'unblocked' : 'perfected';
  return {
    success: true,
    spiritStoneCost: cost,
    updatedState: {
      ...state,
      spiritStones: stones - cost,
      meridians: {
        ...meridians,
        nodes: {
          ...meridians.nodes,
          [nodeId]: nextStatus,
        },
      },
    },
    message:
      nextStatus === 'unblocked'
        ? `Meridian Unblocked! ${spec.name} (${spec.chineseName}) now flows freely (+${spec.qiRateBonusPct}% Qi rate, +${spec.breakthroughStabilityPct}% stability).`
        : `Meridian Perfected! ${spec.name} radiates pure Dao resonance (+50% channel bonus).`,
  };
}

export function evaluateMindDemonStatus(state: PlayerCultivationState): MindDemonStatus {
  const qiRealm = state.paths.qi.realmIndex;
  const bodyRealm = state.paths.body.realmIndex;
  const soulRealm = state.paths.soul.realmIndex;
  const mindRealm = state.paths.mind.realmIndex;
  const highestPhysical = Math.max(qiRealm, bodyRealm);
  const realmLag = Math.max(0, highestPhysical - mindRealm);
  const soulLag = Math.max(0, highestPhysical - soulRealm);
  const karmaPenalty = (state.karma?.karmaValue ?? 0) < 0 ? 18 : 0;
  const clarityMitigation = state.meridians?.daoHeartClarityBuffPct ?? 0;

  const rawRisk = realmLag * 14 + soulLag * 6 + karmaPenalty - clarityMitigation;
  const riskPct = Math.max(0, Math.min(100, Math.round(rawRisk)));
  const activeEncounterRequired = realmLag >= 3 || riskPct >= 45;
  const shadowPowerRatioPct = Math.min(130, 85 + realmLag * 8);

  return {
    riskPct,
    mindRealmLag: realmLag,
    activeEncounterRequired,
    severity: riskPct >= 65 ? 'critical' : riskPct >= 30 ? 'elevated' : 'calm',
    shadowPowerRatioPct,
    headline: activeEncounterRequired
      ? `Heart-Demon Shadow Doppelgänger Manifesting (${shadowPowerRatioPct}% mimicry)`
      : riskPct >= 20
        ? 'Restless Dao Heart · Meditate on Mind Path'
        : 'Serene Dao Heart · Zero Inner Demon Interference',
    advice: activeEncounterRequired
      ? 'Your Qi/Body realm outpaces Mind Cultivation. Confront and banish your Shadow Doppelgänger to purge breakthrough penalties.'
      : 'Keep Mind and Soul aligned with Qi and Body to maintain high Tribulation stability.',
  };
}

export function resolveMindDemonEncounter(
  state: PlayerCultivationState,
  tactic: 'stillness' | 'soul_blade' | 'dao_mantra'
): {
  result: MindDemonEncounterResult;
  updatedState: PlayerCultivationState;
} {
  const status = evaluateMindDemonStatus(state);
  const meridians = state.meridians ?? createInitialMeridianState();
  const meridianBonus = calculateMeridianBonuses(meridians);

  // Tactic synergy vs player stats
  const tacticScore =
    tactic === 'stillness'
      ? (state.paths.mind.realmIndex + 1) * 18 + meridianBonus.totalBreakthroughStabilityPct * 1.4
      : tactic === 'soul_blade'
        ? (state.paths.soul.realmIndex + 1) * 16 + (state.paths.weapon.realmIndex + 1) * 6
        : (state.paths.mind.realmIndex + state.paths.soul.realmIndex + 2) * 10 + 18;

  const demonResistance = Math.max(25, status.riskPct * 0.78 + status.mindRealmLag * 4);
  const victory = tacticScore >= demonResistance;
  const clarityGain = victory ? 18 : 6;
  const stonesReward = victory ? BigInt(350 + (state.paths.qi.realmIndex + 1) * 120) : 0n;

  const updatedMeridians: MeridianSystemState = {
    ...meridians,
    mindDemonRiskPct: victory ? Math.max(0, status.riskPct - 45) : Math.max(0, status.riskPct - 10),
    mindDemonsBanished: meridians.mindDemonsBanished + (victory ? 1 : 0),
    daoHeartClarityBuffPct: Math.min(35, meridians.daoHeartClarityBuffPct + clarityGain),
  };

  return {
    result: {
      victory,
      tactic,
      playerWillpowerScore: Math.round(tacticScore),
      demonMimicryScore: Math.round(demonResistance),
      clarityBonusGainedPct: clarityGain,
      rewardSpiritStones: stonesReward,
      summary: victory
        ? `Shadow Doppelgänger banished via ${tactic.replace('_', ' ')}! Gained +${clarityGain}% Dao Heart Clarity and +${stonesReward.toLocaleString()} Spirit Stones.`
        : `Shadow Doppelgänger resisted (${Math.round(tacticScore)} vs ${Math.round(demonResistance)}). Temper Mind/Soul or unblock more Meridians; gained +${clarityGain}% tempering clarity.`,
    },
    updatedState: {
      ...state,
      spiritStones: (state.spiritStones ?? 0n) + stonesReward,
      meridians: updatedMeridians,
    },
  };
}

// ============================================================================
// 3. ALCHEMY, TALISMAN & ARTIFACT CRAFTING LOOPS
// ============================================================================

export const CRAFTING_RECIPES: readonly CraftingRecipeSpec[] = [
  // Alchemy Cauldron Recipes
  {
    id: 'craft_pill_qi_condensation',
    discipline: 'alchemy',
    name: 'Nine-Fold Qi Condensation Pill',
    chineseName: '九转聚气丹',
    cleanEnglishName: 'Refined Qi Elixir',
    requiredRealmIndex: 0,
    spiritStoneCost: 180n,
    materialCosts: { spiritHerbs: 3, beastCores: 1, astralOres: 0 },
    basePurityPct: 78,
    outputType: 'pill',
    outputPillId: 'pill_qi_condensation',
    outputLabel: '+1 Qi Condensation Pill (+18% breakthrough rate)',
    description:
      'Simmered in a bronze Spirit Cauldron to condense ambient Qi into crystal elixir beads.',
  },
  {
    id: 'craft_pill_foundation',
    discipline: 'alchemy',
    name: 'Jade Marrow Foundation Pill',
    chineseName: '玉髓筑基丹',
    cleanEnglishName: 'Foundation Stabilizer Pill',
    requiredRealmIndex: 4,
    spiritStoneCost: 480n,
    materialCosts: { spiritHerbs: 6, beastCores: 2, astralOres: 1 },
    basePurityPct: 74,
    outputType: 'pill',
    outputPillId: 'pill_foundation',
    outputLabel: '+1 Foundation Pill (+25% breakthrough rate)',
    description:
      'Essential cauldron elixir forged from hundred-year Spirit Herbs for Major Realm leaps.',
  },
  {
    id: 'craft_pill_golden_core',
    discipline: 'alchemy',
    name: 'Dragon-Tiger Golden Core Pill',
    chineseName: '龙虎金丹',
    cleanEnglishName: 'Apex Core Elixir',
    requiredRealmIndex: 9,
    spiritStoneCost: 1_400n,
    materialCosts: { spiritHerbs: 10, beastCores: 5, astralOres: 2 },
    basePurityPct: 70,
    outputType: 'pill',
    outputPillId: 'pill_core_condense',
    outputLabel: '+1 Golden Core Pill (+32% breakthrough rate)',
    description:
      'Triple-flame refined cauldron pill that harmonizes Yin-Yang Qi during Golden Core condensation.',
  },

  // Talisman Inscription Recipes
  {
    id: 'craft_talisman_thunder_ward',
    discipline: 'talisman',
    name: 'Nine-Heavens Thunder Ward Talisman',
    chineseName: '九霄避雷符',
    cleanEnglishName: 'Tribulation Shield Seal',
    requiredRealmIndex: 0,
    spiritStoneCost: 220n,
    materialCosts: { spiritHerbs: 2, beastCores: 2, astralOres: 1 },
    basePurityPct: 82,
    outputType: 'talisman',
    talismanBuff: {
      id: 'talisman_thunder_ward',
      name: 'Thunder Ward Talisman',
      chineseName: '避雷符',
      chargesRemaining: 3,
      qiRateBonusPct: 12,
      breakthroughBonusPct: 10,
      combatAttackBonusPct: 8,
    },
    outputLabel: '3 Charges · +10% Breakthrough & +12% Qi Rate',
    description: 'Inscribed with cinnabar beast-blood ink to deflect Heavenly Tribulation arcs.',
  },
  {
    id: 'craft_talisman_sword_array',
    discipline: 'talisman',
    name: 'Myriad Sword Seal Talisman',
    chineseName: '万剑归宗符',
    cleanEnglishName: 'Blade Resonance Seal',
    requiredRealmIndex: 3,
    spiritStoneCost: 520n,
    materialCosts: { spiritHerbs: 1, beastCores: 4, astralOres: 3 },
    basePurityPct: 78,
    outputType: 'talisman',
    talismanBuff: {
      id: 'talisman_sword_array',
      name: 'Myriad Sword Talisman',
      chineseName: '万剑符',
      chargesRemaining: 4,
      qiRateBonusPct: 8,
      breakthroughBonusPct: 6,
      combatAttackBonusPct: 24,
    },
    outputLabel: '4 Charges · +24% Combat ATK & +6% Breakthrough',
    description:
      'Releases an instant formation of phantom Spirit Swords during field battles and Secret Realms.',
  },
  {
    id: 'craft_talisman_spirit_gathering',
    discipline: 'talisman',
    name: 'Grotto Spirit-Gathering Talisman',
    chineseName: '洞天聚灵符',
    cleanEnglishName: 'Vein Convergence Seal',
    requiredRealmIndex: 6,
    spiritStoneCost: 900n,
    materialCosts: { spiritHerbs: 5, beastCores: 3, astralOres: 4 },
    basePurityPct: 76,
    outputType: 'talisman',
    talismanBuff: {
      id: 'talisman_spirit_gathering',
      name: 'Spirit-Gathering Talisman',
      chineseName: '聚灵符',
      chargesRemaining: 5,
      qiRateBonusPct: 35,
      breakthroughBonusPct: 8,
      combatAttackBonusPct: 10,
    },
    outputLabel: '5 Charges · +35% Passive Qi Density',
    description: 'Draws ambient veins from surrounding Realm Zones directly into your Dantian Sea.',
  },

  // Artifact Forging Recipes
  {
    id: 'craft_artifact_jade_blade',
    discipline: 'artifact',
    name: 'Celadon Spirit-Forged Saber',
    chineseName: '青玉灵刀',
    cleanEnglishName: 'Spirit-Forged Jade Blade',
    requiredRealmIndex: 0,
    spiritStoneCost: 360n,
    materialCosts: { spiritHerbs: 0, beastCores: 2, astralOres: 4 },
    basePurityPct: 80,
    outputType: 'artifact',
    artifactTemplate: {
      name: 'Celadon Spirit-Forged Saber',
      chineseName: '青玉灵刀',
      slot: 'weapon',
      rarity: 'rare',
      attackBonusPct: 18,
      defenseBonusPct: 6,
      qiRateBonusPct: 8,
      maxSockets: 2,
    },
    outputLabel: 'Weapon Artifact · +18% ATK, 2 Spirit Stone Sockets',
    description: 'Quenched in mountain spring essence and etched with dual Qi-conduction channels.',
  },
  {
    id: 'craft_artifact_lotus_cauldron',
    discipline: 'artifact',
    name: 'Nine-Dragon Jade Mirror',
    chineseName: '九龙玄镜',
    cleanEnglishName: 'Dragon-Warded Aegis Mirror',
    requiredRealmIndex: 4,
    spiritStoneCost: 850n,
    materialCosts: { spiritHerbs: 2, beastCores: 4, astralOres: 7 },
    basePurityPct: 75,
    outputType: 'artifact',
    artifactTemplate: {
      name: 'Nine-Dragon Jade Mirror',
      chineseName: '九龙玄镜',
      slot: 'relic',
      rarity: 'epic',
      attackBonusPct: 14,
      defenseBonusPct: 24,
      qiRateBonusPct: 16,
      maxSockets: 3,
    },
    outputLabel: 'Relic Artifact · +24% DEF, +16% Qi, 3 Sockets',
    description:
      'Hovers behind the cultivator to reflect Tribulation bolts and stabilize Pocket Realm entry.',
  },
  {
    id: 'craft_artifact_chaos_bell',
    discipline: 'artifact',
    name: 'Primordial Chaos Dao Bell',
    chineseName: '混沌东皇钟',
    cleanEnglishName: 'Primordial Resonance Bell',
    requiredRealmIndex: 10,
    spiritStoneCost: 2_400n,
    materialCosts: { spiritHerbs: 4, beastCores: 8, astralOres: 12 },
    basePurityPct: 72,
    outputType: 'artifact',
    artifactTemplate: {
      name: 'Primordial Chaos Dao Bell',
      chineseName: '混沌东皇钟',
      slot: 'armor',
      rarity: 'legendary',
      attackBonusPct: 28,
      defenseBonusPct: 36,
      qiRateBonusPct: 26,
      maxSockets: 4,
    },
    outputLabel: 'Armor Relic · +36% DEF, +28% ATK, 4 Sockets',
    description:
      'Forged from Astral Meteorite ore; its chime calms Heart-Demons and shatters enemy shields.',
  },
];

export function createInitialCraftingState(): CultivationCraftingState {
  return {
    materials: {
      spiritHerbs: 12,
      beastCores: 8,
      astralOres: 10,
    },
    activeTalismans: [],
    artifacts: [],
    equippedArtifactIds: [],
    totalCraftsCompleted: 0,
  };
}

export function evaluateCraftPreview(
  state: PlayerCultivationState,
  recipeId: string,
  focusDialPct = 50
): {
  recipe: CraftingRecipeSpec;
  expectedPurityPct: number;
  gradeLabel: 'Standard' | 'High-Grade' | 'Supreme-Purity';
  canAfford: boolean;
  missingReason: string | null;
} {
  const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId) ?? CRAFTING_RECIPES[0];
  const crafting = state.crafting ?? createInitialCraftingState();
  const stones = state.spiritStones ?? 0n;

  const disciplineRealm =
    recipe.discipline === 'alchemy'
      ? (state.specialtyPaths?.alchemy?.realmIndex ?? 0)
      : recipe.discipline === 'talisman'
        ? (state.specialtyPaths?.talisman?.realmIndex ?? 0)
        : (state.specialtyPaths?.puppet?.realmIndex ?? 0);

  const heritage =
    state.heritage ?? createInitialHeritageState(state.selectedRoot, state.rootPurityPct);
  const fireBonus = recipe.discipline === 'alchemy' && heritage.rootElement === 'fire' ? 12 : 0;
  const dialPrecision = Math.max(0, 12 - Math.abs(Math.round(focusDialPct) - 65) * 0.4);
  const expectedPurityPct = Math.min(
    100,
    Math.round(recipe.basePurityPct + disciplineRealm * 2.5 + fireBonus + dialPrecision)
  );
  const gradeLabel =
    expectedPurityPct >= 92
      ? 'Supreme-Purity'
      : expectedPurityPct >= 82
        ? 'High-Grade'
        : 'Standard';

  let missingReason: string | null = null;
  if (stones < recipe.spiritStoneCost) {
    missingReason = `Need ${recipe.spiritStoneCost.toLocaleString()} Spirit Stones`;
  } else if (crafting.materials.spiritHerbs < recipe.materialCosts.spiritHerbs) {
    missingReason = `Need ${recipe.materialCosts.spiritHerbs} Spirit Herbs`;
  } else if (crafting.materials.beastCores < recipe.materialCosts.beastCores) {
    missingReason = `Need ${recipe.materialCosts.beastCores} Beast Cores`;
  } else if (crafting.materials.astralOres < recipe.materialCosts.astralOres) {
    missingReason = `Need ${recipe.materialCosts.astralOres} Astral Ores`;
  }

  return {
    recipe,
    expectedPurityPct,
    gradeLabel,
    canAfford: missingReason === null,
    missingReason,
  };
}

export function executeCraftRecipe(
  state: PlayerCultivationState,
  recipeId: string,
  focusDialPct = 65
): {
  success: boolean;
  purityPct: number;
  gradeLabel: 'Standard' | 'High-Grade' | 'Supreme-Purity';
  updatedState: PlayerCultivationState;
  message: string;
} {
  const preview = evaluateCraftPreview(state, recipeId, focusDialPct);
  if (!preview.canAfford) {
    return {
      success: false,
      purityPct: preview.expectedPurityPct,
      gradeLabel: preview.gradeLabel,
      updatedState: state,
      message: preview.missingReason ?? 'Insufficient materials.',
    };
  }

  const crafting = state.crafting ?? createInitialCraftingState();
  const recipe = preview.recipe;
  const nextMaterials = {
    spiritHerbs: crafting.materials.spiritHerbs - recipe.materialCosts.spiritHerbs,
    beastCores: crafting.materials.beastCores - recipe.materialCosts.beastCores,
    astralOres: crafting.materials.astralOres - recipe.materialCosts.astralOres,
  };

  const nextPills = { ...state.inventoryPills };
  const nextTalismans = [...crafting.activeTalismans];
  const nextArtifacts = [...crafting.artifacts];
  const nextEquipped = [...crafting.equippedArtifactIds];

  const purityMult =
    preview.expectedPurityPct >= 92 ? 1.25 : preview.expectedPurityPct >= 82 ? 1.12 : 1.0;

  if (recipe.outputType === 'pill' && recipe.outputPillId) {
    const qty = preview.expectedPurityPct >= 95 ? 2 : 1;
    nextPills[recipe.outputPillId] = (nextPills[recipe.outputPillId] ?? 0) + qty;
  } else if (recipe.outputType === 'talisman' && recipe.talismanBuff) {
    const existingIdx = nextTalismans.findIndex((t) => t.id === recipe.talismanBuff?.id);
    const craftedTalisman: ActiveTalismanBuff = {
      ...recipe.talismanBuff,
      qiRateBonusPct: Math.round(recipe.talismanBuff.qiRateBonusPct * purityMult),
      breakthroughBonusPct: Math.round(recipe.talismanBuff.breakthroughBonusPct * purityMult),
      combatAttackBonusPct: Math.round(recipe.talismanBuff.combatAttackBonusPct * purityMult),
    };
    if (existingIdx >= 0) {
      nextTalismans[existingIdx] = {
        ...craftedTalisman,
        chargesRemaining:
          nextTalismans[existingIdx].chargesRemaining + craftedTalisman.chargesRemaining,
      };
    } else {
      nextTalismans.push(craftedTalisman);
    }
  } else if (recipe.outputType === 'artifact' && recipe.artifactTemplate) {
    const artifactId = `${recipe.id}_${crafting.totalCraftsCompleted + 1}`;
    const forged: ForgedArtifactItem = {
      id: artifactId,
      name: recipe.artifactTemplate.name,
      chineseName: recipe.artifactTemplate.chineseName,
      slot: recipe.artifactTemplate.slot,
      rarity: recipe.artifactTemplate.rarity,
      purityPct: preview.expectedPurityPct,
      attackBonusPct: Math.round(recipe.artifactTemplate.attackBonusPct * purityMult),
      defenseBonusPct: Math.round(recipe.artifactTemplate.defenseBonusPct * purityMult),
      qiRateBonusPct: Math.round(recipe.artifactTemplate.qiRateBonusPct * purityMult),
      socketedStones: 0,
      maxSockets: recipe.artifactTemplate.maxSockets,
    };
    nextArtifacts.unshift(forged);
    if (nextEquipped.length < 3) {
      nextEquipped.push(artifactId);
    }
  }

  return {
    success: true,
    purityPct: preview.expectedPurityPct,
    gradeLabel: preview.gradeLabel,
    updatedState: {
      ...state,
      spiritStones: (state.spiritStones ?? 0n) - recipe.spiritStoneCost,
      inventoryPills: nextPills,
      crafting: {
        materials: nextMaterials,
        activeTalismans: nextTalismans,
        artifacts: nextArtifacts.slice(0, 24),
        equippedArtifactIds: nextEquipped,
        totalCraftsCompleted: crafting.totalCraftsCompleted + 1,
      },
    },
    message: `Crafted ${recipe.name} at ${preview.expectedPurityPct}% (${preview.gradeLabel})!`,
  };
}

export function socketSpiritStoneIntoArtifact(
  state: PlayerCultivationState,
  artifactId: string
): {
  success: boolean;
  spiritStoneCost: bigint;
  updatedState: PlayerCultivationState;
  message: string;
} {
  const crafting = state.crafting ?? createInitialCraftingState();
  const idx = crafting.artifacts.findIndex((a) => a.id === artifactId);
  if (idx < 0) {
    return {
      success: false,
      spiritStoneCost: 0n,
      updatedState: state,
      message: 'Artifact not found in forge inventory.',
    };
  }

  const target = crafting.artifacts[idx];
  if (target.socketedStones >= target.maxSockets) {
    return {
      success: false,
      spiritStoneCost: 0n,
      updatedState: state,
      message: `${target.name} already has all ${target.maxSockets} Spirit Stone sockets filled.`,
    };
  }

  const cost = BigInt(300 * (target.socketedStones + 1));
  const stones = state.spiritStones ?? 0n;
  if (stones < cost) {
    return {
      success: false,
      spiritStoneCost: cost,
      updatedState: state,
      message: `Need ${cost.toLocaleString()} Spirit Stones to socket ${target.name}.`,
    };
  }

  const updatedArtifact: ForgedArtifactItem = {
    ...target,
    socketedStones: target.socketedStones + 1,
    attackBonusPct: target.attackBonusPct + 5,
    defenseBonusPct: target.defenseBonusPct + 4,
    qiRateBonusPct: target.qiRateBonusPct + 4,
  };
  const nextArtifacts = [...crafting.artifacts];
  nextArtifacts[idx] = updatedArtifact;

  return {
    success: true,
    spiritStoneCost: cost,
    updatedState: {
      ...state,
      spiritStones: stones - cost,
      crafting: {
        ...crafting,
        artifacts: nextArtifacts,
      },
    },
    message: `Socketed Spirit Stone (${updatedArtifact.socketedStones}/${updatedArtifact.maxSockets}) into ${updatedArtifact.name}!`,
  };
}

export function toggleEquipForgedArtifact(
  state: PlayerCultivationState,
  artifactId: string
): PlayerCultivationState {
  const crafting = state.crafting ?? createInitialCraftingState();
  const exists = crafting.artifacts.some((a) => a.id === artifactId);
  if (!exists) return state;

  const isEquipped = crafting.equippedArtifactIds.includes(artifactId);
  const nextEquipped = isEquipped
    ? crafting.equippedArtifactIds.filter((id) => id !== artifactId)
    : [...crafting.equippedArtifactIds.slice(-2), artifactId];

  return {
    ...state,
    crafting: {
      ...crafting,
      equippedArtifactIds: nextEquipped,
    },
  };
}

export function forageCraftingMaterials(
  state: PlayerCultivationState,
  zoneDensityMult = 1.0
): {
  updatedState: PlayerCultivationState;
  gained: { spiritHerbs: number; beastCores: number; astralOres: number };
  message: string;
} {
  const crafting = state.crafting ?? createInitialCraftingState();
  const scale = Math.max(1, Math.min(4, Math.round(zoneDensityMult)));
  const gained = {
    spiritHerbs: 2 * scale,
    beastCores: 1 * scale,
    astralOres: 2 * scale,
  };

  return {
    updatedState: {
      ...state,
      crafting: {
        ...crafting,
        materials: {
          spiritHerbs: Math.min(999, crafting.materials.spiritHerbs + gained.spiritHerbs),
          beastCores: Math.min(999, crafting.materials.beastCores + gained.beastCores),
          astralOres: Math.min(999, crafting.materials.astralOres + gained.astralOres),
        },
      },
    },
    gained,
    message: `Foraged +${gained.spiritHerbs} Spirit Herbs, +${gained.beastCores} Beast Cores, +${gained.astralOres} Astral Ores.`,
  };
}

export function calculateEquippedCraftingBonuses(crafting?: CultivationCraftingState): {
  qiRateBonusPct: number;
  breakthroughBonusPct: number;
  combatAttackBonusPct: number;
  combatDefenseBonusPct: number;
} {
  const state = crafting ?? createInitialCraftingState();
  let qiRateBonusPct = 0;
  let breakthroughBonusPct = 0;
  let combatAttackBonusPct = 0;
  let combatDefenseBonusPct = 0;

  for (const t of state.activeTalismans) {
    if (t.chargesRemaining > 0) {
      qiRateBonusPct += t.qiRateBonusPct;
      breakthroughBonusPct += t.breakthroughBonusPct;
      combatAttackBonusPct += t.combatAttackBonusPct;
    }
  }

  for (const id of state.equippedArtifactIds) {
    const art = state.artifacts.find((a) => a.id === id);
    if (!art) continue;
    qiRateBonusPct += art.qiRateBonusPct;
    combatAttackBonusPct += art.attackBonusPct;
    combatDefenseBonusPct += art.defenseBonusPct;
  }

  return {
    qiRateBonusPct,
    breakthroughBonusPct,
    combatAttackBonusPct,
    combatDefenseBonusPct,
  };
}

export function getRecipesByDiscipline(
  discipline: CraftingDiscipline
): readonly CraftingRecipeSpec[] {
  return CRAFTING_RECIPES.filter((r) => r.discipline === discipline);
}
