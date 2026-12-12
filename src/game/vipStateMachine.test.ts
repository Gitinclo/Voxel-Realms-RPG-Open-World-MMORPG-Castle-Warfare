/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_VIP_SUBSCRIPTION_STATE,
  VIP_TIER_CONFIGS,
  applyVipLifecycleEvent,
  canTransitionVipLifecycle,
  computeAnnualSavingsPct,
  evaluateVipSubscription,
  formatMinorUnitsUsd,
} from './vipSubscription';
import { computeVipWebhookSignature, verifyVipWebhookSignature } from '../server/routes/vipRoutes';

test('VIP 8-state lifecycle machine enforces transition matrix, monotonic timestamps, idempotency, and non-destructive downgrade', () => {
  assert.equal(canTransitionVipLifecycle('FREE', 'TRIALING'), true);
  assert.equal(canTransitionVipLifecycle('FREE', 'GRACE_PERIOD'), false);
  assert.equal(canTransitionVipLifecycle('EXPIRED', 'PAST_DUE'), false);
  assert.equal(canTransitionVipLifecycle('ACTIVE', 'GRACE_PERIOD'), true);
  assert.equal(canTransitionVipLifecycle('GRACE_PERIOD', 'EXPIRED'), true);

  // 1. Start Trial
  const t1 = applyVipLifecycleEvent(INITIAL_VIP_SUBSCRIPTION_STATE, {
    eventId: 'evt-trial-001',
    eventTimestampMs: 1_700_000_000_000,
    eventType: 'TRIAL_STARTED',
    targetTier: 'silver_vanguard',
    dateKey: '2026-12-01',
  });
  assert.equal(t1.applied, true);
  assert.equal(t1.nextStatus, 'TRIALING');
  assert.equal(evaluateVipSubscription(t1.nextState, '2026-12-01').isActiveSubscriber, true);

  // 2. Duplicate eventId is idempotent replay (no duplicate points)
  const replay = applyVipLifecycleEvent(t1.nextState, {
    eventId: 'evt-trial-001',
    eventTimestampMs: 1_700_000_000_000,
    eventType: 'TRIAL_STARTED',
    targetTier: 'silver_vanguard',
    dateKey: '2026-12-01',
  });
  assert.equal(replay.applied, false);
  assert.equal(replay.idempotentReplay, true);

  // 3. Out-of-order older timestamp is rejected
  const stale = applyVipLifecycleEvent(t1.nextState, {
    eventId: 'evt-stale-002',
    eventTimestampMs: 1_699_999_000_000,
    eventType: 'SUBSCRIPTION_ACTIVATED',
    targetTier: 'golden_immortal',
  });
  assert.equal(stale.applied, false);
  assert.ok(stale.rejectedReason?.includes('Out-of-order'));

  // 4. Activate Golden Immortal -> Enter Grace Period -> Non-destructive Expire
  const active = applyVipLifecycleEvent(t1.nextState, {
    eventId: 'evt-active-003',
    eventTimestampMs: 1_700_000_100_000,
    eventType: 'SUBSCRIPTION_ACTIVATED',
    targetTier: 'golden_immortal',
    billingCycle: 'monthly',
    dateKey: '2026-12-02',
  });
  assert.equal(active.applied, true);
  assert.equal(active.nextStatus, 'ACTIVE');
  const loyaltyAfterActivate = active.nextState.vipLoyaltyPoints;
  assert.ok(loyaltyAfterActivate > INITIAL_VIP_SUBSCRIPTION_STATE.vipLoyaltyPoints);

  const grace = applyVipLifecycleEvent(active.nextState, {
    eventId: 'evt-grace-004',
    eventTimestampMs: 1_700_000_200_000,
    eventType: 'PAYMENT_GRACE_ENTERED',
    graceDays: 5,
  });
  assert.equal(grace.applied, true);
  assert.equal(grace.nextStatus, 'GRACE_PERIOD');
  const graceEval = evaluateVipSubscription(grace.nextState, '2026-12-03');
  assert.equal(graceEval.isActiveSubscriber, true);
  assert.equal(graceEval.inGracePeriod, true);

  const expired = applyVipLifecycleEvent(grace.nextState, {
    eventId: 'evt-expire-005',
    eventTimestampMs: 1_700_000_300_000,
    eventType: 'SUBSCRIPTION_EXPIRED',
  });
  assert.equal(expired.applied, true);
  assert.equal(expired.nextStatus, 'EXPIRED');
  const expiredEval = evaluateVipSubscription(expired.nextState, '2026-12-09');
  assert.equal(expiredEval.isActiveSubscriber, false);
  assert.equal(expiredEval.tierConfig.id, 'free');
  // Non-destructive downgrade preserves loyalty points
  assert.equal(expired.nextState.vipLoyaltyPoints, loyaltyAfterActivate);
});

test('VIP integer minor-unit pricing and HMAC-SHA256 webhook signature replay verification', () => {
  assert.equal(formatMinorUnitsUsd(VIP_TIER_CONFIGS.silver_vanguard.monthlyPriceCents), '$4.99');
  assert.equal(
    formatMinorUnitsUsd(VIP_TIER_CONFIGS.celestial_sovereign.annualPriceCents),
    '$191.88'
  );
  assert.equal(computeAnnualSavingsPct(VIP_TIER_CONFIGS.silver_vanguard), 20);

  const secret = 'test-webhook-signing-secret-at-least-32-chars';
  const nowMs = 1_765_000_000_000;
  const tsSec = String(Math.floor(nowMs / 1_000));
  const rawBody = Buffer.from(
    JSON.stringify({ eventId: 'wh-1', eventType: 'SUBSCRIPTION_RENEWED' }),
    'utf8'
  );
  const sig = computeVipWebhookSignature({ timestampSec: tsSec, rawBody, secret });

  assert.equal(
    verifyVipWebhookSignature({
      signatureHeader: `sha256=${sig}`,
      timestampHeader: tsSec,
      rawBody,
      secret,
      nowMs,
    }).valid,
    true
  );

  // Tampered body rejected
  assert.equal(
    verifyVipWebhookSignature({
      signatureHeader: `sha256=${sig}`,
      timestampHeader: tsSec,
      rawBody: Buffer.from('{"eventId":"wh-1","eventType":"SUBSCRIPTION_REVOKED"}', 'utf8'),
      secret,
      nowMs,
    }).valid,
    false
  );

  // Expired timestamp (>5 min replay window) rejected
  assert.equal(
    verifyVipWebhookSignature({
      signatureHeader: `sha256=${sig}`,
      timestampHeader: tsSec,
      rawBody,
      secret,
      nowMs: nowMs + 6 * 60 * 1_000,
    }).valid,
    false
  );
});
