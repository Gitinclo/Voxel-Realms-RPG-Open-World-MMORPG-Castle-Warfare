/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { TerritorySectorCode } from './siegeNetProtocol';
import type { WeatherType } from './weather';
import { sanitizeAllianceTag } from './guildWarSystem';

export const SECRET_REALM_BPS_SCALE = 10_000n;
export const AUCTION_ESCROW_LEVY_BPS = 500n; // 5.00%
export const SECRET_REALM_DELVE_COOLDOWN_MS = 8_000;
export const ASSEMBLY_PLEDGE_COOLDOWN_MS = 6_000;
export const MAX_DELVE_HISTORY = 24;
export const MAX_AUCTION_LISTINGS = 64;
export const MAX_VAULT_ITEMS_PER_COMMANDER = 48;
export const MAX_ASSEMBLY_CONTRIBUTORS = 100;
export const MAX_SRA_IDEMPOTENCY_KEYS = 256;

export type SecretRealmId = 'realm-jade-abyss' | 'realm-astral-sword-tomb' | 'realm-void-crucible';

export type AuctionItemCategory = 'inscribed_scroll' | 'dao_relic' | 'alchemy_pill';
export type AuctionItemRarity = 'rare' | 'epic' | 'legendary' | 'mythic';
export type AuctionCurrency = 'copper' | 'spiritStones';
export type AssemblyContributionResource = 'spiritStones' | 'steel' | 'copper';

export const ALLOWED_AUCTION_CATEGORIES: readonly AuctionItemCategory[] = [
  'inscribed_scroll',
  'dao_relic',
  'alchemy_pill',
] as const;

export const ALLOWED_AUCTION_RARITIES: readonly AuctionItemRarity[] = [
  'rare',
  'epic',
  'legendary',
  'mythic',
] as const;

export const ALLOWED_AUCTION_CURRENCIES: readonly AuctionCurrency[] = [
  'copper',
  'spiritStones',
] as const;

export const ALLOWED_ASSEMBLY_RESOURCES: readonly AssemblyContributionResource[] = [
  'spiritStones',
  'steel',
  'copper',
] as const;

export interface AuctionPriceBounds {
  minPrice: bigint;
  maxPrice: bigint;
}

export const AUCTION_PRICE_BOUNDS_BY_RARITY: Record<AuctionItemRarity, AuctionPriceBounds> = {
  rare: { minPrice: 500n, maxPrice: 50_000n },
  epic: { minPrice: 2_000n, maxPrice: 200_000n },
  legendary: { minPrice: 10_000n, maxPrice: 1_000_000n },
  mythic: { minPrice: 50_000n, maxPrice: 5_000_000n },
};

export interface SecretRealmDefinition {
  id: SecretRealmId;
  name: string;
  tierLabel: string;
  minCultivationRealmIndex: number;
  sector: TerritorySectorCode;
  x: number;
  z: number;
  accentColorHex: number;
  baseDifficultyPower: number;
  bossName: string;
  favoredWeather: WeatherType;
  floors: readonly string[];
}

export interface ImmortalAssemblyLandmark {
  id: string;
  name: string;
  sector: TerritorySectorCode;
  x: number;
  z: number;
  accentColorHex: number;
}

