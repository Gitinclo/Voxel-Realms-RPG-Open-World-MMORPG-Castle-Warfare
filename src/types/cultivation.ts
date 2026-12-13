/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * 3-Macro-Realm Architecture:
 * - 'mortal'   (Macro-Tier 0): 20 Major Realms (M01–M20) × 15 Sub-Realms = 300 stages
 * - 'immortal' (Macro-Tier 1): 20 Major Realms (I01–I20) × 15 Sub-Realms = 300 stages
 * - 'dao'      (Macro-Tier 2): 20 Major Realms (D01–D20) × 15 Sub-Realms = 300 stages
 */
export type CultivationEra = 'mortal' | 'immortal' | 'dao';

export type MacroTierIndex = 0 | 1 | 2;

/**
 * 5 Core Playable Cultivation Paths (each with 60 Major Realms × 15 Sub-Realms = 900 stages).
 */
export type CultivationPath = 'qi' | 'body' | 'soul' | 'mind' | 'weapon';

/**
 * 7 Extensible Specialty & Craft/Law ("Etc.") Cultivation Paths built on the same 60 × 15 engine:
 * - Lineage & Esoteric: bloodline, array, karma
 * - Craft Mastery & Cosmic Law: alchemy, talisman, puppet, law
 */
export type SpecialtyCultivationPath =
  'bloodline' | 'array' | 'karma' | 'alchemy' | 'talisman' | 'puppet' | 'law';

export type AnyCultivationPath = CultivationPath | SpecialtyCultivationPath;

export type CultivationNomenclaturePreset = 'bilingual' | 'english';

export type CultivationPathFilterGroup = 'all' | 'classic_4' | 'core_specialty' | 'craft_law';

export type BreakthroughMode = 'next_layer' | 'ascend_major';

export type BreakthroughGrade = 'mortal' | 'earth' | 'heaven' | 'supreme';

export interface BreakthroughTrialOutcome {
  trialType: BreakthroughTrialType;
  scorePct: number; // 0..100
  masteryRank: 'failed' | 'pass' | 'adept' | 'supreme';
  bonusChancePct: number; // 0..24% breakthrough chance boost
  gradeSteps: number; // 0..2 bonus grade steps toward Earth/Heaven/Supreme
  summary: string;
}

export type BreakthroughTrialType =
  'alchemical_feng_shui' | 'meridian_puzzle' | 'tribulation_heart_demon' | 'dao_debate_pilgrimage';

export interface BreakthroughTrialSpec {
  type: BreakthroughTrialType;
  title: string;
  chineseTitle: string;
  icon: string;
  description: string;
  bonusSourceHint: string;
}

export type DaoValidationDoctrine = 'force' | 'three_corpses' | 'inner_world';

export interface DaoValidationDoctrineSpec {
  id: DaoValidationDoctrine;
  name: string;
  chineseName: string;
  icon: string;
  unlockRealmIndex: number; // I17 (index 36)
  summary: string;
  combatBonusLabel: string;
  tradeoffLabel: string;
  atkBonusPct: number;
  breakthroughBonusPct: number;
  passiveSpeedBonusPct: number;
}

export interface HybridResonanceSkill {
  id: string;
  name: string;
  chineseName: string;
  icon: string;
  requiredPaths: readonly CultivationPath[];
  minSyncedRealmIndex: number;
  minSyncedPathCount: number;
  effectSummary: string;
  daoFoundationBonusPct: number;
}

export interface FogOfKnowledgeHorizon {
  maxVisibleRealmIndex: number; // 0..59
  horizonTitle: string;
  nextMilestoneHint: string;
  immortalRevealed: boolean;
  daoRevealed: boolean;
}

export interface MacroTierMeta {
  id: CultivationEra;
  macroTier: MacroTierIndex;
  name: string;
  chineseName: string;
  energyUnit: string;
  chineseEnergyUnit: string;
  realmPrefix: 'M' | 'I' | 'D';
  startRealmIndex: number;
  endRealmIndex: number;
  ascensionGateName: string;
  description: string;
  accentColor: string;
}

