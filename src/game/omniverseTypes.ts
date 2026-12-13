/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  COSMIC_LIMITS,
  InfiniteCollection,
  Megaverse,
  Multiverse,
  NPCRole,
  OblivionDomainState,
  Omniverse,
  Overvoid,
  Universe,
  WhitePageRoot,
} from '../types/game';
import { PRIMARY_ADMIN_EMAIL } from './adminModeration';

export { COSMIC_LIMITS };
export type {
  InfiniteCollection,
  Universe,
  Multiverse,
  Megaverse,
  Omniverse,
  Overvoid,
  OblivionDomainState,
  WhitePageRoot,
};

export const OMNIVERSE_CODEX_SPEC_VERSION =
  'Top 100 Fictional Species & Infinite Omniverse Codex (Tiers 1–5 • v2026.11.06)';

export type OmniverseTierNumber = 1 | 2 | 3 | 4 | 5;

export type OmniverseSuperAdminDirective =
  | 'observe_omniverse'
  | 'channel_tribute'
  | 'patrol_citadel'
  | 'enforce_admin_decree'
  | 'guard_dimensional_gate'
  | 'hunt_realm_threats';

export interface OmniverseTierMeta {
  tier: OmniverseTierNumber;
  title: string;
  rangeLabel: string;
  dimensionalScale: string;
  baseTributeDiamonds: bigint;
  badgeColor: string;
}

export const OMNIVERSE_TIER_METADATA: Record<OmniverseTierNumber, OmniverseTierMeta> = {
  1: {
    tier: 1,
    title: 'Tier 1: Omniversal, Cosmic & Reality-Warping Entities',
    rangeLabel: 'Ranks 1–20',
    dimensionalScale: 'ℵ_Ω Transfinite / Beyond Dimensional Mathematics',
    baseTributeDiamonds: 500_000n,
    badgeColor: 'from-fuchsia-600 to-amber-500',
  },
  2: {
    tier: 2,
    title: 'Tier 2: Type IV+ Civilizations & Hyper-Advanced Sci-Fi Races',
    rangeLabel: 'Ranks 21–40',
    dimensionalScale: '11D–26D Causal Spacetime & Hyperspace Grids',
    baseTributeDiamonds: 250_000n,
    badgeColor: 'from-cyan-600 to-blue-500',
  },
  3: {
    tier: 3,
    title: 'Tier 3: Divine, Mythic & Metaphysical Pantheons',
    rangeLabel: 'Ranks 41–60',
    dimensionalScale: 'Platonic Archetype Realms & 3,000 Great Daos',
    baseTributeDiamonds: 150_000n,
    badgeColor: 'from-amber-500 to-orange-600',
  },
  4: {
    tier: 4,
    title: 'Tier 4: Planet-Busting Warriors & Biological Powerhouses',
    rangeLabel: 'Ranks 61–80',
    dimensionalScale: 'Galactic / Multi-Universal Physical Dominance',
    baseTributeDiamonds: 100_000n,
    badgeColor: 'from-rose-600 to-red-500',
  },
  5: {
    tier: 5,
    title: 'Tier 5: Iconic Galactic Empires, Hives & Fantasy Archetypes',
    rangeLabel: 'Ranks 81–100',
    dimensionalScale: 'Interstellar Sector & Mythic Continent Hegemony',
    baseTributeDiamonds: 50_000n,
    badgeColor: 'from-emerald-600 to-teal-500',
  },
};

export interface OmniverseRealmSpec {
  omniverseId: string; // e.g., "OMNI-001"
  omniverseIndex: number; // 1..100 (or >100 for infinite expansion)
  omniverseName: string;
  infiniteCoordinate: string;
  dimensionalCardinality: string;
  universeCountLabel: string;
  sovereignCosmicLaw: string;
  hourlyDiamondTribute: bigint;
  hourlyGrainTribute: bigint;
  hourlyWoodTribute: bigint;
}

export interface OmniverseSpeciesNpcEntry {
  rank: number; // 1 to 100
  id: string;
  speciesName: string;
  originCanon: string;
  tier: OmniverseTierNumber;
  loreSummary: string;
  icon: string;
  // Background Character (NPC) fields under Super Admin control
  npcId: string;
  envoyName: string;
  envoyTitle: string;
  overworldRole: NPCRole;
  npcLevel: number;
  combatPower: bigint;
  controlledBySuperAdmin: typeof PRIMARY_ADMIN_EMAIL;
  superAdminDirective: OmniverseSuperAdminDirective;
  deployedInOverworld: boolean;
  // Dedicated Sovereign Omniverse for this race
  omniverse: OmniverseRealmSpec;
}

export interface RawSpeciesSeed {
  rank: number;
  speciesName: string;
  originCanon: string;
  tier: OmniverseTierNumber;
  icon: string;
  envoyName: string;
  overworldRole: NPCRole;
  loreSummary: string;
}