export const CANONICAL_SECRET_REALMS: readonly SecretRealmDefinition[] = [
  {
    id: 'realm-jade-abyss',
    name: 'Jade Abyss Sanctum',
    tierLabel: 'Qi Refining+',
    minCultivationRealmIndex: 0,
    sector: 'A2',
    x: -36,
    z: -72,
    accentColorHex: 0x10b981,
    baseDifficultyPower: 120_000,
    bossName: 'Jade Lotus Automaton',
    favoredWeather: 'rain',
    floors: [
      'Outer Moss Formation',
      'Jade Vein Reservoir',
      'Echoing Spirit Cloister',
      'Verdant Tribulation Gate',
      'Jade Lotus Sanctum',
    ],
  },
  {
    id: 'realm-astral-sword-tomb',
    name: 'Astral Sword Tomb',
    tierLabel: 'Foundation+',
    minCultivationRealmIndex: 1,
    sector: 'C2',
    x: 74,
    z: -6,
    accentColorHex: 0x38bdf8,
    baseDifficultyPower: 340_000,
    bossName: 'Starblade Remnant Sovereign',
    favoredWeather: 'clear',
    floors: [
      'Broken Halberd Causeway',
      'Starlight Sword Array',
      'Sunken Constellation Hall',
      'Celestial Edge Crucible',
      'Starblade Remnant Throne',
    ],
  },
  {
    id: 'realm-void-crucible',
    name: 'Void Crucible Vault',
    tierLabel: 'Golden Core+',
    minCultivationRealmIndex: 2,
    sector: 'B1',
    x: 4,
    z: 76,
    accentColorHex: 0xa855f7,
    baseDifficultyPower: 780_000,
    bossName: 'Null-Flame Archon',
    favoredWeather: 'storm',
    floors: [
      'Riftward Threshold',
      'Gravity Well Labyrinth',
      'Shattered Dao Reliquary',
      'Void Lightning Altar',
      'Null-Flame Core Chamber',
    ],
  },
] as const;

export const IMMORTAL_ASSEMBLY_LANDMARK: ImmortalAssemblyLandmark = {
  id: 'spire-immortal-assembly',
  name: 'Celestial Immortal Assembly Spire',
  sector: 'B2',
  x: -44,
  z: 42,
  accentColorHex: 0xfbbf24,
};

export interface CommanderVaultItem {
  itemId: string;
  name: string;
  category: AuctionItemCategory;
  rarity: AuctionItemRarity;
  inscribedEffect: string;
  powerRating: number;
  acquiredFrom: string;
  acquiredAtIso: string;
}

export interface SecretRealmFloorOutcome {
  floorIndex: number;
  floorName: string;
  hazardLabel: string;
  cleared: boolean;
  damageDealtWire: string;
}

export interface SecretRealmDelveOutcome {
  id: string;
  realmId: SecretRealmId;
  realmName: string;
  seedHex: string;
  sector: TerritorySectorCode;
  commanderId: string;
  commanderName: string;
  allianceTag: string;
  victory: boolean;
  floorsCleared: number;
  totalFloors: number;
  floorBreakdown: SecretRealmFloorOutcome[];
  attackerPowerWire: string;
  guardianPowerWire: string;
  rewardSpiritStonesWire: string;
  rewardCopperWire: string;
  rewardDiamondsWire: string;
  relicDropped: CommanderVaultItem | null;
  resolvedAtIso: string;
}

export interface AuctionHouseListing {
  listingId: string;
  itemId: string;
  itemName: string;
  category: AuctionItemCategory;
  rarity: AuctionItemRarity;
  inscribedEffect: string;
  powerRating: number;
  currency: AuctionCurrency;
  priceWire: string;
  escrowLevyWire: string;
  netSellerProceedsWire: string;
  sellerCommanderId: string;
  sellerName: string;
  sellerAllianceTag: string;
  status: 'ACTIVE' | 'SOLD' | 'CANCELLED';
  buyerCommanderId?: string;
  buyerName?: string;
  createdAtIso: string;
  settledAtIso?: string;
}

export interface AssemblyMilestoneTier {
  tier: number;
  title: string;
  requiredPoints: number;
  realmYieldBonusPct: number;
  unlocked: boolean;
}

export interface AssemblyContributorEntry {
  commanderId: string;
  commanderName: string;
  allianceTag: string;
  tributePoints: number;
  pledgesCount: number;
  updatedAtIso: string;
}

export interface ImmortalAssemblyCycleState {
  cycleId: string;
  eventName: string;
  eventSubtitle: string;
  globalTributePoints: number;
  activeYieldBonusPct: number;
  milestones: AssemblyMilestoneTier[];
  contributors: Record<string, AssemblyContributorEntry>;
  updatedAtIso: string;
}