export interface LuoshuLayerMeta {
  layer: number; // 1 to 15
  phase: 'early' | 'mid' | 'late' | 'peak' | 'limit_break';
  isLimitBreak: boolean;
  stepStatBonusPct: number; // +3% for core L2-L9, +4% for limit-break L10-L15
  permanentFoundationBonusPct: number; // +5% Dao Foundation per Limit-Break layer cleared
  title: string;
  chineseTitle: string;
  cleanEnglishTitle?: string;
}

export interface CultivationPathMeta {
  id: AnyCultivationPath;
  isSpecialty?: boolean;
  name: string;
  chineseName: string;
  energyName: string;
  vesselName: string;
  actionVerb: string;
  icon: string;
  specialtySummary: string;
  combatBonusDesc: string;
  accentColor: string;
}

export interface CultivationRealmDef {
  id: string;
  path?: AnyCultivationPath;
  name: string;
  chineseName: string;
  cleanEnglishName?: string;
  era: CultivationEra;
  macroTier: MacroTierIndex; // 0 = Mortal, 1 = Immortal, 2 = Dao
  majorRealmNumber: number; // 1 to 20 within Macro-Tier
  realmCode: string; // M01..M20, I01..I20, D01..D20
  subArc: string; // 12 Sub-Arcs (4 per Macro-Tier, 5 Major Realms each)
  lifespanOrEraLabel: string;
  worldUnlock: string;
  index: number; // 0 to 59
  totalLayers: 15;
  coreLayers: 9;
  limitBreakLayers: 6;
  description: string;
  lore: string;
  basePowerMultiplier: number;
  baseQiPerLayer: bigint;
  tribulationRounds: number; // 0 for minor, 3 to 9 for major/ascension breakthroughs
  icon: string;
}

export interface RenormalizedLocalStatSpec {
  macroTier: MacroTierIndex;
  era: CultivationEra;
  majorRealm: number; // 1..20
  subRealm: number; // 1..15
  energyUnit: string;
  baseLocalStat: number; // Capped cleanly ~100 .. 44,320 per Macro-Tier
  effectiveLocalStat: number; // baseLocalStat * daoFoundationMult
  daoFoundationMult: number;
  isLimitBreakLayer: boolean;
  layerBonusPct: number;
}

export interface DualAxisCombatResult {
  attackerMacroTier: MacroTierIndex;
  defenderMacroTier: MacroTierIndex;
  macroTierDelta: number;
  majorRealmDelta: number;
  macroMultiplier: number;
  majorMultiplier: number;
  hyperbolicBaseDamage: number;
  finalDamage: number;
  suppressionTierLabel: string;
}

export interface CultivationPill {
  id: string;
  name: string;
  targetPath: AnyCultivationPath | 'all';
  tier: CultivationEra;
  requiredRealmIndex: number;
  successRateBoostPct: number;
  qiBonus: bigint;
  costHerbWood: bigint;
  costHerbGrain: bigint;
  costDiamonds: bigint;
  description: string;
  icon: string;
}

export interface CultivationManual {
  id: string;
  name: string;
  chineseName: string;
  path: CultivationPath;
  tier: CultivationEra;
  icon: string;
  description: string;
  lore: string;
  basePassiveRateBoostPct: number;
  passiveBoostPerLevelPct: number;
  baseBreakthroughBoostPct: number;
  breakthroughBoostPerLevelPct: number;
  maxLevel: number;
  baseUpgradeCostFragments: number;
  baseUpgradeCostDiamonds: bigint;
}

export interface OwnedManualState {
  manualId: string;
  level: number; // 1 to maxLevel
}

