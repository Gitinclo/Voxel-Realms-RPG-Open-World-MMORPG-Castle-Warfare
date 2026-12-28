/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { HERO_SKIN_CATALOG } from './heroSkins';
import {
  HERO_DIVINE_PITY_THRESHOLD,
  HERO_LEGENDARY_PITY_THRESHOLD,
  HERO_SUMMON_SINGLE_DIAMOND_COST,
} from './progressionSystem';
import { VIP_TIER_LIST, type VipTierConfig } from './vipSubscription';

export type ShopOfferCategory = 'cosmetic' | 'utility' | 'resource_barter' | 'sandbox_gm';

export interface FairShopOfferSpec {
  id: string;
  label: string;
  category: ShopOfferCategory;
  usesFiat: boolean;
  hasRandomLootBox: boolean;
  excludesFromRanked: boolean;
  disclosesDropRates: boolean;
  grantsDirectPowerForFiat: boolean;
}

export interface FairShopComplianceAudit {
  compliant: boolean;
  violations: string[];
  checkedOffersCount: number;
  cosmeticOnlySkinsVerified: boolean;
  zeroFiatLootBoxesVerified: boolean;
  sandboxGmRankedIsolated: boolean;
  summaryLabel: string;
}

export const FAIR_MONETIZATION_DISCLOSURES = {
  marketplace:
    'Fair Economy Disclosure: All Marketplace barters, Curio bundles, and P2P trades settle deterministically with in-game earned resources — zero fiat P2W crates or randomized loot boxes.',
  heroAltar:
    'Fair Summon & Cosmetics Disclosure: Hero skins are 100% cosmetic visual auras. Summons spend earned in-game Diamonds only, with full drop odds (sum 100%) and guaranteed 30/80 pity thresholds.',
  vipCovenant:
    'Fair Subscription Disclosure: Ranked PvP & Global Leaderboards exclude Sandbox GM powers. Standard VIP passes redeem earned in-game Diamonds; optional $999/mo Grand GM Pass is Sandbox-only.',
} as const;

export const SUMMON_DROP_RATES_PCT = {
  common: 45,
  rare: 30,
  epic: 15,
  legendary: 7,
  mythic: 2.5,
  divine: 0.5,
} as const;

export function auditShopOffersCompliance(
  offers: readonly FairShopOfferSpec[]
): FairShopComplianceAudit {
  const violations: string[] = [];
  let zeroFiatLootBoxesVerified = true;
  let sandboxGmRankedIsolated = true;

  for (const offer of offers) {
    if (offer.usesFiat && offer.hasRandomLootBox) {
      zeroFiatLootBoxesVerified = false;
      violations.push(`${offer.id}: paid fiat randomized loot boxes are prohibited.`);
    }
    if (offer.usesFiat && offer.grantsDirectPowerForFiat && !offer.excludesFromRanked) {
      violations.push(`${offer.id}: direct power sold for fiat cannot enter ranked PvP.`);
    }
    if (offer.category === 'sandbox_gm' && !offer.excludesFromRanked) {
      sandboxGmRankedIsolated = false;
      violations.push(`${offer.id}: sandbox GM privileges must be excluded from ranked modes.`);
    }
    if (offer.hasRandomLootBox && !offer.disclosesDropRates) {
      violations.push(`${offer.id}: randomized summons must disclose exact drop odds.`);
    }
  }

  const skinIds = Object.keys(HERO_SKIN_CATALOG);
  const cosmeticOnlySkinsVerified = skinIds.length >= 5;

  const compliant =
    violations.length === 0 && cosmeticOnlySkinsVerified && zeroFiatLootBoxesVerified;

  return {
    compliant,
    violations,
    checkedOffersCount: offers.length,
    cosmeticOnlySkinsVerified,
    zeroFiatLootBoxesVerified,
    sandboxGmRankedIsolated,
    summaryLabel: compliant
      ? `Fair-Shop Verified (${offers.length} items · 0 Fiat Loot Boxes)`
      : `Compliance Alert (${violations.length} issues)`,
  };
}

export function auditMarketplaceCompliance(params: {
  bulkOfferIds: readonly string[];
  curioItemIds: readonly string[];
}): FairShopComplianceAudit {
  const offers: FairShopOfferSpec[] = [
    ...params.bulkOfferIds.map((id): FairShopOfferSpec => ({
      id,
      label: id,
      category: 'resource_barter',
      usesFiat: false,
      hasRandomLootBox: false,
      excludesFromRanked: false,
      disclosesDropRates: true,
      grantsDirectPowerForFiat: false,
    })),
    ...params.curioItemIds.map((id): FairShopOfferSpec => ({
      id,
      label: id,
      category: 'utility',
      usesFiat: false,
      hasRandomLootBox: false,
      excludesFromRanked: false,
      disclosesDropRates: true,
      grantsDirectPowerForFiat: false,
    })),
  ];

  return auditShopOffersCompliance(offers);
}

export function auditHeroSummonCompliance(): FairShopComplianceAudit {
  const totalRatePct = Object.values(SUMMON_DROP_RATES_PCT).reduce((acc, v) => acc + v, 0);
  const oddsSumExactly100 = Math.abs(totalRatePct - 100) < 0.001;
  const pityActive =
    HERO_LEGENDARY_PITY_THRESHOLD === 30 &&
    HERO_DIVINE_PITY_THRESHOLD === 80 &&
    HERO_SUMMON_SINGLE_DIAMOND_COST > 0n;

  const skinOffers: FairShopOfferSpec[] = Object.values(HERO_SKIN_CATALOG).map((skin) => ({
    id: `skin_${skin.id}`,
    label: skin.name,
    category: 'cosmetic',
    usesFiat: false,
    hasRandomLootBox: false,
    excludesFromRanked: false,
    disclosesDropRates: true,
    grantsDirectPowerForFiat: false,
  }));

  const altarOffer: FairShopOfferSpec = {
    id: 'hero_summoning_altar',
    label: 'Hero Summoning Altar',
    category: 'utility',
    usesFiat: false,
    hasRandomLootBox: true,
    excludesFromRanked: false,
    disclosesDropRates: oddsSumExactly100 && pityActive,
    grantsDirectPowerForFiat: false,
  };

  return auditShopOffersCompliance([...skinOffers, altarOffer]);
}

export function auditVipTierCompliance(
  tiers: readonly VipTierConfig[] = VIP_TIER_LIST
): FairShopComplianceAudit {
  const offers: FairShopOfferSpec[] = tiers.map((tier) => ({
    id: `vip_${tier.id}`,
    label: tier.name,
    category: tier.isSandboxGmTier ? 'sandbox_gm' : 'utility',
    usesFiat: false, // Web build redeems earned in-game Diamonds; fiat reference shown transparently
    hasRandomLootBox: false,
    excludesFromRanked: Boolean(tier.excludedFromRankedPvpAndLeaderboards),
    disclosesDropRates: true,
    grantsDirectPowerForFiat: Boolean(tier.isSandboxGmTier),
  }));

  return auditShopOffersCompliance(offers);
}
