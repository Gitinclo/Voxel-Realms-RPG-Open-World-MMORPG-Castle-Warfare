/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Server-Authoritative VIP Entitlement & Signed Billing Webhook Routes
 *  - GET  /api/online/vip/status   : Returns authoritative VIP lifecycle state & evaluation
 *  - POST /api/online/vip/activate : Authoritative tier activation with idempotency & diamond debit
 *  - POST /api/online/vip/stipend  : Authoritative daily VIP stipend claim with calendar-day dedupe
 *  - POST /api/online/vip/webhook  : Raw-body HMAC-SHA256 signed billing webhook (5-min replay window)
 */

import crypto from 'node:crypto';
import type { Express, Request } from 'express';
import { createAuditEntry } from '../../game/serverAuth';
import { LedgerResourceKey, applyAuthoritativeEconomyTransaction } from '../../game/economyLedger';
import { extractNewLedgerEntries } from '../economyService';
import {
  BillingCycle,
  INITIAL_VIP_SUBSCRIPTION_STATE,
  PersistedVipSubscriptionState,
  VIP_TIER_CONFIGS,
  VipBillingEventType,
  VipTierId,
  applyVipLifecycleEvent,
  claimVipDailyStipend,
  evaluateVipSubscription,
} from '../../game/vipSubscription';
import type { ServerContext } from '../types';

export const VIP_WEBHOOK_REPLAY_WINDOW_MS = 5 * 60 * 1_000; // 5 minutes

export interface RawBodyRequest extends Request {
  rawBody?: Buffer;
}

const VALID_VIP_TIERS = new Set<VipTierId>([
  'free',
  'silver_vanguard',
  'golden_immortal',
  'celestial_sovereign',
  'gm_sovereign',
]);

const VALID_BILLING_CYCLES = new Set<BillingCycle>(['monthly', 'annual']);

const VALID_WEBHOOK_EVENTS = new Set<VipBillingEventType>([
  'TRIAL_STARTED',
  'SUBSCRIPTION_ACTIVATED',
  'SUBSCRIPTION_RENEWED',
  'PAYMENT_GRACE_ENTERED',
  'PAYMENT_PAST_DUE',
  'SUBSCRIPTION_CANCELED',
  'SUBSCRIPTION_EXPIRED',
  'SUBSCRIPTION_REVOKED',
]);

export function computeVipWebhookSignature(params: {
  timestampSec: string;
  rawBody: Buffer | string;
  secret: string;
}): string {
  const payload = Buffer.isBuffer(params.rawBody)
    ? params.rawBody
    : Buffer.from(params.rawBody, 'utf8');
  const signedInput = Buffer.concat([Buffer.from(`${params.timestampSec}.`, 'utf8'), payload]);
  return crypto.createHmac('sha256', params.secret).update(signedInput).digest('hex');
}

export function verifyVipWebhookSignature(params: {
  signatureHeader: string | undefined;
  timestampHeader: string | undefined;
  rawBody: Buffer;
  secret: string;
  nowMs?: number;
}): { valid: boolean; reason?: string; timestampMs?: number } {
  if (!params.secret || params.secret.trim().length < 16) {
    return { valid: false, reason: 'Server webhook secret is not configured.' };
  }
  const tsStr = (params.timestampHeader || '').trim();
  const sigRaw = (params.signatureHeader || '').trim().replace(/^sha256=/i, '');
  if (!tsStr || !/^\d{9,13}$/.test(tsStr)) {
    return { valid: false, reason: 'Missing or invalid X-Voxel-Webhook-Timestamp header.' };
  }
  if (!sigRaw || !/^[0-9a-f]{64}$/i.test(sigRaw)) {
    return { valid: false, reason: 'Missing or malformed X-Voxel-Webhook-Signature header.' };
  }

  const tsNum = Number(tsStr);
  const timestampMs = tsStr.length <= 10 ? tsNum * 1_000 : tsNum;
  const nowMs = params.nowMs ?? Date.now();
  if (Math.abs(nowMs - timestampMs) > VIP_WEBHOOK_REPLAY_WINDOW_MS) {
    return { valid: false, reason: 'Webhook timestamp outside 5-minute replay protection window.' };
  }

  const expectedHex = computeVipWebhookSignature({
    timestampSec: tsStr,
    rawBody: params.rawBody,
    secret: params.secret,
  });
  const a = Buffer.from(sigRaw.toLowerCase(), 'hex');
  const b = Buffer.from(expectedHex.toLowerCase(), 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, reason: 'HMAC-SHA256 webhook signature mismatch.' };
  }

  return { valid: true, timestampMs };
}

