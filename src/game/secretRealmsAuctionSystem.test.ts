/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CANONICAL_SECRET_REALMS,
  computeAssemblyMilestones,
  computeAssemblyTributePoints,
  computeAuctionEscrowSettlement,
  computeDelveSeed,
  resolveSecretRealmDelve,
  validateAuctionPriceForRarity,
} from './secretRealmsAuctionSystem';

test('Secret Realm 5-floor delve is deterministic and rewards Dao Relics on deep clears', () => {
  const realm = CANONICAL_SECRET_REALMS[0];
  const baseInput = {
    delveId: 'delve-det-001',
    realm,
    cultivationRealmIndex: 3,
    castleLevel: 20,
    heroAttackBonusPct: 80,
    troopsCommitted: 8_000n,
    weather: 'rain' as const,
    commanderId: 'cmd-lin',
    commanderName: 'Elder Lin',
    allianceTag: 'DAO',
    nowIso: '2026-12-15T00:00:00.000Z',
  };

  const runA = resolveSecretRealmDelve(baseInput);
  const runB = resolveSecretRealmDelve(baseInput);

  assert.deepEqual(runA, runB);
  assert.equal(runA.totalFloors, 5);
  assert.equal(runA.victory, true);
  assert.equal(runA.floorsCleared, 5);
  assert.ok(runA.relicDropped !== null);
  assert.ok(BigInt(runA.rewardSpiritStonesWire) > 0n);
  assert.equal(
    runA.seedHex,
    computeDelveSeed(`${realm.id}:cmd-lin:delve-det-001`)
      .toString(16)
      .padStart(8, '0')
      .toUpperCase()
  );
});

test('Auction House fixed-point escrow levy and price-floor guardrails enforce fair bounds', () => {
  const standard = computeAuctionEscrowSettlement({ grossPrice: 20_000n });
  assert.equal(standard.escrowLevy, 1_000n);
  assert.equal(standard.netSellerProceeds, 19_000n);

  const exempt = computeAuctionEscrowSettlement({
    grossPrice: 20_000n,
    sellerExemptFromLevy: true,
  });
  assert.equal(exempt.escrowLevy, 0n);
  assert.equal(exempt.netSellerProceeds, 20_000n);

  assert.equal(validateAuctionPriceForRarity('rare', 499n).ok, false);
  assert.equal(validateAuctionPriceForRarity('rare', 500n).ok, true);
  assert.equal(validateAuctionPriceForRarity('mythic', 5_000_001n).ok, false);
  assert.equal(validateAuctionPriceForRarity('mythic', 100_000n).ok, true);
});

test('Immortal Assembly tribute conversion and global milestones scale monotonically', () => {
  assert.equal(computeAssemblyTributePoints('spiritStones', 100n), 500);
  assert.equal(computeAssemblyTributePoints('steel', 1_000n), 100);
  assert.equal(computeAssemblyTributePoints('copper', 2_500n), 100);

  const tier2 = computeAssemblyMilestones(60_000);
  assert.equal(tier2.activeYieldBonusPct, 12);
  assert.equal(tier2.milestones.filter((m) => m.unlocked).length, 2);

  const tier4 = computeAssemblyMilestones(500_000);
  assert.equal(tier4.activeYieldBonusPct, 35);
  assert.equal(
    tier4.milestones.every((m) => m.unlocked),
    true
  );
});