export interface PersistedSecretRealmAuctionState {
  recentDelves: SecretRealmDelveOutcome[];
  vaultByCommander: Record<string, CommanderVaultItem[]>;
  auctionListings: AuctionHouseListing[];
  assembly: ImmortalAssemblyCycleState;
  lastDelveByCommanderMs: Record<string, number>;
  lastPledgeByCommanderMs: Record<string, number>;
  processedIdempotencyKeys: string[];
  updatedAtIso: string;
}

const ASSEMBLY_MILESTONE_DEFS: readonly Omit<AssemblyMilestoneTier, 'unlocked'>[] = [
  { tier: 1, title: 'Qi Resonance Convergence', requiredPoints: 10_000, realmYieldBonusPct: 5 },
  { tier: 2, title: 'Spirit Vein Awakening', requiredPoints: 50_000, realmYieldBonusPct: 12 },
  { tier: 3, title: 'Nine-Heavens Accord', requiredPoints: 150_000, realmYieldBonusPct: 22 },
  { tier: 4, title: 'Sovereign Dao Ascension', requiredPoints: 400_000, realmYieldBonusPct: 35 },
] as const;

const HAZARD_LABELS = [
  'Qi Miasma',
  'Sword Intent Pressure',
  'Yin-Yang Reversal',
  'Gravity Seal',
  'Celestial Thunder Ward',
] as const;

const RELIC_CATALOG: Record<
  SecretRealmId,
  readonly {
    name: string;
    category: AuctionItemCategory;
    rarity: AuctionItemRarity;
    inscribedEffect: string;
    powerRating: number;
  }[]
> = {
  'realm-jade-abyss': [
    {
      name: 'Jade Lotus Dao Seal',
      category: 'dao_relic',
      rarity: 'rare',
      inscribedEffect: '+12% Spirit Vein Harvest & +4% Ward Mitigation',
      powerRating: 1850,
    },
    {
      name: 'Inscribed Scroll: Verdant Sword Gale',
      category: 'inscribed_scroll',
      rarity: 'epic',
      inscribedEffect: '+18% Ranged Volley Crit & +8% Qi Regeneration',
      powerRating: 3400,
    },
  ],
  'realm-astral-sword-tomb': [
    {
      name: 'Inscribed Scroll: Nine-Star Severance',
      category: 'inscribed_scroll',
      rarity: 'epic',
      inscribedEffect: '+24% Siege Breach Damage & +10% Hero Skill Haste',
      powerRating: 5200,
    },
    {
      name: 'Starblade Sovereign Core',
      category: 'dao_relic',
      rarity: 'legendary',
      inscribedEffect: '+32% Sword Aura Power & +14% Realm Suppression',
      powerRating: 8900,
    },
  ],
  'realm-void-crucible': [
    {
      name: 'Void Crucible Elixir Pill',
      category: 'alchemy_pill',
      rarity: 'legendary',
      inscribedEffect: '+40% Breakthrough Success & +18% Max Stamina',
      powerRating: 11200,
    },
    {
      name: 'Inscribed Scroll: Primordial Null-Flame',
      category: 'inscribed_scroll',
      rarity: 'mythic',
      inscribedEffect: '+48% Domain Radius Power & +20% Boss Shred',
      powerRating: 18500,
    },
  ],
};

export function getSecretRealmById(realmId: string): SecretRealmDefinition | null {
  return CANONICAL_SECRET_REALMS.find((r) => r.id === realmId) ?? null;
}

/**
 * Deterministic 32-bit FNV-1a seed hash for procedural Secret Realm expeditions.
 */