export interface CultivationPathProgress {
  realmIndex: number; // 0 to 59
  layer: number; // 1 to 15 (1..9 Core + 10..15 Optional Limit-Break)
  currentEnergy: bigint;
  daoFoundationMult?: number; // Permanent +5% (+0.05) per Limit-Break layer cleared
  extremeLayersCleared?: number; // Lifetime Limit-Break layers pushed on this path
  skippedExtremeLayers?: number; // Skipped L10-L15 layers eligible for Foundation Recasting
  lastBreakthroughGrade?: BreakthroughGrade; // Most recent Major Breakthrough quality grade
}

export type KarmaAlignment = 'green_innocent' | 'white_neutral' | 'gold_justice' | 'red_fiend';

export interface BountyRecord {
  targetName: string;
  realmName: string;
  karmaValue: number;
  x: number;
  z: number;
  rewardSpiritStones: bigint;
  rewardDiamonds: bigint;
  isRevealedToJustice: boolean;
}

export interface PlayerKarmaState {
  karmaValue: number; // >= 0 is Green/White/Gold, < 0 is Red Name (Fiend)
  alignment: KarmaAlignment;
  unlawfulKills: number;
  righteousKills: number;
  stationarySeconds: number; // Red-name players struck by instant-kill Tribulation Lightning if stationary >= 8s
  maxStationaryThresholdSec: number;
  bountySpiritStones: bigint;
  isLocationRevealed: boolean;
  lastLightningStrikeMsg: string | null;
  droppedLootHistory: string[];
}

export interface Disciple {
  id: string;
  name: string;
  chineseName: string;
  realmIndex: number;
  layer: number;
  loyalty: number; // 0 to 100
  distanceMeters: number; // Distance from Master; <= 50m grants proximity cultivation speed buff
  baseSpiritStonesPerSec: bigint;
  baseQiPerSec: bigint;
  equippedSkills: string[];
  avatarIcon: string;
}

export interface MysticalPowerSkill {
  id: string;
  name: string;
  chineseName: string;
  tier: CultivationEra;
  requiredRealmIndex: number;
  description: string;
  combatMultiplierBonus: number;
  transcriptionCostQi: bigint;
  transcriptionCostDiamonds: bigint;
  marketValueSpiritStones: bigint;
  icon: string;
}

export interface SkillScrollItem {
  scrollId: string;
  skillId: string;
  skillName: string;
  chineseName: string;
  creatorMasterName: string;
  combatMultiplierBonus: number;
  marketValueSpiritStones: bigint;
  createdAt: number;
}

export type AuraVisualCueType =
  'none' | 'faint_white_glow' | 'spinning_golden_core' | 'floating_nascent_baby' | 'divine_halos';

export interface CultivationAuraVisualSpec {
  cueType: AuraVisualCueType;
  label: string;
  chineseLabel: string;
  description: string;
  primaryColorHex: string;
  secondaryColorHex: string;
  hdrPeakLuminanceNits: number; // HDR10+ nits (100 to 4000 nits)
  haloCount: number; // For Dao Realm: number of Great Dao rules mastered
  hasTranslucentChestCore: boolean;
  hasFloatingBabyAvatar: boolean;
  suppressOverheadLevelTag: boolean;
}