function getOrCreateCommanderVipState(
  ctx: ServerContext,
  commanderId: string
): PersistedVipSubscriptionState {
  if (!ctx.store.vipSubscriptions) {
    ctx.store.vipSubscriptions = {};
  }
  if (!ctx.store.vipSubscriptions[commanderId]) {
    ctx.store.vipSubscriptions[commanderId] = {
      ...INITIAL_VIP_SUBSCRIPTION_STATE,
      processedEventIds: [],
    };
  }
  return ctx.store.vipSubscriptions[commanderId];
}

function serializeVipResponse(state: PersistedVipSubscriptionState, dateKey: string) {
  const evaluation = evaluateVipSubscription(state, dateKey);
  return {
    vipState: state,
    lifecycleStatus: evaluation.lifecycleStatus,
    effectiveTier: evaluation.tierConfig.id,
    effectiveRank: evaluation.tierConfig.rank,
    isActiveSubscriber: evaluation.isActiveSubscriber,
    isSandboxGmActive: evaluation.isSandboxGmActive,
    excludedFromRankedPvpAndLeaderboards: Boolean(
      evaluation.tierConfig.excludedFromRankedPvpAndLeaderboards
    ),
    inGracePeriod: evaluation.inGracePeriod,
    canClaimDailyStipend: evaluation.canClaimDailyStipend,
    vipLoyaltyLevel: evaluation.vipLoyaltyLevel,
    loyaltyCombatBonusPct: evaluation.loyaltyCombatBonusPct,
    multipliers: {
      cultivation: evaluation.totalEffectiveCultivationMultiplier,
      gather: evaluation.totalEffectiveGatherMultiplier,
      combat: evaluation.totalEffectiveCombatMultiplier,
      castleDiscount: evaluation.castleDiscountMultiplier,
    },
  };
}

