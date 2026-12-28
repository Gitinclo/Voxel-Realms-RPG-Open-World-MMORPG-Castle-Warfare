/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  auditHeroSummonCompliance,
  auditMarketplaceCompliance,
  auditShopOffersCompliance,
  auditVipTierCompliance,
} from './shopCompliance';

test('Marketplace, Hero Altar, and VIP Tier compliance checks pass with zero fiat loot boxes', () => {
  const mkt = auditMarketplaceCompliance({
    bulkOfferIds: ['ex_wood_to_copper', 'ex_copper_to_diamond'],
    curioItemIds: ['curio_veteran_scroll_bundle'],
  });
  assert.equal(mkt.compliant, true);
  assert.equal(mkt.zeroFiatLootBoxesVerified, true);

  const hero = auditHeroSummonCompliance();
  assert.equal(hero.compliant, true);
  assert.equal(hero.cosmeticOnlySkinsVerified, true);

  const vip = auditVipTierCompliance();
  assert.equal(vip.compliant, true);
  assert.equal(vip.sandboxGmRankedIsolated, true);
});

test('auditShopOffersCompliance flags paid fiat loot boxes and non-isolated sandbox GM offers', () => {
  const badAudit = auditShopOffersCompliance([
    {
      id: 'bad_fiat_lootbox',
      label: 'Illegal Fiat Mystery Chest',
      category: 'utility',
      usesFiat: true,
      hasRandomLootBox: true,
      excludesFromRanked: true,
      disclosesDropRates: false,
      grantsDirectPowerForFiat: false,
    },
    {
      id: 'bad_gm_in_ranked',
      label: 'Ranked GM Cheat Pass',
      category: 'sandbox_gm',
      usesFiat: true,
      hasRandomLootBox: false,
      excludesFromRanked: false,
      disclosesDropRates: true,
      grantsDirectPowerForFiat: true,
    },
  ]);

  assert.equal(badAudit.compliant, false);
  assert.equal(badAudit.zeroFiatLootBoxesVerified, false);
  assert.equal(badAudit.sandboxGmRankedIsolated, false);
  assert.ok(badAudit.violations.length >= 3);
});
