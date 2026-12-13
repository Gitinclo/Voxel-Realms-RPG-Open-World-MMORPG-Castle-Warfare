/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  COSMIC_LIMITS,
  InfiniteCollection,
  Megaverse,
  Multiverse,
  Omniverse,
  Overvoid,
  Universe,
  WhitePageRoot,
} from '../types/game';
import { PRIMARY_ADMIN_EMAIL, isPrimaryAdminAccount } from './adminModeration';
import type { OmniverseSpeciesNpcEntry, OmniverseTierNumber } from './omniverseTypes';
import { TOP_100_OMNIVERSE_SPECIES_NPCS } from './omniverseCatalogData';

// ============================================================================
// 6-LAYER COSMIC ONTOLOGY & COSMOLOGICAL HIERARCHY (CULMINATING IN THE WHITE PAGE / HOUSE OF IDEAS)
// ============================================================================

export type CosmicHierarchyLayerNumber = 1 | 2 | 3 | 4 | 5 | 6;

export type CosmicHierarchyLayerId =
  | 'universe'
  | 'multiverse'
  | 'megaverse_hyperverse'
  | 'omniverse'
  | 'overvoid_exoverse'
  | 'white_page_house_of_ideas';

export interface CosmicHierarchyLayerSpec {
  layerNumber: CosmicHierarchyLayerNumber;
  id: CosmicHierarchyLayerId;
  name: string;
  canonicalDefinition: string;
  ontologicalScope: string;
  dimensionalLogicLaw: string;
  containsLayerLabel: string;
  tributeMultiplier: bigint;
  sovereignController: string;
  icon: string;
  accentGradient: string;
  borderClass: string;
}

/**
 * The 6 Canonical Cosmological Hierarchy Layers:
 * 1. Universe - a single reality with its own space, time, and matter, etc.
 * 2. Multiverse - a collection of parallel/series universes.
 * 3. Megaverse / Hyperverse - a cluster of multiple multiverses.
 * 4. Omniverse - every universe, multiverse, and reality that has ever existed or could exist.
 * 5. The Overvoid / Exoverse - a collection of multiple distinct omniverses that operate under completely different laws of logic and cosmic hierarchy.
 * 6. The White Page / The House of Ideas - everything comes from here, even nothingness (Oblivion). Sovereign Supreme Creator: creatergame31@gmail.com.
 */
export const SIX_LAYER_COSMIC_HIERARCHY: CosmicHierarchyLayerSpec[] = [
  {
    layerNumber: 1,
    id: 'universe',
    name: '1. Universe',
    canonicalDefinition: 'A single reality with its own space, time, and matter, etc.',
    ontologicalScope:
      'Individual 3+1D to 11D spacetime continuum containing stars, galaxies, mortal/immortal realms, baryonic matter, dark energy, and causal timelines.',
    dimensionalLogicLaw:
      'Standard Local Physical Constants, Thermodynamic Arrow of Time & Causal Qi Flow',
    containsLayerLabel: 'Galaxies, Mortal Continents, Immortal Planes & Pocket Realms',
    tributeMultiplier: 1n,
    sovereignController: `Governed locally; authored by ${PRIMARY_ADMIN_EMAIL}`,
    icon: '🪐',
    accentGradient: 'from-sky-900/50 via-slate-900 to-blue-950/60',
    borderClass: 'border-sky-500/40',
  },
  {
    layerNumber: 2,
    id: 'multiverse',
    name: '2. Multiverse',
    canonicalDefinition: 'A collection of parallel/series universes.',
    ontologicalScope:
      'Infinite quantum-branching parallel timelines, mirror realities, and sequential/cyclic universe series vibrating at distinct phase frequencies.',
    dimensionalLogicLaw:
      'Many-Worlds Quantum Branching, Parallel Timeline Convergence & Series Recursion',
    containsLayerLabel: '∞ Parallel & Series Universes (Layer 1)',
    tributeMultiplier: 10n,
    sovereignController: `Timeline Nexus anchored by ${PRIMARY_ADMIN_EMAIL}`,
    icon: '🌀',
    accentGradient: 'from-cyan-900/50 via-slate-900 to-indigo-950/60',
    borderClass: 'border-cyan-500/40',
  },
  {
    layerNumber: 3,
    id: 'megaverse_hyperverse',
    name: '3. Megaverse / Hyperverse',
    canonicalDefinition: 'A cluster of multiple multiverses.',
    ontologicalScope:
      'Higher-dimensional brane clusters (12D–26D+ Hyperversal manifolds) binding vast archipelagos of distinct Multiverses into unified cosmic super-structures.',
    dimensionalLogicLaw: 'Hyper-Dimensional Brane Topology & Multi-Multiversal Coupling Constants',
    containsLayerLabel: 'Clusters of Multiple Multiverses (Layer 2)',
    tributeMultiplier: 100n,
    sovereignController: `Hyperversal Brane Lattice under ${PRIMARY_ADMIN_EMAIL}`,
    icon: '💠',
    accentGradient: 'from-violet-900/50 via-slate-900 to-purple-950/60',
    borderClass: 'border-violet-500/40',
  },
  {
    layerNumber: 4,
    id: 'omniverse',
    name: '4. Omniverse',
    canonicalDefinition:
      'Every universe, multiverse, and reality that has ever existed or could exist.',
    ontologicalScope:
      'Total ensemble of all Universes, Multiverses, Megaverses, Hyperverses, and possible/impossible realities within a sovereign species dominion (OMNI-001 through OMNI-∞).',
    dimensionalLogicLaw: 'Total Modal Realism — Every Consistent & Transfinite Reality Manifests',
    containsLayerLabel: 'Every Universe, Multiverse, Megaverse/Hyperverse & Reality (Layers 1–3)',
    tributeMultiplier: 1_000n,
    sovereignController: `100 Species Background NPC Envoys under ${PRIMARY_ADMIN_EMAIL}`,
    icon: '🌌',
    accentGradient: 'from-fuchsia-900/50 via-slate-900 to-pink-950/60',
    borderClass: 'border-fuchsia-500/40',
  },
  {
    layerNumber: 5,
    id: 'overvoid_exoverse',
    name: '5. The Overvoid / Exoverse',
    canonicalDefinition:
      'A collection of multiple distinct omniverses that operate under completely different laws of logic and cosmic hierarchy.',
    ontologicalScope:
      'The trans-omniversal meta-expanse containing all 100+∞ distinct Species Omniverses, each running on mutually alien laws of logic, non-Aristotelian mathematics, and independent cosmic hierarchies.',
    dimensionalLogicLaw:
      'Meta-Logical Pluralism — Distinct Omniversal Logic Systems & Alien Cosmic Hierarchies',
    containsLayerLabel: 'Multiple Distinct Omniverses with Different Laws of Logic (Layer 4)',
    tributeMultiplier: 10_000n,
    sovereignController: `Overvoid / Exoverse Meta-Director: ${PRIMARY_ADMIN_EMAIL}`,
    icon: '🕳️',
    accentGradient: 'from-amber-900/50 via-slate-950 to-fuchsia-950/60',
    borderClass: 'border-amber-500/50',
  },
  {
    layerNumber: 6,
    id: 'white_page_house_of_ideas',
    name: '6. The White Page / The House of Ideas',
    canonicalDefinition:
      'Everything comes from here — even nothingness (Oblivion). Sovereign Supreme Creator: creatergame31@gmail.com.',
    ontologicalScope:
      'The primordial, pre-existential White Page and supreme House of Ideas from which all creation, the Overvoid/Exoverse, every Omniverse, Megaverse, Multiverse, Universe, and even Nothingness (Oblivion) itself emanate.',
    dimensionalLogicLaw: `Supreme Authorial Will of ${PRIMARY_ADMIN_EMAIL} (Origin of Both Existence & Oblivion)`,
    containsLayerLabel:
      'The Overvoid / Exoverse (Layer 5), All Omniverses (Layer 4–1), and Nothingness (Oblivion)',
    tributeMultiplier: 100_000n,
    sovereignController: PRIMARY_ADMIN_EMAIL,
    icon: '📜',
    accentGradient: 'from-white/20 via-amber-500/20 to-fuchsia-500/20',
    borderClass: 'border-white/70',
  },
];

export interface SpeciesSixLayerCosmologyBreakdown {
  speciesRank: number;
  speciesName: string;
  envoyName: string;
  layer1Universe: string;
  layer2Multiverse: string;
  layer3MegaverseHyperverse: string;
  layer4Omniverse: string;
  layer5OvervoidExoverse: string;
  layer6WhitePageHouseOfIdeas: string;
  supremeAuthorEmail: typeof PRIMARY_ADMIN_EMAIL;
}

/**
 * Resolves the exact 6-Layer Cosmological Hierarchy stack for any of the 100
 * Fictional Species (or any procedural infinite species entry), tracing its
 * lineage from Layer 1 (Universe) all the way up to Layer 6 (The White Page /
 * The House of Ideas under `creatergame31@gmail.com`).
 */
