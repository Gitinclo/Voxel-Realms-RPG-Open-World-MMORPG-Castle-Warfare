/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_VIP_SUBSCRIPTION_STATE,
  VIP_TIER_CONFIGS,
  activateVipSubscription,
  evaluateVipSubscription,
  isCommanderExcludedFromRanked,
} from './vipSubscription';

test('INITIAL_VIP_SUBSCRIPTION_STATE starts on free tier with zero sandbox powers', () => {
  const evaluation = evaluateVipSubscription(INITIAL_VIP_SUBSCRIPTION_STATE, '2026-12-27');
  assert.equal(evaluation.tierConfig.id, 'free');
  assert.equal(evaluation.tierConfig.rank, 0);
  assert.equal(evaluation.isSandboxGmActive, false);
  const rankedStatus = isCommanderExcludedFromRanked({ vipEvaluation: evaluation });
  assert.equal(rankedStatus.excluded, false);
});

test('$999/mo gm_sovereign Sandbox GM pass activates sandbox perks and enforces ranked exclusion', () => {
  const gmConfig = VIP_TIER_CONFIGS.gm_sovereign;
  assert.equal(gmConfig.monthlyPriceCents, 99900);
  assert.equal(gmConfig.monthlyPriceUsd, '$999.00');
  assert.equal(gmConfig.isSandboxGmTier, true);
  assert.equal(gmConfig.excludedFromRankedPvpAndLeaderboards, true);

  const { nextState } = activateVipSubscription(
    INITIAL_VIP_SUBSCRIPTION_STATE,
    'gm_sovereign',
    'monthly',
    '2026-12-27'
  );
  const evaluation = evaluateVipSubscription(nextState, '2026-12-27');

  assert.equal(evaluation.isActiveSubscriber, true);
  assert.equal(evaluation.isSandboxGmActive, true);
  assert.equal(evaluation.tierConfig.rank, 4);

  const rankedStatus = isCommanderExcludedFromRanked({ vipEvaluation: evaluation });
  assert.equal(rankedStatus.excluded, true);
  assert.match(rankedStatus.reason ?? '', /\$999\/mo|Sandbox GM/i);
});

test('Standard VIP tiers (celestial_sovereign) remain eligible for Ranked PvP and Leaderboards', () => {
  const { nextState } = activateVipSubscription(
    INITIAL_VIP_SUBSCRIPTION_STATE,
    'celestial_sovereign',
    'monthly',
    '2026-12-27'
  );
  const evaluation = evaluateVipSubscription(nextState, '2026-12-27');
  assert.equal(evaluation.isSandboxGmActive, false);
  assert.equal(isCommanderExcludedFromRanked({ vipEvaluation: evaluation }).excluded, false);
});
