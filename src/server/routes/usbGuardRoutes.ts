/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Express } from 'express';
import {
  DEFAULT_OPERATOR_SESSION_TTL_MS,
  buildClearSessionCookieHeader,
  createAuditEntry,
} from '../../game/serverAuth';
import {
  ChargeSafeActionType,
  USB_HARDWARE_PERMISSIONS_POLICY,
  applyChargeSafeAction,
  createDefaultChargeSafeState,
  normalizeUsbThreatKind,
} from '../../game/usbJuiceJackGuard';
import { isHttpsRequest } from '../securityHeaders';
import type { ServerContext } from '../types';

const ALLOWED_USB_GUARD_ACTIONS = new Set<ChargeSafeActionType>([
  'lock',
  'unlock',
  'emergency_revoke',
  'report_anomaly',
]);

export function registerUsbGuardRoutes(app: Express, ctx: ServerContext): void {
  app.get('/api/online/security/usb-guard', (req, res) => {
    const session = ctx.requireAuthenticatedSession(req, res);
    if (!session) return;

    if (!ctx.store.chargeSafeLocks) {
      ctx.store.chargeSafeLocks = {};
    }
    const chargeSafeState =
      ctx.store.chargeSafeLocks[session.commanderId] ?? createDefaultChargeSafeState();

    res.json({
      ok: true,
      commanderId: session.commanderId,
      chargeSafeState,
      permissionsPolicy: USB_HARDWARE_PERMISSIONS_POLICY,
      protectedMutatingDomains: [
        'economy_transactions',
        'marketplace_trades',
        'castle_upgrades',
        'troop_purchases',
        'vip_activation_and_stipends',
        'account_export_and_erasure',
      ],
    });
  });

  app.post('/api/online/security/usb-guard', async (req, res) => {
    const session = ctx.requireAuthenticatedSession(req, res);
    if (!session) return;

    const body = (req.body || {}) as {
      action?: string;
      threatKind?: string;
      reason?: string;
    };

    const action = typeof body.action === 'string' ? body.action.trim() : '';
    if (!ALLOWED_USB_GUARD_ACTIONS.has(action as ChargeSafeActionType)) {
      res.status(400).json({
        ok: false,
        error:
          'Invalid USB guard action. Expected one of: lock, unlock, emergency_revoke, report_anomaly.',
      });
      return;
    }

    const typedAction = action as ChargeSafeActionType;
    const threatKind = normalizeUsbThreatKind(body.threatKind);
    const reason = typeof body.reason === 'string' ? body.reason : undefined;

    if (!ctx.store.chargeSafeLocks) {
      ctx.store.chargeSafeLocks = {};
    }

    const nextState = applyChargeSafeAction({
      current: ctx.store.chargeSafeLocks[session.commanderId],
      action: typedAction,
      threatKind,
      reason,
    });
    ctx.store.chargeSafeLocks[session.commanderId] = nextState;

    let sessionRevoked = false;
    if (typedAction === 'emergency_revoke') {
      const remainingTtlMs = Math.max(
        60_000,
        Date.parse(session.expiresAtIso) - Date.now() || DEFAULT_OPERATOR_SESSION_TTL_MS
      );
      await ctx.coordinationStore.revokeSession(session.sessionId, remainingTtlMs);
      res.setHeader('Set-Cookie', buildClearSessionCookieHeader(isHttpsRequest(req)));
      sessionRevoked = true;
    }

    ctx.appendAuditEntry(
      createAuditEntry({
        eventType: typedAction === 'report_anomaly' ? 'USB_GUARD_ALERT' : 'CHARGE_SAFE_LOCKDOWN',
        actorEmail: session.email,
        actorRole: session.role,
        outcome: 'allowed',
        detail: `USB Guard action=${typedAction} kind=${threatKind} locked=${nextState.locked} sessionRevoked=${sessionRevoked} reason=${nextState.reason ?? 'unlocked'}`,
      })
    );
    ctx.persistStoreToDisk(ctx.store);

    res.json({
      ok: true,
      commanderId: session.commanderId,
      action: typedAction,
      sessionRevoked,
      chargeSafeState: nextState,
      permissionsPolicy: USB_HARDWARE_PERMISSIONS_POLICY,
    });
  });
}