export function resolveSpeciesSixLayerCosmology(
  entry: OmniverseSpeciesNpcEntry
): SpeciesSixLayerCosmologyBreakdown {
  const padded = String(entry.rank).padStart(3, '0');
  return {
    speciesRank: entry.rank,
    speciesName: entry.speciesName,
    envoyName: entry.envoyName,
    layer1Universe: `Prime ${entry.speciesName} Universe U-${padded}.1 (${entry.originCanon} Core Spacetime, Matter & Time)`,
    layer2Multiverse: `${entry.speciesName} Parallel & Series Multiverse MV-${padded} (∞ Branching & Sequential Timelines)`,
    layer3MegaverseHyperverse: `${entry.speciesName} Megaverse / Hyperverse Cluster HV-${padded} (${entry.omniverse.dimensionalCardinality})`,
    layer4Omniverse: `${entry.omniverse.omniverseId}: ${entry.omniverse.omniverseName} — Every reality that has ever existed or could exist for ${entry.speciesName}`,
    layer5OvervoidExoverse: `Overvoid / Exoverse Sector EXO-T${entry.tier}-${padded} — Distinct Logic & Cosmic Hierarchy (${entry.omniverse.sovereignCosmicLaw})`,
    layer6WhitePageHouseOfIdeas: `The White Page / The House of Ideas — Supreme Source of ${entry.speciesName}, all Omniverses, and Nothingness (Oblivion) authored by ${PRIMARY_ADMIN_EMAIL}`,
    supremeAuthorEmail: PRIMARY_ADMIN_EMAIL,
  };
}

export type WhitePageAuthorDecreeType =
  | 'inscribe_creation'
  | 'realign_overvoid_logic'
  | 'invoke_oblivion_reset'
  | 'channel_house_of_ideas_harvest';

export interface WhitePageDecreeResult {
  allowed: boolean;
  decreeType: WhitePageAuthorDecreeType;
  layerOrigin: '6. The White Page / The House of Ideas';
  supremeAuthor: typeof PRIMARY_ADMIN_EMAIL;
  reason: string;
  updatedRoster: OmniverseSpeciesNpcEntry[];
  tributeDiamondsGranted: bigint;
  tributeWoodGranted: bigint;
  tributeGrainGranted: bigint;
}

/**
 * Executes a Layer-6 "The White Page / The House of Ideas" supreme decree.
 * Because everything — including the Overvoid/Exoverse, all Omniverses, and even
 * Nothingness (Oblivion) — originates from The White Page / The House of Ideas,
 * ONLY `creatergame31@gmail.com` may invoke these decrees.
 */
export function executeWhitePageAuthorDecree(params: {
  actorEmail: string;
  roster: OmniverseSpeciesNpcEntry[];
  decreeType: WhitePageAuthorDecreeType;
}): WhitePageDecreeResult {
  const { actorEmail, roster, decreeType } = params;

  if (!isPrimaryAdminAccount(actorEmail)) {
    return {
      allowed: false,
      decreeType,
      layerOrigin: '6. The White Page / The House of Ideas',
      supremeAuthor: PRIMARY_ADMIN_EMAIL,
      reason: `Access Denied: Only the Supreme Author of The White Page / The House of Ideas (${PRIMARY_ADMIN_EMAIL}) can issue Layer-6 Cosmological Decrees.`,
      updatedRoster: roster,
      tributeDiamondsGranted: 0n,
      tributeWoodGranted: 0n,
      tributeGrainGranted: 0n,
    };
  }

  if (decreeType === 'inscribe_creation') {
    const updatedRoster = roster.map((entry) => ({
      ...entry,
      superAdminDirective: 'channel_tribute' as const,
    }));
    return {
      allowed: true,
      decreeType,
      layerOrigin: '6. The White Page / The House of Ideas',
      supremeAuthor: PRIMARY_ADMIN_EMAIL,
      reason: `[Layer 6: The White Page / The House of Ideas] ${PRIMARY_ADMIN_EMAIL} inscribed a New Genesis across the Overvoid/Exoverse, Omniverses, Megaverses, Multiverses, and Universes! All 100 Species Background NPCs are now channeling tribute.`,
      updatedRoster,
      tributeDiamondsGranted: 50_000_000n,
      tributeWoodGranted: 250_000_000n,
      tributeGrainGranted: 250_000_000n,
    };
  }

  if (decreeType === 'realign_overvoid_logic') {
    const updatedRoster = roster.map((entry) => ({
      ...entry,
      superAdminDirective: 'enforce_admin_decree' as const,
    }));
    return {
      allowed: true,
      decreeType,
      layerOrigin: '6. The White Page / The House of Ideas',
      supremeAuthor: PRIMARY_ADMIN_EMAIL,
      reason: `[Layer 5 → 6: Overvoid / Exoverse Logic Rewritten] ${PRIMARY_ADMIN_EMAIL} harmonized the distinct laws of logic and cosmic hierarchies across all 100 Omniverses from The House of Ideas!`,
      updatedRoster,
      tributeDiamondsGranted: 25_000_000n,
      tributeWoodGranted: 100_000_000n,
      tributeGrainGranted: 100_000_000n,
    };
  }

  if (decreeType === 'invoke_oblivion_reset') {
    const updatedRoster = roster.map((entry) => ({
      ...entry,
      superAdminDirective: 'guard_dimensional_gate' as const,
      deployedInOverworld: entry.rank <= 5,
    }));
    return {
      allowed: true,
      decreeType,
      layerOrigin: '6. The White Page / The House of Ideas',
      supremeAuthor: PRIMARY_ADMIN_EMAIL,
      reason: `[Layer 6: Oblivion & White Page Anchor] Because even Nothingness (Oblivion) originates from The White Page / The House of Ideas, ${PRIMARY_ADMIN_EMAIL} folded transient projections back into the Overvoid and anchored the Top 5 Apex Envoys at the Citadel Gate!`,
      updatedRoster,
      tributeDiamondsGranted: 77_777_777n,
      tributeWoodGranted: 0n,
      tributeGrainGranted: 0n,
    };
  }

  // channel_house_of_ideas_harvest
  let baseDiamonds = 0n;
  let baseWood = 0n;
  let baseGrain = 0n;
  for (const entry of roster) {
    baseDiamonds += entry.omniverse.hourlyDiamondTribute;
    baseWood += entry.omniverse.hourlyWoodTribute;
    baseGrain += entry.omniverse.hourlyGrainTribute;
  }

  return {
    allowed: true,
    decreeType,
    layerOrigin: '6. The White Page / The House of Ideas',
    supremeAuthor: PRIMARY_ADMIN_EMAIL,
    reason: `[Layer 6: The White Page / The House of Ideas] Supreme Author ${PRIMARY_ADMIN_EMAIL} harvested the combined yield of all 6 Cosmic Layers (Universe → Multiverse → Megaverse/Hyperverse → Omniverse → Overvoid/Exoverse → House of Ideas)!`,
    updatedRoster: roster,
    tributeDiamondsGranted: baseDiamonds * 10n,
    tributeWoodGranted: baseWood * 10n,
    tributeGrainGranted: baseGrain * 10n,
  };
}

// ============================================================================
// STRICT 6-TIER NESTED COSMOLOGICAL HIERARCHY, CARDINALITY & DATA ARCHITECTURE
// Tier 6 (WhitePageRoot Singleton, Cardinality = 1)
// -> Tier 5 (Overvoid / Exonverse, Cardinality = 100 Fixed Cap, index 1..100)
// -> Tier 4 (Omniverse, Cardinality = Infinity via InfiniteCollection<Omniverse>)
// -> Tier 3 (Megaverse / Hyperverse, Cardinality = Infinity via InfiniteCollection<Megaverse>)
// -> Tier 2 (Multiverse, Cardinality = Infinity via InfiniteCollection<Multiverse>)
// -> Tier 1 (Leaf: Universe, Cardinality = Infinity via InfiniteCollection<Universe>)
// ============================================================================

export const STANDARD_UNIVERSE_SPACETIME_CONFIG: Readonly<Record<string, unknown>> = Object.freeze({
  spacetimeDimensions: '3+1D Lorentzian Continuum',
  metricSignature: '(-,+,+,+)',
  speedOfLightMps: 299_792_458,
  timeDilationFactor: 1.0,
  causalStructure: 'strict_lightcone',
  thermodynamicArrow: 'forward_entropy',
});

export const STANDARD_UNIVERSE_MATTER_CONSTANTS: Readonly<Record<string, unknown>> = Object.freeze({
  gravitationalConstantG: 6.6743e-11,
  planckConstantH: 6.62607015e-34,
  fineStructureAlpha: 0.00729735256,
  baryonicMatterRatio: 0.049,
  darkEnergyRatio: 0.683,
  qiSpiritDensityMultiplier: 1.0,
  gravityMultiplier: 1.0,
});

export const STANDARD_OVERVOID_COSMIC_RULES: Readonly<Record<string, unknown>> = Object.freeze({
  lawOfNonContradiction: true,
  excludedMiddle: true,
  realmSuppressionBase: 10,
  causalHierarchyOrder: 'bottom_up_1_to_6',
  transfiniteScalingEnabled: true,
  allowCustomUniversePhysicsOverrides: true,
  qiMultiplierBonus: 1.0,
});