export function computeDelveSeed(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/**
 * Deterministic fixed-point (10,000 bps) Auction House escrow levy calculation.
 * Mirrored identically in C++20 `computeAuctionEscrowSettlement`.
 */
export function computeAuctionEscrowSettlement(params: {
  grossPrice: bigint;
  sellerExemptFromLevy?: boolean;
}): {
  grossPrice: bigint;
  escrowLevy: bigint;
  netSellerProceeds: bigint;
  levyBps: bigint;
} {
  const gross = params.grossPrice < 0n ? 0n : params.grossPrice;
  const levyBps = params.sellerExemptFromLevy ? 0n : AUCTION_ESCROW_LEVY_BPS;
  const escrowLevy = (gross * levyBps) / SECRET_REALM_BPS_SCALE;
  const netSellerProceeds = gross - escrowLevy;
  return { grossPrice: gross, escrowLevy, netSellerProceeds, levyBps };
}

export function validateAuctionPriceForRarity(
  rarity: AuctionItemRarity,
  price: bigint
): { ok: true } | { ok: false; error: string } {
  const bounds = AUCTION_PRICE_BOUNDS_BY_RARITY[rarity];
  if (price < bounds.minPrice || price > bounds.maxPrice) {
    return {
      ok: false,
      error: `Price for ${rarity} items must be between ${bounds.minPrice.toString()} and ${bounds.maxPrice.toString()}.`,
    };
  }
  return { ok: true };
}

export function computeAssemblyMilestones(globalPoints: number): {
  milestones: AssemblyMilestoneTier[];
  activeYieldBonusPct: number;
} {
  const pts = Math.max(0, Math.trunc(globalPoints));
  let activeYieldBonusPct = 0;
  const milestones = ASSEMBLY_MILESTONE_DEFS.map((m) => {
    const unlocked = pts >= m.requiredPoints;
    if (unlocked) activeYieldBonusPct = m.realmYieldBonusPct;
    return { ...m, unlocked };
  });
  return { milestones, activeYieldBonusPct };
}

export function sortAssemblyContributors(
  contributors: Record<string, AssemblyContributorEntry>
): AssemblyContributorEntry[] {
  return Object.values(contributors)
    .sort(
      (a, b) =>
        b.tributePoints - a.tributePoints ||
        b.pledgesCount - a.pledgesCount ||
        a.commanderId.localeCompare(b.commanderId)
    )
    .slice(0, MAX_ASSEMBLY_CONTRIBUTORS);
}

export function createInitialSecretRealmAuctionState(
  nowIso = new Date().toISOString()
): PersistedSecretRealmAuctionState {
  const initialGlobalPoints = 24_500;
  const { milestones, activeYieldBonusPct } = computeAssemblyMilestones(initialGlobalPoints);

  const seedSettlement1 = computeAuctionEscrowSettlement({ grossPrice: 4_800n });
  const seedSettlement2 = computeAuctionEscrowSettlement({ grossPrice: 18_500n });
  const seedSettlement3 = computeAuctionEscrowSettlement({ grossPrice: 62_000n });

  return {
    recentDelves: [],
    vaultByCommander: {},
    auctionListings: [
      {
        listingId: 'auc-seed-scroll-01',
        itemId: 'item-seed-verdant-gale',
        itemName: 'Inscribed Scroll: Verdant Sword Gale',
        category: 'inscribed_scroll',
        rarity: 'epic',
        inscribedEffect: '+18% Ranged Volley Crit & +8% Qi Regeneration',
        powerRating: 3400,
        currency: 'copper',
        priceWire: seedSettlement1.grossPrice.toString(),
        escrowLevyWire: seedSettlement1.escrowLevy.toString(),
        netSellerProceedsWire: seedSettlement1.netSellerProceeds.toString(),
        sellerCommanderId: 'sovereign-aurelia',
        sellerName: 'Empress Aurelia',
        sellerAllianceTag: 'SOL',
        status: 'ACTIVE',
        createdAtIso: nowIso,
      },
      {
        listingId: 'auc-seed-relic-02',
        itemId: 'item-seed-starblade-core',
        itemName: 'Starblade Sovereign Core',
        category: 'dao_relic',
        rarity: 'legendary',
        inscribedEffect: '+32% Sword Aura Power & +14% Realm Suppression',
        powerRating: 8900,
        currency: 'copper',
        priceWire: seedSettlement2.grossPrice.toString(),
        escrowLevyWire: seedSettlement2.escrowLevy.toString(),
        netSellerProceedsWire: seedSettlement2.netSellerProceeds.toString(),
        sellerCommanderId: 'sovereign-han-jue',
        sellerName: 'Han Jue',
        sellerAllianceTag: 'DAO',
        status: 'ACTIVE',
        createdAtIso: nowIso,
      },
      {
        listingId: 'auc-seed-pill-03',
        itemId: 'item-seed-primordial-null',
        itemName: 'Inscribed Scroll: Primordial Null-Flame',
        category: 'inscribed_scroll',
        rarity: 'mythic',
        inscribedEffect: '+48% Domain Radius Power & +20% Boss Shred',
        powerRating: 18500,
        currency: 'copper',
        priceWire: seedSettlement3.grossPrice.toString(),
        escrowLevyWire: seedSettlement3.escrowLevy.toString(),
        netSellerProceedsWire: seedSettlement3.netSellerProceeds.toString(),
        sellerCommanderId: 'warlord-drake',
        sellerName: 'Kaelen Ironcrown',
        sellerAllianceTag: 'VALOR',
        status: 'ACTIVE',
        createdAtIso: nowIso,
      },
    ],
    assembly: {
      cycleId: 'IA-2026-C04',
      eventName: 'Heavenly Dao Convergence',
      eventSubtitle:
        'Cross-server elders unite to channel Spirit Stones, Steel, and Copper into the Celestial Spire.',
      globalTributePoints: initialGlobalPoints,
      activeYieldBonusPct,
      milestones,
      contributors: {
        'sovereign-han-jue': {
          commanderId: 'sovereign-han-jue',
          commanderName: 'Han Jue',
          allianceTag: 'DAO',
          tributePoints: 12_400,
          pledgesCount: 9,
          updatedAtIso: nowIso,
        },
        'sovereign-aurelia': {
          commanderId: 'sovereign-aurelia',
          commanderName: 'Empress Aurelia',
          allianceTag: 'SOL',
          tributePoints: 8_100,
          pledgesCount: 6,
          updatedAtIso: nowIso,
        },
        'warlord-drake': {
          commanderId: 'warlord-drake',
          commanderName: 'Kaelen Ironcrown',
          allianceTag: 'VALOR',
          tributePoints: 4_000,
          pledgesCount: 4,
          updatedAtIso: nowIso,
        },
      },
      updatedAtIso: nowIso,
    },
    lastDelveByCommanderMs: {},
    lastPledgeByCommanderMs: {},
    processedIdempotencyKeys: [],
    updatedAtIso: nowIso,
  };
}

export interface ResolveSecretRealmDelveInput {
  delveId: string;
  realm: SecretRealmDefinition;
  cultivationRealmIndex: number;
  castleLevel: number;
  heroAttackBonusPct: number;
  troopsCommitted: bigint;
  weather: WeatherType;
  commanderId: string;
  commanderName: string;
  allianceTag: string;
  nowIso: string;
}

/**
 * Deterministic fixed-point (10,000 bps) 5-floor Secret Realm delve resolver.
 * Core attacker/guardian fixed-point scaling is mirrored identically in C++20.
 */
export function resolveSecretRealmDelve(
  input: ResolveSecretRealmDelveInput
): SecretRealmDelveOutcome {
  const seed = computeDelveSeed(`${input.realm.id}:${input.commanderId}:${input.delveId}`);
  const seedHex = seed.toString(16).padStart(8, '0').toUpperCase();

  const clampedRealmIdx = BigInt(
    Math.max(0, Math.min(22, Math.trunc(input.cultivationRealmIndex)))
  );
  const clampedCastle = BigInt(Math.max(1, Math.min(1000, Math.trunc(input.castleLevel))));
  const heroAtkBps = BigInt(
    Math.max(0, Math.min(50_000, Math.trunc(input.heroAttackBonusPct * 100)))
  );
  const weatherAlignmentBps = input.weather === input.realm.favoredWeather ? 11_200n : 10_000n;
  const cultivationBps = 10_000n + clampedRealmIdx * 1_500n;
  const castleBps = 10_000n + clampedCastle * 150n;

  const attackerPower =
    (input.troopsCommitted *
      20n *
      (SECRET_REALM_BPS_SCALE + heroAtkBps) *
      cultivationBps *
      castleBps *
      weatherAlignmentBps) /
    (SECRET_REALM_BPS_SCALE *
      SECRET_REALM_BPS_SCALE *
      SECRET_REALM_BPS_SCALE *
      SECRET_REALM_BPS_SCALE);

  const guardianPower = BigInt(input.realm.baseDifficultyPower);
  const totalFloors = input.realm.floors.length;
  const floorStep = guardianPower / BigInt(totalFloors);

  let floorsCleared = 0;
  const floorBreakdown: SecretRealmFloorOutcome[] = [];
  for (let i = 0; i < totalFloors; i++) {
    const required = floorStep * BigInt(i + 1);
    const cleared = attackerPower >= required;
    if (cleared) floorsCleared++;
    const dmg =
      attackerPower >= required
        ? floorStep
        : attackerPower > floorStep * BigInt(i)
          ? attackerPower - floorStep * BigInt(i)
          : 0n;
    const hazardLabel = HAZARD_LABELS[(seed + i) % HAZARD_LABELS.length];
    floorBreakdown.push({
      floorIndex: i + 1,
      floorName: input.realm.floors[i],
      hazardLabel,
      cleared,
      damageDealtWire: dmg.toString(),
    });
  }

  const victory = floorsCleared === totalFloors;
  const tierFactor = BigInt(input.realm.minCultivationRealmIndex + 1);
  const clearRatioBps = BigInt(Math.trunc((floorsCleared * 10_000) / totalFloors));
  const payoutMultBps = victory ? 13_000n : (clearRatioBps * 5_000n) / SECRET_REALM_BPS_SCALE;

  const rewardSpiritStones = (tierFactor * 350n * payoutMultBps) / SECRET_REALM_BPS_SCALE;
  const rewardCopper = (tierFactor * 4_500n * payoutMultBps) / SECRET_REALM_BPS_SCALE;
  const rewardDiamonds = victory
    ? BigInt(15 + input.realm.minCultivationRealmIndex * 10)
    : BigInt(Math.max(0, floorsCleared * 2));

  let relicDropped: CommanderVaultItem | null = null;
  if (floorsCleared >= 3) {
    const pool = RELIC_CATALOG[input.realm.id];
    const template = victory ? pool[pool.length - 1] : pool[seed % pool.length];
    relicDropped = {
      itemId: `relic-${seedHex.toLowerCase()}-${floorsCleared}`,
      name: template.name,
      category: template.category,
      rarity: template.rarity,
      inscribedEffect: template.inscribedEffect,
      powerRating: template.powerRating,
      acquiredFrom: input.realm.name,
      acquiredAtIso: input.nowIso,
    };
  }

  return {
    id: input.delveId,
    realmId: input.realm.id,
    realmName: input.realm.name,
    seedHex,
    sector: input.realm.sector,
    commanderId: input.commanderId,
    commanderName: input.commanderName.slice(0, 64),
    allianceTag: sanitizeAllianceTag(input.allianceTag),
    victory,
    floorsCleared,
    totalFloors,
    floorBreakdown,
    attackerPowerWire: attackerPower.toString(),
    guardianPowerWire: guardianPower.toString(),
    rewardSpiritStonesWire: rewardSpiritStones.toString(),
    rewardCopperWire: rewardCopper.toString(),
    rewardDiamondsWire: rewardDiamonds.toString(),
    relicDropped,
    resolvedAtIso: input.nowIso,
  };
}

export function computeAssemblyTributePoints(
  resource: AssemblyContributionResource,
  amount: bigint
): number {
  if (amount <= 0n) return 0;
  // Deterministic tribute conversion rates: Spirit Stones (5 pts/unit), Steel (1 pt/10), Copper (1 pt/25)
  let rawPoints = 0n;
  if (resource === 'spiritStones') {
    rawPoints = amount * 5n;
  } else if (resource === 'steel') {
    rawPoints = amount / 10n;
  } else {
    rawPoints = amount / 25n;
  }
  const clamped = rawPoints < 1n ? 1n : rawPoints > 500_000n ? 500_000n : rawPoints;
  return Number(clamped);
}