export interface PlayerCultivationState {
  // Primary Qi path fields kept in sync for backward compatibility
  currentRealmIndex: number; // 0 to 59
  currentLayer: number; // 1 to 15
  currentQi: bigint;
  passiveQiPerSec: bigint;
  // All 5 core cultivation paths: Qi, Body, Soul, Mind, Weapon
  paths: Record<CultivationPath, CultivationPathProgress>;
  // Optional Specialty ("Etc.") cultivation paths: Bloodline, Array, Karma
  specialtyPaths?: Partial<Record<SpecialtyCultivationPath, CultivationPathProgress>>;
  // Cultivation Manuals Inventory & Equipped Slots
  ownedManuals: Record<string, OwnedManualState>;
  equippedManuals: Record<CultivationPath, string | null>;
  scriptureFragments: number;
  secludedYears: number; // Secluded cultivation duration in realm years
  tribulationUnderway: boolean;
  tribulationStrikesLeft: number;
  tribulationDamageRating: bigint;
  inventoryPills: Record<string, number>;
  selectedRoot: 'lightning' | 'void' | 'fire' | 'water' | 'earth' | 'chaos';
  rootPurityPct: number;
  // Karma, Master & Disciple Social Hierarchy, and Great Dao Aura Cues
  karma?: PlayerKarmaState;
  disciples?: Disciple[];
  masterTaxRatePct?: number; // % of disciple loot/spirit stones funneled to Master (e.g., 20%)
  learnedMysticalSkills?: string[];
  skillScrollInventory?: SkillScrollItem[];
  spiritStones?: bigint;
  masteredGreatDaos?: number; // Number of Great Dao rules mastered (determines Dao Realm Halo count)
  auraOverrideRealmIndex?: number | null; // Optional preview override for 3D & HDR10+ visualizer
  veteranScrolls?: number; // Special 'Veteran Scroll' inventory for cultivation
  veteranScrollsComprehended?: number; // Total Veteran Scrolls activated for permanent cultivation bonuses
  daoValidationDoctrine?: DaoValidationDoctrine; // Quasi-Sage I17-I20 branching doctrine
  // Dual Nomenclature, Lifespan / Five Decays, Static Zones & Secret Realms
  nomenclaturePreset?: CultivationNomenclaturePreset;
  lifespan?: CultivationLifespanState;
  activeEcologicalZoneId?: string;
  activePocketRealmId?: string | null;
  secretRealmClears?: Record<string, number>;
  completedTrialCount?: number;
  // Deep Cultivation Systems: Spirit Roots/Physiques/Bloodlines, Meridians/Mind Demons, Crafting
  heritage?: CultivatorHeritageState;
  meridians?: MeridianSystemState;
  crafting?: CultivationCraftingState;
}

export interface CultivationLifespanState {
  ageYears: number; // Current mortal/immortal age in years
  bonusLifespanYears: number; // Extended via Longevity Elixirs & breakthroughs
  immortalDecayCycleYears: number; // Progress inside current 10,000-year Five Decays cycle
  immortalDecayStacks: number; // 0 to 5 active Five Decays of Heaven & Man stacks
  longevityElixirsUsed: number;
  lastPurificationYear: number;
}

export interface LifespanStatusEvaluation {
  mode: 'mortal_lifespan' | 'immortal_five_decays' | 'dao_eternal';
  ageYears: number;
  maxLifespanYears: number;
  remainingYears: number;
  utilizationPct: number; // 0..100
  decayStacks: number; // 0..5
  decayCycleProgressPct: number; // 0..100
  riskLevel: 'stable' | 'caution' | 'critical';
  riskLabel: string;
  passiveRateMultiplier: number; // 1.0 normal, reduced under bottleneck/decay
  vitalityBottleneckActive: boolean;
  actionHint: string;
}

export interface EcologicalRealmZone {
  id: string;
  name: string;
  chineseName: string;
  cleanEnglishName: string;
  era: CultivationEra;
  minRealmIndex: number; // 0..59
  maxRealmIndex: number; // 0..59
  energyDensityMult: number; // 1.0x .. 24.0x meditation & gathering density
  ambientHazardLabel: string;
  description: string;
  accentColor: string;
  icon: string;
}

export interface SecretRealmSpec {
  id: string;
  name: string;
  chineseName: string;
  cleanEnglishName: string;
  era: CultivationEra;
  realmCapIndex: number; // Effective realm clamped to this Major Realm index
  minEntryRealmIndex: number;
  recommendedFoundationMult: number;
  baseDifficultyScore: number;
  rewardSpiritStones: bigint;
  rewardFragments: number;
  rewardPillId: string;
  description: string;
  lore: string;
  icon: string;
}

export interface SecretRealmExpeditionResult {
  success: boolean;
  secretRealmId: string;
  effectiveClampedRealmIndex: number;
  wasSuppressed: boolean;
  effectivePlayerScore: number;
  requiredScore: number;
  foundationContributionPct: number;
  resonanceContributionPct: number;
  rewardSpiritStones: bigint;
  rewardFragments: number;
  rewardPillId: string | null;
  summary: string;
}