export function registerVipRoutes(app: Express, ctx: ServerContext): void {
  app.get('/api/online/vip/status', (req, res) => {
    const session = ctx.requireAuthenticatedSession(req, res);
    if (!session) return;

    const dateKey = new Date().toISOString().slice(0, 10);
    const vipState = getOrCreateCommanderVipState(ctx, session.commanderId);
    res.json({
      ok: true,
      commanderId: session.commanderId,
      dateKey,
      ...serializeVipResponse(vipState, dateKey),
    });
  });

  app.post('/api/online/vip/activate', async (req, res) => {
    const session = ctx.requireAuthenticatedSession(req, res);
    if (!session) return;
    if (!ctx.requireChargeSafeUnlocked(req, res, session.commanderId)) return;

    const body = (req.body || {}) as {
      tierId?: unknown;
      billingCycle?: unknown;
      idempotencyKey?: unknown;
    };

    const tierId = typeof body.tierId === 'string' ? (body.tierId as VipTierId) : null;
    const billingCycle =
      typeof body.billingCycle === 'string' ? (body.billingCycle as BillingCycle) : 'monthly';
    const rawIdempotencyKey =
      typeof body.idempotencyKey === 'string' ? body.idempotencyKey.trim() : '';

    if (rawIdempotencyKey.length < 8 || rawIdempotencyKey.length > 128) {
      res.status(400).json({
        ok: false,
        error: 'A deterministic idempotencyKey (8..128 characters) is required for VIP activation.',
      });
      return;
    }
    const idempotencyKey = rawIdempotencyKey;

    if (!tierId || !VALID_VIP_TIERS.has(tierId)) {
      res.status(400).json({ ok: false, error: 'Invalid VIP tierId.' });
      return;
    }
    if (!VALID_BILLING_CYCLES.has(billingCycle)) {
      res
        .status(400)
        .json({ ok: false, error: 'Invalid billingCycle; expected monthly or annual.' });
      return;
    }

    await ctx.withCommanderLock(session.commanderId, async () => {
      const nowMs = Date.now();
      const dateKey = new Date(nowMs).toISOString().slice(0, 10);
      const prevState = getOrCreateCommanderVipState(ctx, session.commanderId);
      const config = VIP_TIER_CONFIGS[tierId];
      const diamondCost =
        billingCycle === 'annual' ? config.annualDiamondCost : config.monthlyDiamondCost;

      // Replay check before mutating economy
      if ((prevState.processedEventIds ?? []).includes(idempotencyKey)) {
        res.json({
          ok: true,
          idempotentReplay: true,
          commanderId: session.commanderId,
          ...serializeVipResponse(prevState, dateKey),
        });
        return;
      }

      // Validate VIP lifecycle transition BEFORE debiting diamonds to guarantee zero currency loss on 409
      const transition = applyVipLifecycleEvent(prevState, {
        eventId: idempotencyKey,
        eventTimestampMs: Math.max(nowMs, (prevState.lastEventTimestampMs ?? 0) + 1),
        eventType: tierId === 'free' ? 'SUBSCRIPTION_CANCELED' : 'SUBSCRIPTION_ACTIVATED',
        targetTier: tierId,
        billingCycle,
        dateKey,
      });

      if (!transition.applied && !transition.idempotentReplay) {
        res.status(409).json({
          ok: false,
          error: transition.rejectedReason || 'VIP lifecycle transition rejected.',
        });
        return;
      }

      try {
        // Debit diamond cost authoritatively via the economy ledger for paid tiers
        if (tierId !== 'free' && diamondCost > 0n) {
          const debit = await ctx.economyService.mutateAccount({
            commanderId: session.commanderId,
            mutate: (currentAccount) => {
              const prevLen = currentAccount.ledger.length;
              const txResult = applyAuthoritativeEconomyTransaction(currentAccount, {
                idempotencyKey: `vip-debit:${idempotencyKey}`,
                resource: 'diamonds',
                direction: 'debit',
                amountWire: diamondCost.toString(),
                reason: 'VIP_DIAMOND_COVENANT',
                isPrivilegedStaff: session.permissions.canUseGodmodeAndCheats,
                serverAuthorizedCredit: false,
              });
              return {
                ok: txResult.ok,
                replayed: txResult.ok ? txResult.replayed : false,
                account: txResult.ok ? txResult.account : undefined,
                newEntries: txResult.ok ? extractNewLedgerEntries(prevLen, txResult.account) : [],
                result: txResult,
              };
            },
          });
          if (!debit.result.ok) {
            res.status(409).json({
              ok: false,
              error: debit.result.error || 'Insufficient Diamonds in authoritative economy ledger.',
            });
            return;
          }
        }

        // Credit instant activation bonus diamonds BEFORE committing processedEventIds
        // so a transient DB error remains safely retryable via deterministic idempotency keys.
        if (transition.instantBonusDiamonds > 0n) {
          const bonusCredit = await ctx.economyService.mutateAccount({
            commanderId: session.commanderId,
            mutate: (currentAccount) => {
              const prevLen = currentAccount.ledger.length;
              const txResult = applyAuthoritativeEconomyTransaction(currentAccount, {
                idempotencyKey: `vip-bonus:${idempotencyKey}`,
                resource: 'diamonds',
                direction: 'credit',
                amountWire: transition.instantBonusDiamonds.toString(),
                reason: 'VIP_DIAMOND_COVENANT',
                isPrivilegedStaff: session.permissions.canUseGodmodeAndCheats,
                serverAuthorizedCredit: true,
              });
              return {
                ok: txResult.ok,
                replayed: txResult.ok ? txResult.replayed : false,
                account: txResult.ok ? txResult.account : undefined,
                newEntries: txResult.ok ? extractNewLedgerEntries(prevLen, txResult.account) : [],
                result: txResult,
              };
            },
          });
          if (!bonusCredit.result.ok) {
            res.status(503).json({
              ok: false,
              code: 'ECONOMY_BACKEND_UNAVAILABLE',
              error:
                'Failed to credit VIP instant activation bonus. Retry safely with the same idempotencyKey.',
            });
            return;
          }
        }
      } catch (error) {
        console.error('Failed to process authoritative VIP activation:', error);
        res.status(503).json({
          ok: false,
          code: 'ECONOMY_BACKEND_UNAVAILABLE',
          error:
            'Authoritative economy ledger temporarily unavailable. Retry safely with the same idempotencyKey.',
        });
        return;
      }

      ctx.store.vipSubscriptions![session.commanderId] = transition.nextState;
      if (ctx.store.commanders[session.commanderId]) {
        const evaluated = evaluateVipSubscription(transition.nextState, dateKey);
        ctx.store.commanders[session.commanderId].vipTier = evaluated.tierConfig.rank;
        ctx.store.commanders[session.commanderId].updatedAtIso = new Date(nowMs).toISOString();
      }

      ctx.appendAuditEntry(
        createAuditEntry({
          eventType: 'VIP_ENTITLEMENT_UPDATED',
          actorEmail: session.email,
          actorRole: session.role,
          outcome: 'allowed',
          detail: `Commander ${session.commanderId} transitioned VIP ${transition.previousStatus}->${transition.nextStatus} (tier=${tierId}, cycle=${billingCycle})`,
        })
      );
      ctx.persistStoreToDisk(ctx.store);

      res.json({
        ok: true,
        idempotentReplay: transition.idempotentReplay,
        commanderId: session.commanderId,
        instantBonusDiamondsWire: transition.instantBonusDiamonds.toString(),
        pointsAdded: transition.pointsAdded,
        ...serializeVipResponse(transition.nextState, dateKey),
      });
    });
  });

  app.post('/api/online/vip/stipend', async (req, res) => {
    const session = ctx.requireAuthenticatedSession(req, res);
    if (!session) return;
    if (!ctx.requireChargeSafeUnlocked(req, res, session.commanderId)) return;

    await ctx.withCommanderLock(session.commanderId, async () => {
      const nowIso = new Date().toISOString();
      const dateKey = nowIso.slice(0, 10);
      const prevState = getOrCreateCommanderVipState(ctx, session.commanderId);
      const claim = claimVipDailyStipend(prevState, dateKey);

      if (!claim.claimed) {
        res.status(409).json({
          ok: false,
          error: `Daily VIP stipend already claimed for ${dateKey}.`,
          ...serializeVipResponse(prevState, dateKey),
        });
        return;
      }

      const stipendDeltas: Array<[LedgerResourceKey, bigint]> = [
        ['diamonds', claim.stipend.diamonds],
        ['wood', claim.stipend.resources.wood],
        ['steel', claim.stipend.resources.steel],
        ['copper', claim.stipend.resources.copper],
        ['grain', claim.stipend.resources.grain],
        ['oil', claim.stipend.resources.oil],
      ];

      try {
        for (const [resource, amount] of stipendDeltas) {
          if (amount <= 0n) continue;
          const credit = await ctx.economyService.mutateAccount({
            commanderId: session.commanderId,
            mutate: (currentAccount) => {
              const prevLen = currentAccount.ledger.length;
              const txResult = applyAuthoritativeEconomyTransaction(currentAccount, {
                idempotencyKey: `vip-stipend:${session.commanderId}:${dateKey}:${resource}`,
                resource,
                direction: 'credit',
                amountWire: amount.toString(),
                reason: 'VIP_DAILY_STIPEND',
                isPrivilegedStaff: session.permissions.canUseGodmodeAndCheats,
                serverAuthorizedCredit: true,
              });
              return {
                ok: txResult.ok,
                replayed: txResult.ok ? txResult.replayed : false,
                account: txResult.ok ? txResult.account : undefined,
                newEntries: txResult.ok ? extractNewLedgerEntries(prevLen, txResult.account) : [],
                result: txResult,
              };
            },
          });
          if (!credit.result.ok) {
            res.status(503).json({
              ok: false,
              code: 'ECONOMY_BACKEND_UNAVAILABLE',
              error: 'Failed to credit daily VIP stipend. Please retry.',
            });
            return;
          }
        }
      } catch (error) {
        console.error('Failed to process authoritative VIP stipend:', error);
        res.status(503).json({
          ok: false,
          code: 'ECONOMY_BACKEND_UNAVAILABLE',
          error: 'Authoritative economy ledger temporarily unavailable. Please retry.',
        });
        return;
      }

      // Commit claimed date only after every stipend resource credit succeeded
      ctx.store.vipSubscriptions![session.commanderId] = claim.nextState;

      ctx.appendAuditEntry(
        createAuditEntry({
          eventType: 'VIP_ENTITLEMENT_UPDATED',
          actorEmail: session.email,
          actorRole: session.role,
          outcome: 'allowed',
          detail: `Commander ${session.commanderId} claimed daily VIP stipend for ${dateKey} (+${claim.pointsEarned} loyalty pts)`,
        })
      );
      ctx.persistStoreToDisk(ctx.store);

      res.json({
        ok: true,
        claimed: true,
        dateKey,
        pointsEarned: claim.pointsEarned,
        stipendDiamondsWire: claim.stipend.diamonds.toString(),
        ...serializeVipResponse(claim.nextState, dateKey),
      });
    });
  });

  app.post('/api/online/vip/webhook', (req, res) => {
    const rawReq = req as RawBodyRequest;
    const rawBody = rawReq.rawBody ?? Buffer.from(JSON.stringify(req.body ?? {}), 'utf8');

    const configuredWebhookSecret =
      ctx.vipWebhookSecret ?? process.env.VOXEL_VIP_WEBHOOK_SECRET?.trim() ?? '';
    if (
      ctx.securityConfig.isProduction &&
      (!configuredWebhookSecret ||
        configuredWebhookSecret.length < 16 ||
        configuredWebhookSecret === ctx.securityConfig.sessionSecret)
    ) {
      ctx.appendAuditEntry(
        createAuditEntry({
          eventType: 'AUTHZ_DENIED',
          actorEmail: 'billing-webhook',
          actorRole: 'anonymous',
          outcome: 'denied',
          detail:
            'VIP webhook rejected (fail-closed): dedicated VOXEL_VIP_WEBHOOK_SECRET not configured independently of sessionSecret.',
        })
      );
      res.status(503).json({
        ok: false,
        error: 'VIP billing webhook signing secret is not configured for production.',
      });
      return;
    }

    const webhookSecret = configuredWebhookSecret || ctx.securityConfig.sessionSecret;

    const sigCheck = verifyVipWebhookSignature({
      signatureHeader:
        typeof req.headers['x-voxel-webhook-signature'] === 'string'
          ? req.headers['x-voxel-webhook-signature']
          : undefined,
      timestampHeader:
        typeof req.headers['x-voxel-webhook-timestamp'] === 'string'
          ? req.headers['x-voxel-webhook-timestamp']
          : undefined,
      rawBody,
      secret: webhookSecret,
    });

    if (!sigCheck.valid) {
      ctx.appendAuditEntry(
        createAuditEntry({
          eventType: 'AUTHZ_DENIED',
          actorEmail: 'billing-webhook',
          actorRole: 'anonymous',
          outcome: 'denied',
          detail: `VIP webhook signature rejected: ${sigCheck.reason}`,
        })
      );
      res.status(401).json({ ok: false, error: sigCheck.reason });
      return;
    }

    const body = (req.body || {}) as {
      eventId?: unknown;
      eventType?: unknown;
      commanderId?: unknown;
      targetTier?: unknown;
      billingCycle?: unknown;
      eventTimestampMs?: unknown;
      graceDays?: unknown;
    };

    const eventId = typeof body.eventId === 'string' ? body.eventId.trim() : '';
    const eventType =
      typeof body.eventType === 'string' ? (body.eventType as VipBillingEventType) : null;
    const commanderId = typeof body.commanderId === 'string' ? body.commanderId.trim() : '';
    const targetTier =
      typeof body.targetTier === 'string' && VALID_VIP_TIERS.has(body.targetTier as VipTierId)
        ? (body.targetTier as VipTierId)
        : undefined;
    const billingCycle =
      typeof body.billingCycle === 'string' &&
      VALID_BILLING_CYCLES.has(body.billingCycle as BillingCycle)
        ? (body.billingCycle as BillingCycle)
        : undefined;
    const eventTimestampMs =
      typeof body.eventTimestampMs === 'number' && Number.isFinite(body.eventTimestampMs)
        ? body.eventTimestampMs
        : (sigCheck.timestampMs ?? Date.now());
    const graceDays =
      typeof body.graceDays === 'number' && Number.isFinite(body.graceDays)
        ? body.graceDays
        : undefined;

    if (!eventId || !commanderId || !eventType || !VALID_WEBHOOK_EVENTS.has(eventType)) {
      res.status(400).json({
        ok: false,
        error: 'Webhook requires valid eventId, commanderId, and eventType.',
      });
      return;
    }

    const prevState = getOrCreateCommanderVipState(ctx, commanderId);
    const dateKey = new Date(eventTimestampMs).toISOString().slice(0, 10);
    const transition = applyVipLifecycleEvent(prevState, {
      eventId,
      eventTimestampMs,
      eventType,
      targetTier,
      billingCycle,
      dateKey,
      graceDays,
    });

    if (transition.idempotentReplay) {
      res.json({
        ok: true,
        idempotentReplay: true,
        commanderId,
        lifecycleStatus: transition.nextStatus,
      });
      return;
    }

    if (!transition.applied) {
      res.status(409).json({
        ok: false,
        error: transition.rejectedReason || 'Illegal VIP webhook state transition.',
      });
      return;
    }

    ctx.store.vipSubscriptions![commanderId] = transition.nextState;
    if (ctx.store.commanders[commanderId]) {
      const evaluated = evaluateVipSubscription(transition.nextState, dateKey);
      ctx.store.commanders[commanderId].vipTier = evaluated.tierConfig.rank;
      ctx.store.commanders[commanderId].updatedAtIso = new Date().toISOString();
    }

    ctx.appendAuditEntry(
      createAuditEntry({
        eventType: 'VIP_WEBHOOK_VERIFIED',
        actorEmail: 'billing-webhook@voxelrealms.example',
        actorRole: 'player',
        outcome: 'allowed',
        detail: `Webhook ${eventType} (${eventId}) applied to ${commanderId}: ${transition.previousStatus}->${transition.nextStatus}`,
      })
    );
    ctx.persistStoreToDisk(ctx.store);

    res.json({
      ok: true,
      idempotentReplay: false,
      commanderId,
      previousStatus: transition.previousStatus,
      ...serializeVipResponse(transition.nextState, dateKey),
    });
  });
}
