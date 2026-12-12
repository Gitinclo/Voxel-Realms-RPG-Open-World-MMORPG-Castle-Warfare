/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HERO_DIVINE_PITY_THRESHOLD,
  HERO_LEGENDARY_PITY_THRESHOLD,
  HERO_MAX_STAR_RANK,
  HERO_SUMMON_SINGLE_DIAMOND_COST,
  HERO_SUMMON_TEN_DIAMOND_COST,
  computeAscendedHero,
  computeResourceNodeHarvest,
  executeDeterministicHeroSummonBatch,
  getHeroAscensionDiamondCost,
  getLeaderboardRankTier,
  rankLeaderboardEntries,
  rollHeroRarityFromSeed,
  sanitizeLeaderboardSyncInput,
} from './progressionSystem';

test('hero summoning altar enforces 30-pull Legendary+ and 80-pull Divine pity guarantees', () => {
  const pityDivine = rollHeroRarityFromSeed(999_999, 10, HERO_DIVINE_PITY_THRESHOLD - 1);
  assert.equal(pityDivine, 'divine');

  const pityLegendary = rollHeroRarityFromSeed(999_999, HERO_LEGENDARY_PITY_THRESHOLD - 1, 10);
  assert.ok(['legendary', 'mythic', 'divine'].includes(pityLegendary));

  const batch10 = executeDeterministicHeroSummonBatch({
    commanderId: 'cmdr-pity-check',
    pity: { totalPulls: 70, pullsSinceLegendary: 20, pullsSinceDivine: 70 },
    count: 10,
  });
  assert.equal(batch10.summoned.length, 10);
  assert.equal(batch10.diamondCost, HERO_SUMMON_TEN_DIAMOND_COST);
  assert.ok(
    batch10.summoned.some((h) => h.rarity === 'divine'),
    '80th pull must guarantee a Divine hero'
  );
  assert.equal(batch10.nextPity.totalPulls, 80);

  const single = executeDeterministicHeroSummonBatch({
    commanderId: 'cmdr-single',
    pity: { totalPulls: 0, pullsSinceLegendary: 0, pullsSinceDivine: 0 },
    count: 1,
  });
  assert.equal(single.diamondCost, HERO_SUMMON_SINGLE_DIAMOND_COST);
  assert.equal(single.summoned.length, 1);
});

test('hero star ascension scales power and stats and caps cleanly at 5 stars', () => {
  const batch = executeDeterministicHeroSummonBatch({
    commanderId: 'cmdr-ascend',
    pity: { totalPulls: 79, pullsSinceLegendary: 29, pullsSinceDivine: 79 },
    count: 1,
  });
  const hero = batch.summoned[0];
  assert.equal(hero.star, 1);
  assert.ok(getHeroAscensionDiamondCost(hero) > 0n);

  let current = hero;
  for (let i = 0; i < 6; i += 1) {
    current = computeAscendedHero(current);
  }
  assert.equal(current.star, HERO_MAX_STAR_RANK);
  assert.ok(current.power > hero.power);
  assert.ok(current.statBonus.attackBonusPct > hero.statBonus.attackBonusPct);
});

test('resource gathering node harvest applies weather multiplier and triggers respawn when depleted', () => {
  const result = computeResourceNodeHarvest({
    node: {
      id: 'res_diamond_10',
      type: 'diamond',
      level: 10,
      totalCapacity: 50_000n,
      remainingCapacity: 40_000n,
      gatherRatePerSec: 1_500n,
    },
    durationSec: 20,
    weatherYieldMultiplier: 1.5,
    nowMs: 1_750_000_000_000,
  });

  // 1500 * 20 * 1.5 = 45,000 -> capped at remainingCapacity 40,000
  assert.equal(result.harvestedAmount, 40_000n);
  assert.equal(result.remainingCapacity, 0n);
  assert.equal(result.depleted, true);
  assert.ok(result.respawnAtIso !== null);
});

test('leaderboard ranks 1,000T+ BigInt powers losslessly and rejects forged out-of-range sync payloads', () => {
  const ranked = rankLeaderboardEntries(
    [
      {
        commanderId: 'b',
        commanderName: 'Baron Beta',
        clanTag: 'IRON',
        castleLevel: 85,
        powerWire: '999999999999999999900',
        monstersSlain: 220,
        rankTier: 'Sovereign',
        updatedAtIso: '2026-12-11T00:00:00.000Z',
      },
      {
        commanderId: 'a',
        commanderName: 'Empress Alpha',
        clanTag: 'SOL',
        castleLevel: 100,
        powerWire: '999999999999999999999',
        monstersSlain: 180,
        rankTier: 'Sovereign',
        updatedAtIso: '2026-12-11T00:00:00.000Z',
      },
    ],
    'power'
  );
  assert.equal(ranked[0].commanderId, 'a');
  assert.equal(getLeaderboardRankTier(100, 1_000_000_000_000n), 'Sovereign');

  const forgedCastle = sanitizeLeaderboardSyncInput({
    commanderName: 'Hacker',
    clanTag: 'BAD',
    castleLevel: 101,
    powerWire: '999999',
    monstersSlain: 10,
  });
  assert.equal(forgedCastle.ok, false);

  const validSync = sanitizeLeaderboardSyncInput({
    commanderName: 'Aiden Skyrender',
    clanTag: 'VALOR',
    castleLevel: 42,
    powerWire: '550000000',
    monstersSlain: 88,
  });
  assert.equal(validSync.ok, true);
  if (validSync.ok) {
    assert.equal(validSync.rankTier, 'Warlord');
  }
});