export const OVERVOID_SECTOR_PRESETS: ReadonlyArray<{
  tier: OmniverseTierNumber;
  id: string;
  name: string;
  alias: 'The Overvoid' | 'Exonverse';
  logicSystem: string;
  cosmicHierarchyRules: Record<string, unknown>;
}> = [
  {
    tier: 1,
    id: 'EXO-T1-APEX',
    name: 'Exonverse Alpha-Ω: Transfinite Narrative & Acausal Meta-Domain',
    alias: 'Exonverse',
    logicSystem: 'Paraconsistent Transfinite Modal Logic (ℵ_Ω Hyper-Axiomatic)',
    cosmicHierarchyRules: {
      ...STANDARD_OVERVOID_COSMIC_RULES,
      lawOfNonContradiction: false,
      excludedMiddle: false,
      realmSuppressionBase: 100,
      qiMultiplierBonus: 5.0,
      narrativeRetconAuthority: 'enabled',
      dimensionalCeiling: 'Beyond-Dimensional Transfinite',
    },
  },
  {
    tier: 2,
    id: 'EXO-T2-HYPERSPACE',
    name: 'The Overvoid Beta-26D: Closed-Timelike-Curve & String-Brane Lattice',
    alias: 'The Overvoid',
    logicSystem: 'Quantum Superposition & 26D M-Theory Tensor Logic',
    cosmicHierarchyRules: {
      ...STANDARD_OVERVOID_COSMIC_RULES,
      realmSuppressionBase: 25,
      qiMultiplierBonus: 2.5,
      closedTimelikeCurvesAllowed: true,
      dimensionalCeiling: '11D–26D Hyperspace Grid',
    },
  },
  {
    tier: 3,
    id: 'EXO-T3-XIANXIA-DAO',
    name: 'Exonverse Gamma-Dao: 3,000 Great Daos & Platonic Pantheon Expanse',
    alias: 'Exonverse',
    logicSystem: 'Three-Thousand Great Daos Dialectical Karma & Realm Suppression Logic',
    cosmicHierarchyRules: {
      ...STANDARD_OVERVOID_COSMIC_RULES,
      realmSuppressionBase: 10,
      qiMultiplierBonus: 3.0,
      heavenlyTribulationKarmaLaw: 'strict_retribution',
      dimensionalCeiling: 'Platonic Immortal Astral Planes',
    },
  },
  {
    tier: 4,
    id: 'EXO-T4-RELATIVISTIC',
    name: 'The Overvoid Delta-Zenkai: Relativistic Stellar & Smart-Atom Sector',
    alias: 'The Overvoid',
    logicSystem: 'Relativistic Conservation & Exponential Biological Zenkai Logic',
    cosmicHierarchyRules: {
      ...STANDARD_OVERVOID_COSMIC_RULES,
      realmSuppressionBase: 10,
      qiMultiplierBonus: 1.75,
      stellarRadiationMetabolism: true,
      dimensionalCeiling: 'Multi-Universal Relativistic Continuum',
    },
  },
  {
    tier: 5,
    id: 'EXO-T5-SOLARA-PRIME',
    name: 'Exonverse Epsilon-Prime: Solara Citadel & Galactic Sovereign Sector',
    alias: 'Exonverse',
    logicSystem: 'Classical Aristotelian & Deterministic Fixed-Point Simulation Logic',
    cosmicHierarchyRules: {
      ...STANDARD_OVERVOID_COSMIC_RULES,
      realmSuppressionBase: 10,
      qiMultiplierBonus: 1.25,
      citadelSiegeCapTroops: '1000000000000000',
      dimensionalCeiling: '3+1D to 12D Sovereign Sector',
    },
  },
];

export const SOLARA_PRIME_UNIVERSE_ID = 'U-081.1-SOLARA-PRIME';
export const SOLARA_PRIME_OVERVOID_ID = 'OVERVOID-081';

/**
 * Helper to create an `InfiniteCollection<T>` wrapper for unbounded cosmic tiers (Tiers 1–4)
 * without pre-allocating infinite arrays in memory.
 */
export function createInfiniteCollection<T>(
  generatorSeed: string,
  loadedNodes: T[]
): InfiniteCollection<T> {
  return {
    totalCount: COSMIC_LIMITS.UNIVERSE_COUNT, // Infinity
    generatorSeed,
    loadedNodes,
  };
}

/**
 * Deterministically hashes a seed string + cursor index into a non-negative integer
 * for lazy procedural generation of infinite cosmic nodes.
 */