export interface CultivationDataPackExport {
  schemaVersion: string;
  exportedAt: string;
  preset: CultivationNomenclaturePreset;
  scope: 'active_path' | 'all_paths' | 'full_snapshot';
  macroTiers: MacroTierMeta[];
  luoshuLayers: LuoshuLayerMeta[];
  paths: Array<{
    meta: CultivationPathMeta;
    layerNames: readonly string[];
    realms: Array<{
      index: number;
      realmCode: string;
      era: CultivationEra;
      name: string;
      chineseName: string;
      cleanEnglishName: string;
      subArc: string;
      lifespanOrEraLabel: string;
      worldUnlock: string;
      basePowerMultiplier: number;
      baseQiPerLayer: string;
      tribulationRounds: number;
    }>;
  }>;
  ecologicalZones: EcologicalRealmZone[];
  secretRealms: Array<Omit<SecretRealmSpec, 'rewardSpiritStones'> & { rewardSpiritStones: string }>;
  playerSnapshot?: {
    nomenclaturePreset: CultivationNomenclaturePreset;
    activeEcologicalZoneId: string;
    secludedYears: number;
    completedTrialCount: number;
    corePaths: Record<
      CultivationPath,
      {
        realmIndex: number;
        layer: number;
        currentEnergy: string;
        daoFoundationMult: number;
        extremeLayersCleared: number;
      }
    >;
    specialtyPaths: Record<
      string,
      {
        realmIndex: number;
        layer: number;
        currentEnergy: string;
        daoFoundationMult: number;
        extremeLayersCleared: number;
      }
    >;
    lifespan?: CultivationLifespanState;
    secretRealmClears: Record<string, number>;
  };
}

// ============================================================================
// DEEP CULTIVATION SYSTEMS: HERITAGE, MERIDIANS, MIND DEMONS & CRAFTING
// ============================================================================

export type SpiritRootElement =
  'lightning' | 'void' | 'fire' | 'water' | 'earth' | 'ice' | 'wood' | 'chaos';

export type SpiritRootGrade =
  'mortal_mixed' | 'true_element' | 'heavenly_single' | 'mutant_sacred' | 'primordial_chaos';

export interface SpiritRootSpec {
  element: SpiritRootElement;
  name: string;
  chineseName: string;
  cleanEnglishName: string;
  favoredWeather: 'clear' | 'rain' | 'snow' | 'storm';
  favoredWeatherMult: number;
  baseQiMult: number;
  tribulationResistPct: number;
  accentColor: string;
  summary: string;
}

export type InnatePhysiqueId =
  'iron_meridian_body' | 'vajra_titan_body' | 'azure_lotus_dao_body' | 'starlight_astral_body';

export interface InnatePhysiqueSpec {
  id: InnatePhysiqueId;
  name: string;
  chineseName: string;
  cleanEnglishName: string;
  bodyDefenseBonusPct: number;
  fortificationHpBonusPct: number;
  qiFlowBonusPct: number;
  maxTier: number;
  summary: string;
}

export type BloodlineLineageId =
  'mortal_sovereign' | 'azure_dragon' | 'vermilion_phoenix' | 'void_qilin';

export interface BloodlineLineageSpec {
  id: BloodlineLineageId;
  name: string;
  chineseName: string;
  cleanEnglishName: string;
  maxAwakeningTier: number;
  combatPowerPerTierPct: number;
  breakthroughPerTierPct: number;
  auraColorHex: string;
  summary: string;
}

export interface CultivatorHeritageState {
  rootElement: SpiritRootElement;
  rootPurityPct: number;
  rootGrade: SpiritRootGrade;
  physiqueId: InnatePhysiqueId;
  physiqueTier: number;
  bloodlineId: BloodlineLineageId;
  bloodlineAwakeningTier: number;
}

export interface HeritageBonusSummary {
  qiAbsorptionMult: number;
  weatherMatched: boolean;
  weatherSynergyLabel: string;
  bodyDefenseBonusPct: number;
  fortificationHpBonusPct: number;
  combatPowerBonusPct: number;
  breakthroughBonusPct: number;
  tribulationResistPct: number;
  alchemyPurityBonusPct: number;
}

export type MeridianChannelGroup = 'primary_12' | 'extraordinary_8';
export type MeridianNodeStatus = 'locked' | 'unblocked' | 'perfected';

export interface MeridianNodeSpec {
  id: string;
  group: MeridianChannelGroup;
  index: number;
  name: string;
  chineseName: string;
  cleanEnglishName: string;
  x: number;
  y: number;
  pathAffinity: CultivationPath;
  qiRateBonusPct: number;
  breakthroughStabilityPct: number;
  spiritStoneCost: bigint;
}

export interface MeridianSystemState {
  nodes: Record<string, MeridianNodeStatus>;
  mindDemonRiskPct: number;
  mindDemonsBanished: number;
  daoHeartClarityBuffPct: number;
}

export interface MeridianBonusSummary {
  unblockedCount: number;
  perfectedCount: number;
  totalNodes: number;
  totalQiRateBonusPct: number;
  totalBreakthroughStabilityPct: number;
  grandCycleCompleted: boolean;
}

export interface MindDemonStatus {
  riskPct: number;
  mindRealmLag: number;
  activeEncounterRequired: boolean;
  severity: 'calm' | 'elevated' | 'critical';
  shadowPowerRatioPct: number;
  headline: string;
  advice: string;
}

export interface MindDemonEncounterResult {
  victory: boolean;
  tactic: 'stillness' | 'soul_blade' | 'dao_mantra';
  playerWillpowerScore: number;
  demonMimicryScore: number;
  clarityBonusGainedPct: number;
  rewardSpiritStones: bigint;
  summary: string;
}

export type CraftingDiscipline = 'alchemy' | 'talisman' | 'artifact';

export interface ActiveTalismanBuff {
  id: string;
  name: string;
  chineseName: string;
  chargesRemaining: number;
  qiRateBonusPct: number;
  breakthroughBonusPct: number;
  combatAttackBonusPct: number;
}

export interface ForgedArtifactItem {
  id: string;
  name: string;
  chineseName: string;
  slot: 'weapon' | 'armor' | 'relic';
  rarity: 'rare' | 'epic' | 'legendary';
  purityPct: number;
  attackBonusPct: number;
  defenseBonusPct: number;
  qiRateBonusPct: number;
  socketedStones: number;
  maxSockets: number;
}

export interface CraftingRecipeSpec {
  id: string;
  discipline: CraftingDiscipline;
  name: string;
  chineseName: string;
  cleanEnglishName: string;
  requiredRealmIndex: number;
  spiritStoneCost: bigint;
  materialCosts: {
    spiritHerbs: number;
    beastCores: number;
    astralOres: number;
  };
  basePurityPct: number;
  outputType: 'pill' | 'talisman' | 'artifact';
  outputPillId?: string;
  talismanBuff?: ActiveTalismanBuff;
  artifactTemplate?: {
    name: string;
    chineseName: string;
    slot: 'weapon' | 'armor' | 'relic';
    rarity: 'rare' | 'epic' | 'legendary';
    attackBonusPct: number;
    defenseBonusPct: number;
    qiRateBonusPct: number;
    maxSockets: number;
  };
  outputLabel: string;
  description: string;
}

export interface CultivationCraftingState {
  materials: {
    spiritHerbs: number;
    beastCores: number;
    astralOres: number;
  };
  activeTalismans: ActiveTalismanBuff[];
  artifacts: ForgedArtifactItem[];
  equippedArtifactIds: string[];
  totalCraftsCompleted: number;
}

export interface TribulationVisualEvent {
  id: number;
  realmCode: string;
  boltCount: number;
  survived: boolean;
  triggeredAtMs: number;
}