function deterministicSeedHash(seed: string, cursorIndex: number): number {
  const input = `${seed}::cursor=${cursorIndex}`;
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Checks whether an Overvoid matches a target ID (supporting both individual `OVERVOID-001..100`
 * IDs and sector group IDs like `EXO-T5-SOLARA-PRIME`).
 */
export function overvoidMatchesIdentifier(overvoid: Overvoid, targetId: string): boolean {
  if (overvoid.id === targetId) return true;
  if (overvoid.cosmicHierarchyRules?.sectorGroupId === targetId) return true;
  return false;
}

/**
 * Builds the canonical, strictly nested 6-tier cosmological tree where:
 * - Tier 6 (`WhitePageRoot`) is the singleton root (`id: 'THE_WHITE_PAGE'`, `tier: 6`, `isSingleton: true`, `alias: 'The House of Ideas'`, `creatorEmail: 'creatergame31@gmail.com'`, `oblivionState.exists: true`).
 * - Tier 5 (`Overvoid` / `Exonverse`) has a fixed bounded cardinality of exactly `100` (`index: 1..100`), each operating under distinct `logicSystem` and `cosmicHierarchyRules` and housing `omniverses: InfiniteCollection<Omniverse>`.
 * - Tier 4 (`Omniverse`) has `Infinity` cardinality and houses `megaverses: InfiniteCollection<Megaverse>`.
 * - Tier 3 (`Megaverse` / `Hyperverse`) has `Infinity` cardinality and houses `multiverses: InfiniteCollection<Multiverse>`.
 * - Tier 2 (`Multiverse`) has `Infinity` cardinality and houses `universes: InfiniteCollection<Universe>`.
 * - Tier 1 (`Universe`) has `Infinity` cardinality and defines leaf realities with independent `spacetimeConfig` and `matterConstants`.
 */
export function buildCanonicalWhitePageHierarchyTree(
  roster: OmniverseSpeciesNpcEntry[] = TOP_100_OMNIVERSE_SPECIES_NPCS
): WhitePageRoot {
  // Ensure we always construct the exact 100 bounded Overvoids (index 1..100)
  const sourceEntries =
    roster.length === COSMIC_LIMITS.OVERVOID_MAX_COUNT ? roster : TOP_100_OMNIVERSE_SPECIES_NPCS;

  const overvoids: Overvoid[] = sourceEntries
    .slice(0, COSMIC_LIMITS.OVERVOID_MAX_COUNT)
    .map((entry, idx) => {
      const overvoidIndex = idx + 1; // Strictly bounded: 1 to 100
      const padded = String(overvoidIndex).padStart(3, '0');
      const sector =
        OVERVOID_SECTOR_PRESETS.find((s) => s.tier === entry.tier) ?? OVERVOID_SECTOR_PRESETS[4];

      const temporalScopes: Array<'past' | 'present' | 'potential' | 'all'> = [
        'all',
        'present',
        'potential',
        'past',
      ];
      const temporalScope =
        entry.tier === 1 ? 'all' : temporalScopes[(overvoidIndex - 1) % temporalScopes.length];
      const megaverseAlias: 'Megaverse' | 'Hyperverse' =
        overvoidIndex % 2 === 1 ? 'Hyperverse' : 'Megaverse';
      const topologies: Array<'parallel' | 'series' | 'hybrid'> = ['parallel', 'series', 'hybrid'];
      const topology = topologies[(overvoidIndex - 1) % topologies.length];
      const overvoidAlias: 'The Overvoid' | 'Exonverse' =
        overvoidIndex % 2 === 1 ? 'Exonverse' : 'The Overvoid';

      const isHumanSolara = overvoidIndex === 81;
      const primaryUniverseId = isHumanSolara ? SOLARA_PRIME_UNIVERSE_ID : `U-${padded}.1`;

      const primaryUniverse: Universe = {
        id: primaryUniverseId,
        name: isHumanSolara
          ? 'Solara Citadel Prime Universe (Humanity & 10 Sovereign Species Core Reality)'
          : `Prime ${entry.speciesName} Universe U-${padded}.1 (${entry.originCanon})`,
        tier: 1,
        spacetimeConfig: {
          ...STANDARD_UNIVERSE_SPACETIME_CONFIG,
          spacetimeDimensions: entry.omniverse.dimensionalCardinality,
          infiniteCoordinate: entry.omniverse.infiniteCoordinate,
          originCanon: entry.originCanon,
          timeDilationFactor: entry.tier === 1 ? 10.0 : entry.tier === 2 ? 4.0 : 1.0,
        },
        matterConstants: {
          ...STANDARD_UNIVERSE_MATTER_CONSTANTS,
          sovereignCosmicLaw: entry.omniverse.sovereignCosmicLaw,
          speciesRank: entry.rank,
          qiSpiritDensityMultiplier:
            entry.tier === 1 ? 8.0 : entry.tier === 2 ? 4.0 : entry.tier === 3 ? 3.0 : 1.5,
          gravityMultiplier: overvoidIndex === 64 ? 35.0 : 1.0, // Rognarr hyper-gravity planet law
        },
      };

      const secondaryUniverse: Universe = {
        id: `U-${padded}.2`,
        name: `${entry.speciesName} Branching Mirror Continuum U-${padded}.2`,
        tier: 1,
        spacetimeConfig: {
          ...STANDARD_UNIVERSE_SPACETIME_CONFIG,
          spacetimeDimensions: entry.omniverse.dimensionalCardinality,
          branchTimelineIndex: 2,
          timeDilationFactor: 1.25,
        },
        matterConstants: {
          ...STANDARD_UNIVERSE_MATTER_CONSTANTS,
          sovereignCosmicLaw: entry.omniverse.sovereignCosmicLaw,
          qiSpiritDensityMultiplier: 1.25,
          mirrorPolarity: 'inverted_antimatter_parity',
        },
      };

      const primaryMultiverse: Multiverse = {
        id: `MV-${padded}`,
        name: `${entry.speciesName} ${topology.toUpperCase()} Multiverse MV-${padded}`,
        tier: 2,
        topology,
        universes: createInfiniteCollection(`SEED-MV-${padded}-UNIVERSE`, [
          primaryUniverse,
          secondaryUniverse,
        ]),
      };

      const primaryMegaverse: Megaverse = {
        id: `HV-${padded}`,
        name: `${entry.speciesName} ${megaverseAlias} Cluster HV-${padded}`,
        tier: 3,
        alias: megaverseAlias,
        multiverses: createInfiniteCollection(`SEED-HV-${padded}-MULTIVERSE`, [primaryMultiverse]),
      };

      const primaryOmniverse: Omniverse = {
        id: entry.omniverse.omniverseId,
        name: entry.omniverse.omniverseName,
        tier: 4,
        temporalScope,
        megaverses: createInfiniteCollection(`SEED-${entry.omniverse.omniverseId}-MEGAVERSE`, [
          primaryMegaverse,
        ]),
      };

      const overvoidId = `OVERVOID-${padded}`;

      return {
        id: overvoidId,
        index: overvoidIndex,
        name: `${overvoidAlias} #${padded}: ${entry.speciesName} Meta-Continuum (${entry.originCanon})`,
        tier: 5,
        alias: overvoidAlias,
        logicSystem: `${sector.logicSystem} · ${entry.omniverse.sovereignCosmicLaw}`,
        cosmicHierarchyRules: {
          ...sector.cosmicHierarchyRules,
          sectorGroupId: sector.id,
          sectorGroupName: sector.name,
          overvoidIndex,
          speciesRank: entry.rank,
          speciesName: entry.speciesName,
        },
        omniverses: createInfiniteCollection(`SEED-${overvoidId}-OMNIVERSE`, [primaryOmniverse]),
      };
    });

  return {
    id: 'THE_WHITE_PAGE',
    tier: 6,
    isSingleton: true,
    alias: 'The House of Ideas',
    creatorEmail: PRIMARY_ADMIN_EMAIL,
    includesOblivion: true,
    oblivionState: {
      id: 'OBLIVION_NOTHINGNESS',
      name: 'Absolute Nothingness (Oblivion / Pre-Existential Void)',
      spawnedFrom: 'THE_WHITE_PAGE',
      entropyVoidRatio: 0.12,
      active: true,
      exists: true,
      description: 'Absolute nothingness originating from The White Page',
    },
    overvoids,
    exonverses: overvoids,
  };
}

// Singleton Root State for Tier 6 (`WhitePageRoot`)
let whitePageSingletonInstance: WhitePageRoot | null = null;

/**
 * Rule 1: Singleton Enforcement (Tier 6).
 * Returns the single Tier 6 `WhitePageRoot` instance (`COSMIC_LIMITS.WHITE_PAGE_COUNT === 1`)
 * tagged with `creatergame31@gmail.com` and housing both `Oblivion` and the 100 bounded `Overvoid`s.
 */
export function getWhitePageSingletonRoot(): WhitePageRoot {
  if (!whitePageSingletonInstance) {
    whitePageSingletonInstance = buildCanonicalWhitePageHierarchyTree();
  }
  return whitePageSingletonInstance;
}

/**
 * Updates the Tier 6 `WhitePageRoot` singleton state after strictly validating:
 * - Rule 1: Tier 6 Singleton invariants (`id: 'THE_WHITE_PAGE'`, `tier: 6`, `isSingleton: true`, `creatorEmail: 'creatergame31@gmail.com'`, `oblivionState.exists: true`).
 * - Rule 2: Bounded Tier 5 Overvoid count (`overvoids.length === COSMIC_LIMITS.OVERVOID_MAX_COUNT` = 100).
 */
export function setWhitePageSingletonRoot(nextRoot: WhitePageRoot): WhitePageRoot {
  const overvoidList = nextRoot.overvoids ?? nextRoot.exonverses ?? [];
  if (
    nextRoot.id !== 'THE_WHITE_PAGE' ||
    nextRoot.tier !== 6 ||
    nextRoot.isSingleton !== true ||
    nextRoot.alias !== 'The House of Ideas' ||
    nextRoot.creatorEmail !== PRIMARY_ADMIN_EMAIL ||
    nextRoot.oblivionState?.exists !== true
  ) {
    throw new Error(
      `Invalid WhitePageRoot singleton invariant: Tier 6 root must remain a singleton THE_WHITE_PAGE ("The House of Ideas") authored by ${PRIMARY_ADMIN_EMAIL} with oblivionState.exists: true.`
    );
  }
  if (overvoidList.length !== COSMIC_LIMITS.OVERVOID_MAX_COUNT) {
    throw new Error(
      `Invalid Tier 5 Overvoid cardinality: expected exactly ${COSMIC_LIMITS.OVERVOID_MAX_COUNT} Overvoids, got ${overvoidList.length}.`
    );
  }
  whitePageSingletonInstance = {
    ...nextRoot,
    overvoids: overvoidList,
    exonverses: overvoidList,
  };
  return whitePageSingletonInstance;
}

/**
 * Resets the Tier 6 `WhitePageRoot` singleton back to the canonical 100-Overvoid / ∞-Hierarchy tree.
 */
export function resetWhitePageSingletonRoot(
  roster: OmniverseSpeciesNpcEntry[] = TOP_100_OMNIVERSE_SPECIES_NPCS
): WhitePageRoot {
  whitePageSingletonInstance = buildCanonicalWhitePageHierarchyTree(roster);
  return whitePageSingletonInstance;
}

/**
 * Rule 2: Bounded Array Enforcement (Tier 5).
 * Enforces a hard validation limit of `100` (`COSMIC_LIMITS.OVERVOID_MAX_COUNT`) on `Overvoid` instances.
 * Rejects any creation request that would exceed 100 Overvoids or use an out-of-bounds index.
 */
export function attemptCreateOvervoid(params: {
  root?: WhitePageRoot;
  candidateOvervoid: Partial<Overvoid>;
}): {
  allowed: boolean;
  reason: string;
  maxAllowed: typeof COSMIC_LIMITS.OVERVOID_MAX_COUNT;
  currentCount: number;
  root: WhitePageRoot;
} {
  const baseRoot = params.root ?? getWhitePageSingletonRoot();
  const currentOvervoids = baseRoot.overvoids ?? baseRoot.exonverses ?? [];

  if (currentOvervoids.length >= COSMIC_LIMITS.OVERVOID_MAX_COUNT) {
    return {
      allowed: false,
      reason: `Rejected: Tier 5 Overvoid / Exonverse cardinality is strictly bounded at COSMIC_LIMITS.OVERVOID_MAX_COUNT (${COSMIC_LIMITS.OVERVOID_MAX_COUNT}). All 100 Overvoid slots (index 1..100) are already allocated under THE_WHITE_PAGE.`,
      maxAllowed: COSMIC_LIMITS.OVERVOID_MAX_COUNT,
      currentCount: currentOvervoids.length,
      root: baseRoot,
    };
  }

  const nextIndex = params.candidateOvervoid.index ?? currentOvervoids.length + 1;
  if (nextIndex < 1 || nextIndex > COSMIC_LIMITS.OVERVOID_MAX_COUNT) {
    return {
      allowed: false,
      reason: `Rejected: Tier 5 Overvoid index must be between 1 and ${COSMIC_LIMITS.OVERVOID_MAX_COUNT}, got ${nextIndex}.`,
      maxAllowed: COSMIC_LIMITS.OVERVOID_MAX_COUNT,
      currentCount: currentOvervoids.length,
      root: baseRoot,
    };
  }

  const padded = String(nextIndex).padStart(3, '0');
  const newOvervoid: Overvoid = {
    id: params.candidateOvervoid.id ?? `OVERVOID-${padded}`,
    index: nextIndex,
    name: params.candidateOvervoid.name ?? `Overvoid #${padded}`,
    tier: 5,
    alias: params.candidateOvervoid.alias ?? 'The Overvoid',
    logicSystem: params.candidateOvervoid.logicSystem ?? 'Paraconsistent Transfinite Modal Logic',
    cosmicHierarchyRules: {
      ...STANDARD_OVERVOID_COSMIC_RULES,
      ...(params.candidateOvervoid.cosmicHierarchyRules ?? {}),
    },
    omniverses:
      params.candidateOvervoid.omniverses ??
      createInfiniteCollection(`SEED-OVERVOID-${padded}-OMNIVERSE`, []),
  };

  const nextOvervoids = [...currentOvervoids, newOvervoid];
  const nextRoot: WhitePageRoot = {
    ...baseRoot,
    overvoids: nextOvervoids,
    exonverses: nextOvervoids,
  };

  return {
    allowed: true,
    reason: `Created Tier 5 Overvoid ${newOvervoid.id} (index ${nextIndex}/${COSMIC_LIMITS.OVERVOID_MAX_COUNT}).`,
    maxAllowed: COSMIC_LIMITS.OVERVOID_MAX_COUNT,
    currentCount: nextOvervoids.length,
    root: nextRoot,
  };
}

/**
 * Rule 3: Infinite Tier Handling (Tiers 1–4).
 * Lazily generates and appends a bounded page (`pageSize`, default 1, max 10 per call)
 * of procedural nodes into an `InfiniteCollection` at Tier 4 (`Omniverse`), Tier 3 (`Megaverse`),
 * Tier 2 (`Multiverse`), or Tier 1 (`Universe`) using deterministic seeds — never running
 * unbounded `while(true)` loops.
 */
export function lazilyGenerateInfiniteTierSlice(params: {
  root?: WhitePageRoot;
  parentTier: 5 | 4 | 3 | 2;
  parentId: string;
  pageSize?: number;
  syncSingleton?: boolean;
}): WhitePageRoot {
  const baseRoot = params.root ?? getWhitePageSingletonRoot();
  const safePageSize = Math.max(1, Math.min(10, Math.floor(params.pageSize ?? 1)));

  const nextOvervoids = baseRoot.overvoids.map((overvoid) => {
    // Lazily generate new Tier 4 Omniverses inside a Tier 5 Overvoid
    if (params.parentTier === 5 && overvoidMatchesIdentifier(overvoid, params.parentId)) {
      const existingOmnis = overvoid.omniverses.loadedNodes;
      const newOmnis: Omniverse[] = [];
      for (let i = 0; i < safePageSize; i++) {
        const cursor = existingOmnis.length + i + 1;
        const hash = deterministicSeedHash(overvoid.omniverses.generatorSeed, cursor);
        const scopes: Array<'past' | 'present' | 'potential' | 'all'> = [
          'all',
          'present',
          'potential',
          'past',
        ];
        const scope = scopes[hash % scopes.length];
        const omniId = `OMNI-${String(overvoid.index).padStart(3, '0')}-∞${cursor}`;
        const mgId = `HV-${String(overvoid.index).padStart(3, '0')}-∞${cursor}`;
        const mvId = `MV-${String(overvoid.index).padStart(3, '0')}-∞${cursor}`;
        const uId = `U-${String(overvoid.index).padStart(3, '0')}.∞${cursor}.1`;

        const lazyUniverse: Universe = {
          id: uId,
          name: `Procedural Continuum ${uId} (Seed #${(hash % 9999) + 1000})`,
          tier: 1,
          spacetimeConfig: {
            ...STANDARD_UNIVERSE_SPACETIME_CONFIG,
            proceduralCursor: cursor,
            timeDilationFactor: Number((1 + (hash % 40) / 10).toFixed(2)),
          },
          matterConstants: {
            ...STANDARD_UNIVERSE_MATTER_CONSTANTS,
            qiSpiritDensityMultiplier: Number((1.2 + (hash % 50) / 10).toFixed(2)),
            gravityMultiplier: Number((0.8 + (hash % 30) / 10).toFixed(2)),
          },
        };

        const lazyMultiverse: Multiverse = {
          id: mvId,
          name: `Procedural Multiverse ${mvId}`,
          tier: 2,
          topology: hash % 2 === 0 ? 'parallel' : 'hybrid',
          universes: createInfiniteCollection(`SEED-${mvId}-UNIVERSE`, [lazyUniverse]),
        };

        const lazyMegaverse: Megaverse = {
          id: mgId,
          name: `Procedural Hyperverse ${mgId}`,
          tier: 3,
          alias: hash % 2 === 0 ? 'Hyperverse' : 'Megaverse',
          multiverses: createInfiniteCollection(`SEED-${mgId}-MULTIVERSE`, [lazyMultiverse]),
        };

        newOmnis.push({
          id: omniId,
          name: `Transfinite Omniverse ${omniId} (Overvoid #${overvoid.index} Slice #${cursor})`,
          tier: 4,
          temporalScope: scope,
          megaverses: createInfiniteCollection(`SEED-${omniId}-MEGAVERSE`, [lazyMegaverse]),
        });
      }

      return {
        ...overvoid,
        omniverses: {
          ...overvoid.omniverses,
          loadedNodes: [...existingOmnis, ...newOmnis],
        },
      };
    }

    // Traverse into Omniverses for parentTier 4, 3, or 2
    const nextOmniverses = overvoid.omniverses.loadedNodes.map((omniverse) => {
      if (params.parentTier === 4 && omniverse.id === params.parentId) {
        const existingMgs = omniverse.megaverses.loadedNodes;
        const newMgs: Megaverse[] = [];
        for (let i = 0; i < safePageSize; i++) {
          const cursor = existingMgs.length + i + 1;
          const hash = deterministicSeedHash(omniverse.megaverses.generatorSeed, cursor);
          const mgId = `${omniverse.id}-HV-∞${cursor}`;
          const mvId = `${omniverse.id}-MV-∞${cursor}`;
          const uId = `${omniverse.id}-U-∞${cursor}.1`;
          const alias: 'Megaverse' | 'Hyperverse' = hash % 2 === 0 ? 'Hyperverse' : 'Megaverse';

          const lazyUniv: Universe = {
            id: uId,
            name: `Procedural Universe ${uId}`,
            tier: 1,
            spacetimeConfig: {
              ...STANDARD_UNIVERSE_SPACETIME_CONFIG,
              timeDilationFactor: Number((1 + (hash % 30) / 10).toFixed(2)),
            },
            matterConstants: {
              ...STANDARD_UNIVERSE_MATTER_CONSTANTS,
              qiSpiritDensityMultiplier: Number((1.5 + (hash % 40) / 10).toFixed(2)),
            },
          };

          const lazyMv: Multiverse = {
            id: mvId,
            name: `Procedural Multiverse ${mvId}`,
            tier: 2,
            topology: 'parallel',
            universes: createInfiniteCollection(`SEED-${mvId}-UNIVERSE`, [lazyUniv]),
          };

          newMgs.push({
            id: mgId,
            name: `Procedural ${alias} ${mgId} (Slice #${cursor})`,
            tier: 3,
            alias,
            multiverses: createInfiniteCollection(`SEED-${mgId}-MULTIVERSE`, [lazyMv]),
          });
        }

        return {
          ...omniverse,
          megaverses: {
            ...omniverse.megaverses,
            loadedNodes: [...existingMgs, ...newMgs],
          },
        };
      }

      const nextMegaverses = omniverse.megaverses.loadedNodes.map((megaverse) => {
        if (params.parentTier === 3 && megaverse.id === params.parentId) {
          const existingMvs = megaverse.multiverses.loadedNodes;
          const newMvs: Multiverse[] = [];
          for (let i = 0; i < safePageSize; i++) {
            const cursor = existingMvs.length + i + 1;
            const hash = deterministicSeedHash(megaverse.multiverses.generatorSeed, cursor);
            const mvId = `${megaverse.id}-MV-∞${cursor}`;
            const uId = `${megaverse.id}-U-∞${cursor}.1`;
            const topologies: Array<'parallel' | 'series' | 'hybrid'> = [
              'parallel',
              'series',
              'hybrid',
            ];

            const lazyUniv: Universe = {
              id: uId,
              name: `Procedural Universe ${uId}`,
              tier: 1,
              spacetimeConfig: {
                ...STANDARD_UNIVERSE_SPACETIME_CONFIG,
                timeDilationFactor: Number((1 + (hash % 25) / 10).toFixed(2)),
              },
              matterConstants: {
                ...STANDARD_UNIVERSE_MATTER_CONSTANTS,
                qiSpiritDensityMultiplier: Number((1.5 + (hash % 35) / 10).toFixed(2)),
              },
            };

            newMvs.push({
              id: mvId,
              name: `Procedural Multiverse ${mvId} (Slice #${cursor})`,
              tier: 2,
              topology: topologies[hash % topologies.length],
              universes: createInfiniteCollection(`SEED-${mvId}-UNIVERSE`, [lazyUniv]),
            });
          }

          return {
            ...megaverse,
            multiverses: {
              ...megaverse.multiverses,
              loadedNodes: [...existingMvs, ...newMvs],
            },
          };
        }

        const nextMultiverses = megaverse.multiverses.loadedNodes.map((multiverse) => {
          if (params.parentTier !== 2 || multiverse.id !== params.parentId) {
            return multiverse;
          }
          const existingUnivs = multiverse.universes.loadedNodes;
          const newUnivs: Universe[] = [];
          for (let i = 0; i < safePageSize; i++) {
            const cursor = existingUnivs.length + i + 1;
            const hash = deterministicSeedHash(multiverse.universes.generatorSeed, cursor);
            const uId = `${multiverse.id}-U-∞${cursor}`;
            newUnivs.push({
              id: uId,
              name: `Procedural Continuum ${uId} (Lazy Slice #${cursor})`,
              tier: 1,
              spacetimeConfig: {
                ...STANDARD_UNIVERSE_SPACETIME_CONFIG,
                proceduralSeed: multiverse.universes.generatorSeed,
                cursorIndex: cursor,
                timeDilationFactor: Number((1 + (hash % 50) / 10).toFixed(2)),
              },
              matterConstants: {
                ...STANDARD_UNIVERSE_MATTER_CONSTANTS,
                qiSpiritDensityMultiplier: Number((1.25 + (hash % 60) / 10).toFixed(2)),
                gravityMultiplier: Number((0.75 + (hash % 40) / 10).toFixed(2)),
              },
            });
          }

          return {
            ...multiverse,
            universes: {
              ...multiverse.universes,
              loadedNodes: [...existingUnivs, ...newUnivs],
            },
          };
        });

        return {
          ...megaverse,
          multiverses: {
            ...megaverse.multiverses,
            loadedNodes: nextMultiverses,
          },
        };
      });

      return {
        ...omniverse,
        megaverses: {
          ...omniverse.megaverses,
          loadedNodes: nextMegaverses,
        },
      };
    });

    return {
      ...overvoid,
      omniverses: {
        ...overvoid.omniverses,
        loadedNodes: nextOmniverses,
      },
    };
  });

  const nextRoot: WhitePageRoot = {
    ...baseRoot,
    overvoids: nextOvervoids,
    exonverses: nextOvervoids,
  };

  if (params.syncSingleton !== false) {
    setWhitePageSingletonRoot(nextRoot);
  }
  return nextRoot;
}

export interface CosmologicalTreeValidationSummary {
  valid: boolean;
  rootId: string;
  rootAlias: string;
  creatorEmail: string;
  includesOblivion: boolean;
  oblivionSpawnedFromWhitePage: boolean;
  cardinalities: {
    tier6WhitePageRoot: typeof COSMIC_LIMITS.WHITE_PAGE_COUNT;
    tier5Overvoids: typeof COSMIC_LIMITS.OVERVOID_MAX_COUNT;
    tier4Omniverses: typeof COSMIC_LIMITS.OMNIVERSE_COUNT;
    tier3Megaverses: typeof COSMIC_LIMITS.MEGAVERSE_COUNT;
    tier2Multiverses: typeof COSMIC_LIMITS.MULTIVERSE_COUNT;
    tier1Universes: typeof COSMIC_LIMITS.UNIVERSE_COUNT;
  };
  tierCounts: {
    tier6WhitePageRoot: number;
    tier5Overvoids: number;
    tier4Omniverses: number;
    tier3Megaverses: number;
    tier2Multiverses: number;
    tier1Universes: number;
  };
  violations: string[];
}

/**
 * Enforces Rules 1, 2, and 3:
 * 1. Singleton Enforcement (Tier 6): `WhitePageRoot` is a singleton (`id: 'THE_WHITE_PAGE'`, `tier: 6`, `isSingleton: true`, `creatorEmail: 'creatergame31@gmail.com'`, `oblivionState.exists: true`).
 * 2. Bounded Array Enforcement (Tier 5): `overvoids.length === 100` (`COSMIC_LIMITS.OVERVOID_MAX_COUNT`), `index: 1..100`.
 * 3. Infinite Tier Handling (Tiers 1–4): `InfiniteCollection<T>` with `totalCount === Infinity`, deterministic `generatorSeed`, and `loadedNodes`.
 */
export function validateCosmologicalTreeHierarchy(
  root: WhitePageRoot = getWhitePageSingletonRoot()
): CosmologicalTreeValidationSummary {
  const violations: string[] = [];

  if (root.id !== 'THE_WHITE_PAGE') {
    violations.push(`Tier 6 root id must be 'THE_WHITE_PAGE', got '${String(root.id)}'.`);
  }
  if (root.tier !== 6) {
    violations.push(`Tier 6 root tier must be 6, got '${String(root.tier)}'.`);
  }
  if (root.isSingleton !== true) {
    violations.push('Tier 6 root must enforce isSingleton === true.');
  }
  if (root.alias !== 'The House of Ideas') {
    violations.push(`Tier 6 root alias must be 'The House of Ideas', got '${String(root.alias)}'.`);
  }
  if (root.creatorEmail !== PRIMARY_ADMIN_EMAIL) {
    violations.push(
      `Tier 6 creatorEmail must be '${PRIMARY_ADMIN_EMAIL}', got '${String(root.creatorEmail)}'.`
    );
  }
  if (root.oblivionState?.exists !== true) {
    violations.push('Tier 6 root must have oblivionState.exists === true.');
  }

  const oblivionSpawnedFromWhitePage =
    root.oblivionState?.exists === true &&
    root.oblivionState.description === 'Absolute nothingness originating from The White Page';
  if (!oblivionSpawnedFromWhitePage) {
    violations.push(
      "Oblivion domain must originate from THE_WHITE_PAGE with description 'Absolute nothingness originating from The White Page'."
    );
  }

  const overvoidList = root.overvoids ?? root.exonverses ?? [];
  if (!Array.isArray(overvoidList) || overvoidList.length !== COSMIC_LIMITS.OVERVOID_MAX_COUNT) {
    violations.push(
      `Tier 5 Overvoid array length must equal exactly ${COSMIC_LIMITS.OVERVOID_MAX_COUNT}, got ${overvoidList?.length ?? 0}.`
    );
  }

  let tier5Overvoids = 0;
  let tier4Omniverses = 0;
  let tier3Megaverses = 0;
  let tier2Multiverses = 0;
  let tier1Universes = 0;

  for (let i = 0; i < overvoidList.length; i++) {
    const overvoid = overvoidList[i];
    tier5Overvoids += 1;
    if (overvoid.tier !== 5) {
      violations.push(`Overvoid ${overvoid.id} must have tier === 5.`);
    }
    if (overvoid.index < 1 || overvoid.index > COSMIC_LIMITS.OVERVOID_MAX_COUNT) {
      violations.push(
        `Overvoid ${overvoid.id} index ${overvoid.index} is outside bounded range 1..${COSMIC_LIMITS.OVERVOID_MAX_COUNT}.`
      );
    }
    if (overvoid.alias !== 'The Overvoid' && overvoid.alias !== 'Exonverse') {
      violations.push(`Invalid Tier 5 Overvoid alias on ${overvoid.id}: ${String(overvoid.alias)}`);
    }
    if (!overvoid.logicSystem || overvoid.logicSystem.trim().length === 0) {
      violations.push(`Tier 5 Overvoid ${overvoid.id} is missing logicSystem.`);
    }
    if (
      !overvoid.omniverses ||
      overvoid.omniverses.totalCount !== Infinity ||
      !overvoid.omniverses.generatorSeed ||
      !Array.isArray(overvoid.omniverses.loadedNodes) ||
      overvoid.omniverses.loadedNodes.length === 0
    ) {
      violations.push(
        `Tier 5 Overvoid ${overvoid.id} must have an InfiniteCollection<Omniverse> with totalCount: Infinity and loadedNodes.`
      );
      continue;
    }

    for (const omniverse of overvoid.omniverses.loadedNodes) {
      tier4Omniverses += 1;
      if (omniverse.tier !== 4) {
        violations.push(`Tier 4 Omniverse ${omniverse.id} must have tier === 4.`);
      }
      if (!['past', 'present', 'potential', 'all'].includes(omniverse.temporalScope)) {
        violations.push(
          `Invalid Tier 4 Omniverse temporalScope on ${omniverse.id}: ${String(omniverse.temporalScope)}`
        );
      }
      if (
        !omniverse.megaverses ||
        omniverse.megaverses.totalCount !== Infinity ||
        !omniverse.megaverses.generatorSeed ||
        !Array.isArray(omniverse.megaverses.loadedNodes) ||
        omniverse.megaverses.loadedNodes.length === 0
      ) {
        violations.push(
          `Tier 4 Omniverse ${omniverse.id} must have an InfiniteCollection<Megaverse> with totalCount: Infinity.`
        );
        continue;
      }

      for (const megaverse of omniverse.megaverses.loadedNodes) {
        tier3Megaverses += 1;
        if (megaverse.tier !== 3) {
          violations.push(`Tier 3 Megaverse ${megaverse.id} must have tier === 3.`);
        }
        if (megaverse.alias !== 'Megaverse' && megaverse.alias !== 'Hyperverse') {
          violations.push(
            `Invalid Tier 3 Megaverse alias on ${megaverse.id}: ${String(megaverse.alias)}`
          );
        }
        if (
          !megaverse.multiverses ||
          megaverse.multiverses.totalCount !== Infinity ||
          !megaverse.multiverses.generatorSeed ||
          !Array.isArray(megaverse.multiverses.loadedNodes) ||
          megaverse.multiverses.loadedNodes.length === 0
        ) {
          violations.push(
            `Tier 3 Megaverse ${megaverse.id} must have an InfiniteCollection<Multiverse> with totalCount: Infinity.`
          );
          continue;
        }

        for (const multiverse of megaverse.multiverses.loadedNodes) {
          tier2Multiverses += 1;
          if (multiverse.tier !== 2) {
            violations.push(`Tier 2 Multiverse ${multiverse.id} must have tier === 2.`);
          }
          if (!['parallel', 'series', 'hybrid'].includes(multiverse.topology)) {
            violations.push(
              `Invalid Tier 2 Multiverse topology on ${multiverse.id}: ${String(multiverse.topology)}`
            );
          }
          if (
            !multiverse.universes ||
            multiverse.universes.totalCount !== Infinity ||
            !multiverse.universes.generatorSeed ||
            !Array.isArray(multiverse.universes.loadedNodes) ||
            multiverse.universes.loadedNodes.length === 0
          ) {
            violations.push(
              `Tier 2 Multiverse ${multiverse.id} must have an InfiniteCollection<Universe> with totalCount: Infinity.`
            );
            continue;
          }

          for (const universe of multiverse.universes.loadedNodes) {
            tier1Universes += 1;
            if (universe.tier !== 1) {
              violations.push(`Tier 1 Universe ${universe.id} must have tier === 1.`);
            }
            if (!universe.id || !universe.name) {
              violations.push(`Tier 1 Universe under ${multiverse.id} is missing id or name.`);
            }
            if (!universe.spacetimeConfig || typeof universe.spacetimeConfig !== 'object') {
              violations.push(`Tier 1 Universe ${universe.id} is missing spacetimeConfig.`);
            }
            if (!universe.matterConstants || typeof universe.matterConstants !== 'object') {
              violations.push(`Tier 1 Universe ${universe.id} is missing matterConstants.`);
            }
          }
        }
      }
    }
  }

  return {
    valid: violations.length === 0,
    rootId: root.id,
    rootAlias: root.alias,
    creatorEmail: root.creatorEmail,
    includesOblivion: root.oblivionState?.exists === true,
    oblivionSpawnedFromWhitePage,
    cardinalities: {
      tier6WhitePageRoot: COSMIC_LIMITS.WHITE_PAGE_COUNT,
      tier5Overvoids: COSMIC_LIMITS.OVERVOID_MAX_COUNT,
      tier4Omniverses: COSMIC_LIMITS.OMNIVERSE_COUNT,
      tier3Megaverses: COSMIC_LIMITS.MEGAVERSE_COUNT,
      tier2Multiverses: COSMIC_LIMITS.MULTIVERSE_COUNT,
      tier1Universes: COSMIC_LIMITS.UNIVERSE_COUNT,
    },
    tierCounts: {
      tier6WhitePageRoot: COSMIC_LIMITS.WHITE_PAGE_COUNT,
      tier5Overvoids,
      tier4Omniverses,
      tier3Megaverses,
      tier2Multiverses,
      tier1Universes,
    },
    violations,
  };
}

export interface EntityCosmologicalPath {
  found: boolean;
  tier6WhitePage: {
    id: 'THE_WHITE_PAGE';
    tier: 6;
    isSingleton: true;
    alias: 'The House of Ideas';
    creatorEmail: 'creatergame31@gmail.com';
    includesOblivion: true;
  };
  tier5Overvoid: Overvoid;
  tier4Omniverse: Omniverse;
  tier3Megaverse: Megaverse;
  tier2Multiverse: Multiverse;
  tier1Universe: Universe;
  breadcrumbIdentifiers: [string, string, string, string, string, string];
  breadcrumbNames: [string, string, string, string, string, string];
}

/**
 * Resolves the strict 6-tier parent-child path from Tier 6 (`THE_WHITE_PAGE`)
 * down to Tier 1 (`Universe`) for any Universe ID (defaults to `SOLARA_PRIME_UNIVERSE_ID`).
 */
export function resolveEntityCosmologicalPath(
  root: WhitePageRoot = getWhitePageSingletonRoot(),
  universeId: string = SOLARA_PRIME_UNIVERSE_ID
): EntityCosmologicalPath {
  const overvoidList = root.overvoids ?? root.exonverses ?? [];
  for (const overvoid of overvoidList) {
    for (const omniverse of overvoid.omniverses.loadedNodes) {
      for (const megaverse of omniverse.megaverses.loadedNodes) {
        for (const multiverse of megaverse.multiverses.loadedNodes) {
          for (const universe of multiverse.universes.loadedNodes) {
            if (universe.id === universeId) {
              return {
                found: true,
                tier6WhitePage: {
                  id: root.id,
                  tier: 6,
                  isSingleton: true,
                  alias: root.alias,
                  creatorEmail: root.creatorEmail,
                  includesOblivion: true,
                },
                tier5Overvoid: overvoid,
                tier4Omniverse: omniverse,
                tier3Megaverse: megaverse,
                tier2Multiverse: multiverse,
                tier1Universe: universe,
                breadcrumbIdentifiers: [
                  root.id,
                  overvoid.id,
                  omniverse.id,
                  megaverse.id,
                  multiverse.id,
                  universe.id,
                ],
                breadcrumbNames: [
                  `${root.id} (${root.alias})`,
                  `${overvoid.name} [${overvoid.alias} #${overvoid.index}/100]`,
                  `${omniverse.name} [Scope: ${omniverse.temporalScope} · ∞]`,
                  `${megaverse.name} [${megaverse.alias} · ∞]`,
                  `${multiverse.name} [Topology: ${multiverse.topology} · ∞]`,
                  universe.name,
                ],
              };
            }
          }
        }
      }
    }
  }

  // Fallback to the first loaded leaf universe in the tree if custom ID not found
  const fallbackOvervoid = overvoidList[0];
  const fallbackOmniverse = fallbackOvervoid.omniverses.loadedNodes[0];
  const fallbackMegaverse = fallbackOmniverse.megaverses.loadedNodes[0];
  const fallbackMultiverse = fallbackMegaverse.multiverses.loadedNodes[0];
  const fallbackUniverse = fallbackMultiverse.universes.loadedNodes[0];

  return {
    found: false,
    tier6WhitePage: {
      id: root.id,
      tier: 6,
      isSingleton: true,
      alias: root.alias,
      creatorEmail: root.creatorEmail,
      includesOblivion: true,
    },
    tier5Overvoid: fallbackOvervoid,
    tier4Omniverse: fallbackOmniverse,
    tier3Megaverse: fallbackMegaverse,
    tier2Multiverse: fallbackMultiverse,
    tier1Universe: fallbackUniverse,
    breadcrumbIdentifiers: [
      root.id,
      fallbackOvervoid.id,
      fallbackOmniverse.id,
      fallbackMegaverse.id,
      fallbackMultiverse.id,
      fallbackUniverse.id,
    ],
    breadcrumbNames: [
      `${root.id} (${root.alias})`,
      `${fallbackOvervoid.name} [${fallbackOvervoid.alias} #${fallbackOvervoid.index}/100]`,
      `${fallbackOmniverse.name} [Scope: ${fallbackOmniverse.temporalScope} · ∞]`,
      `${fallbackMegaverse.name} [${fallbackMegaverse.alias} · ∞]`,
      `${fallbackMultiverse.name} [Topology: ${fallbackMultiverse.topology} · ∞]`,
      fallbackUniverse.name,
    ],
  };
}

export interface EffectiveCosmologicalPhysicsProfile {
  universeId: string;
  universeName: string;
  overvoidId: string;
  overvoidIndex: number;
  overvoidAlias: 'The Overvoid' | 'Exonverse';
  effectiveLogicSystem: string;
  effectiveCosmicHierarchyRules: Record<string, unknown>;
  effectiveSpacetimeConfig: Record<string, unknown>;
  effectiveMatterConstants: Record<string, unknown>;
  // Resolved numeric gameplay/physics parameters after Tier 5 + Tier 1 overrides
  effectiveSpeedOfLightMps: number;
  effectiveTimeDilationFactor: number;
  effectiveGravityMultiplier: number;
  effectiveQiMultiplier: number;
  effectiveRealmSuppressionBase: number;
  tier5CustomOverrideKeys: string[];
  tier1CustomOverrideKeys: string[];
}

/**
 * Evaluates effective physics and logic for a Tier 1 `Universe` by cascading:
 *   1. Standard Baseline Physics & Logic (`STANDARD_UNIVERSE_*` & `STANDARD_OVERVOID_COSMIC_RULES`)
 *   2. Tier 5 (`Overvoid` / `Exonverse`) custom `logicSystem` & `cosmicHierarchyRules` overrides
 *   3. Tier 1 (`Universe`) custom `spacetimeConfig` & `matterConstants` overrides
 */
export function evaluateEffectiveUniversePhysicsAndLogic(
  root: WhitePageRoot = getWhitePageSingletonRoot(),
  universeId: string = SOLARA_PRIME_UNIVERSE_ID
): EffectiveCosmologicalPhysicsProfile {
  const path = resolveEntityCosmologicalPath(root, universeId);
  const { tier5Overvoid, tier1Universe } = path;

  const effectiveCosmicHierarchyRules: Record<string, unknown> = {
    ...STANDARD_OVERVOID_COSMIC_RULES,
    ...tier5Overvoid.cosmicHierarchyRules,
  };

  // Tier 5 Overvoid rules can also inject baseline spacetime/matter overrides before Tier 1 leaf overrides
  const overvoidSpacetimeOverrides =
    typeof tier5Overvoid.cosmicHierarchyRules.spacetimeOverrides === 'object' &&
    tier5Overvoid.cosmicHierarchyRules.spacetimeOverrides !== null
      ? (tier5Overvoid.cosmicHierarchyRules.spacetimeOverrides as Record<string, unknown>)
      : {};
  const overvoidMatterOverrides =
    typeof tier5Overvoid.cosmicHierarchyRules.matterOverrides === 'object' &&
    tier5Overvoid.cosmicHierarchyRules.matterOverrides !== null
      ? (tier5Overvoid.cosmicHierarchyRules.matterOverrides as Record<string, unknown>)
      : {};

  const customTier1Spacetime = Object.fromEntries(
    Object.entries(tier1Universe.spacetimeConfig).filter(
      ([k, v]) => v !== STANDARD_UNIVERSE_SPACETIME_CONFIG[k]
    )
  );
  const customTier1Matter = Object.fromEntries(
    Object.entries(tier1Universe.matterConstants).filter(
      ([k, v]) => v !== STANDARD_UNIVERSE_MATTER_CONSTANTS[k]
    )
  );

  const effectiveSpacetimeConfig: Record<string, unknown> = {
    ...STANDARD_UNIVERSE_SPACETIME_CONFIG,
    ...tier1Universe.spacetimeConfig,
    ...overvoidSpacetimeOverrides,
    ...customTier1Spacetime,
  };

  const effectiveMatterConstants: Record<string, unknown> = {
    ...STANDARD_UNIVERSE_MATTER_CONSTANTS,
    ...tier1Universe.matterConstants,
    ...overvoidMatterOverrides,
    ...customTier1Matter,
  };

  const tier5CustomOverrideKeys = Object.keys(tier5Overvoid.cosmicHierarchyRules).filter(
    (key) => tier5Overvoid.cosmicHierarchyRules[key] !== STANDARD_OVERVOID_COSMIC_RULES[key]
  );

  const tier1CustomOverrideKeys = [
    ...Object.keys(tier1Universe.spacetimeConfig).filter(
      (key) => tier1Universe.spacetimeConfig[key] !== STANDARD_UNIVERSE_SPACETIME_CONFIG[key]
    ),
    ...Object.keys(tier1Universe.matterConstants).filter(
      (key) => tier1Universe.matterConstants[key] !== STANDARD_UNIVERSE_MATTER_CONSTANTS[key]
    ),
  ];

  const effectiveSpeedOfLightMps =
    typeof effectiveSpacetimeConfig.speedOfLightMps === 'number'
      ? effectiveSpacetimeConfig.speedOfLightMps
      : 299_792_458;

  const effectiveTimeDilationFactor =
    typeof effectiveSpacetimeConfig.timeDilationFactor === 'number'
      ? effectiveSpacetimeConfig.timeDilationFactor
      : 1.0;

  const effectiveGravityMultiplier =
    typeof effectiveMatterConstants.gravityMultiplier === 'number'
      ? effectiveMatterConstants.gravityMultiplier
      : 1.0;

  const baseUniverseQi =
    typeof effectiveMatterConstants.qiSpiritDensityMultiplier === 'number'
      ? effectiveMatterConstants.qiSpiritDensityMultiplier
      : 1.0;
  const overvoidQiBonus =
    typeof effectiveCosmicHierarchyRules.qiMultiplierBonus === 'number'
      ? effectiveCosmicHierarchyRules.qiMultiplierBonus
      : 1.0;

  const effectiveQiMultiplier = Number((baseUniverseQi * overvoidQiBonus).toFixed(4));

  const effectiveRealmSuppressionBase =
    typeof effectiveCosmicHierarchyRules.realmSuppressionBase === 'number'
      ? effectiveCosmicHierarchyRules.realmSuppressionBase
      : 10;

  return {
    universeId: tier1Universe.id,
    universeName: tier1Universe.name,
    overvoidId: tier5Overvoid.id,
    overvoidIndex: tier5Overvoid.index,
    overvoidAlias: tier5Overvoid.alias,
    effectiveLogicSystem: tier5Overvoid.logicSystem,
    effectiveCosmicHierarchyRules,
    effectiveSpacetimeConfig,
    effectiveMatterConstants,
    effectiveSpeedOfLightMps,
    effectiveTimeDilationFactor,
    effectiveGravityMultiplier,
    effectiveQiMultiplier,
    effectiveRealmSuppressionBase,
    tier5CustomOverrideKeys,
    tier1CustomOverrideKeys,
  };
}

/**
 * Allows custom logic systems and `cosmicHierarchyRules` to override standard
 * logic and physics across a Tier 5 Overvoid container (supports targeting by
 * exact `OVERVOID-001..100` ID or sector group ID like `EXO-T5-SOLARA-PRIME`).
 */
export function overrideOvervoidLogicRules(params: {
  root?: WhitePageRoot;
  overvoidId: string;
  logicSystem?: string;
  alias?: 'The Overvoid' | 'Exonverse';
  cosmicHierarchyRulesPatch: Record<string, unknown>;
  syncSingleton?: boolean;
}): WhitePageRoot {
  const baseRoot = params.root ?? getWhitePageSingletonRoot();
  const nextOvervoids = baseRoot.overvoids.map((overvoid) => {
    if (!overvoidMatchesIdentifier(overvoid, params.overvoidId)) return overvoid;
    return {
      ...overvoid,
      alias: params.alias ?? overvoid.alias,
      logicSystem:
        params.logicSystem && params.logicSystem.trim().length > 0
          ? params.logicSystem.trim()
          : overvoid.logicSystem,
      cosmicHierarchyRules: {
        ...overvoid.cosmicHierarchyRules,
        ...params.cosmicHierarchyRulesPatch,
      },
    };
  });

  const nextRoot: WhitePageRoot = {
    ...baseRoot,
    overvoids: nextOvervoids,
    exonverses: nextOvervoids,
  };

  if (params.syncSingleton !== false) {
    setWhitePageSingletonRoot(nextRoot);
  }
  return nextRoot;
}

/**
 * Allows custom `spacetimeConfig` and `matterConstants` to override standard
 * physical constants inside a specific Tier 1 leaf `Universe`.
 */
export function overrideUniversePhysicsConstants(params: {
  root?: WhitePageRoot;
  universeId: string;
  spacetimeConfigPatch?: Record<string, unknown>;
  matterConstantsPatch?: Record<string, unknown>;
  syncSingleton?: boolean;
}): WhitePageRoot {
  const baseRoot = params.root ?? getWhitePageSingletonRoot();
  const nextOvervoids = baseRoot.overvoids.map((overvoid) => ({
    ...overvoid,
    omniverses: {
      ...overvoid.omniverses,
      loadedNodes: overvoid.omniverses.loadedNodes.map((omniverse) => ({
        ...omniverse,
        megaverses: {
          ...omniverse.megaverses,
          loadedNodes: omniverse.megaverses.loadedNodes.map((megaverse) => ({
            ...megaverse,
            multiverses: {
              ...megaverse.multiverses,
              loadedNodes: megaverse.multiverses.loadedNodes.map((multiverse) => ({
                ...multiverse,
                universes: {
                  ...multiverse.universes,
                  loadedNodes: multiverse.universes.loadedNodes.map((universe) => {
                    if (universe.id !== params.universeId) return universe;
                    return {
                      ...universe,
                      spacetimeConfig: {
                        ...universe.spacetimeConfig,
                        ...(params.spacetimeConfigPatch ?? {}),
                      },
                      matterConstants: {
                        ...universe.matterConstants,
                        ...(params.matterConstantsPatch ?? {}),
                      },
                    };
                  }),
                },
              })),
            },
          })),
        },
      })),
    },
  }));

  const nextRoot: WhitePageRoot = {
    ...baseRoot,
    overvoids: nextOvervoids,
    exonverses: nextOvervoids,
  };

  if (params.syncSingleton !== false) {
    setWhitePageSingletonRoot(nextRoot);
  }
  return nextRoot;
}

/**
 * Spawns a new child `Universe` inside a parent Tier 2 `Multiverse`'s `InfiniteCollection<Universe>`
 * while preserving strict 6-tier parent-child nesting.
 */
export function spawnNestedUniverseInMultiverse(params: {
  root?: WhitePageRoot;
  multiverseId: string;
  newUniverse: Omit<Universe, 'tier'> & { tier?: 1 };
  syncSingleton?: boolean;
}): WhitePageRoot {
  const baseRoot = params.root ?? getWhitePageSingletonRoot();
  const normalizedUniverse: Universe = {
    ...params.newUniverse,
    tier: 1,
  };

  const nextOvervoids = baseRoot.overvoids.map((overvoid) => ({
    ...overvoid,
    omniverses: {
      ...overvoid.omniverses,
      loadedNodes: overvoid.omniverses.loadedNodes.map((omniverse) => ({
        ...omniverse,
        megaverses: {
          ...omniverse.megaverses,
          loadedNodes: omniverse.megaverses.loadedNodes.map((megaverse) => ({
            ...megaverse,
            multiverses: {
              ...megaverse.multiverses,
              loadedNodes: megaverse.multiverses.loadedNodes.map((multiverse) => {
                if (multiverse.id !== params.multiverseId) return multiverse;
                const alreadyExists = multiverse.universes.loadedNodes.some(
                  (u) => u.id === normalizedUniverse.id
                );
                if (alreadyExists) return multiverse;
                return {
                  ...multiverse,
                  universes: {
                    ...multiverse.universes,
                    loadedNodes: [...multiverse.universes.loadedNodes, normalizedUniverse],
                  },
                };
              }),
            },
          })),
        },
      })),
    },
  }));

  const nextRoot: WhitePageRoot = {
    ...baseRoot,
    overvoids: nextOvervoids,
    exonverses: nextOvervoids,
  };

  if (params.syncSingleton !== false) {
    setWhitePageSingletonRoot(nextRoot);
  }
  return nextRoot;
}
