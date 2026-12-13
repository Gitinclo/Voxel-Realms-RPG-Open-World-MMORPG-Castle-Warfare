/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'node:crypto';
import type { Express } from 'express';
import {
  DEFAULT_OPERATOR_SESSION_TTL_MS,
  buildClearSessionCookieHeader,
  buildSessionSetCookieHeader,
  createAuditEntry,
  issueSessionTokenForOperator,
  issueSessionTokenForPlayer,
  issueSessionTokenFromVerifiedFirebaseUser,
} from '../../game/serverAuth';
import { verifyFirebaseBearerToken } from '../../middleware/auth.ts';
import { getOrCreateUser } from '../../db/users.ts';
import { isHttpsRequest } from '../securityHeaders';
import type { ServerContext } from '../types';

export function registerAuthRoutes(app: Express, ctx: ServerContext): void {
  app.get('/api/auth/session', (req, res) => {
    const session = ctx.resolveRequestSession(req);
    res.json({
      ok: true,
      authenticated: Boolean(session),
      session,
      securityMode: {
        isProduction: ctx.securityConfig.isProduction,
        operatorLoginConfigured: Boolean(ctx.securityConfig.adminPasskey),
        ephemeralDevPasskeyActive: ctx.securityConfig.ephemeralDevPasskeyGenerated,
      },
    });
  });

  app.post('/api/auth/firebase-exchange', async (req, res) => {
    const verified = await verifyFirebaseBearerToken(req.headers.authorization);
    if (!verified.ok) {
      ctx.appendAuditEntry(
        createAuditEntry({
          eventType: 'ADMIN_LOGIN_FAILED',
          actorEmail: 'anonymous',
          actorRole: 'anonymous',
          outcome: 'denied',
          detail: `Firebase ID token exchange rejected: ${verified.error}`,
        })
      );
      res.status(401).json({ ok: false, error: verified.error });
      return;
    }

    const decoded = verified.decoded;
    const result = issueSessionTokenFromVerifiedFirebaseUser({
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: Boolean(decoded.email_verified),
      displayName: typeof decoded.name === 'string' ? decoded.name : undefined,
      roster: ctx.store.moderatedPlayers,
      secret: ctx.securityConfig.sessionSecret,
      allowGodMode: ctx.securityConfig.allowProductionGodMode,
    });

    if (!result.ok) {
      ctx.appendAuditEntry(
        createAuditEntry({
          eventType: 'ADMIN_LOGIN_FAILED',
          actorEmail: (decoded.email || 'anonymous').toLowerCase(),
          actorRole: 'anonymous',
          outcome: 'denied',
          detail: result.error,
        })
      );
      ctx.persistStoreToDisk(ctx.store);
      res.status(result.statusCode).json({ ok: false, error: result.error });
      return;
    }

    if (process.env.SQL_HOST && process.env.SQL_USER && process.env.SQL_DB_NAME) {
      getOrCreateUser(decoded.uid, result.session.email, result.session.displayName).catch(
        (err) => {
          console.warn('Non-fatal PostgreSQL user sync warning during auth exchange:', err);
        }
      );
    }

    res.setHeader('Set-Cookie', buildSessionSetCookieHeader(result.token, isHttpsRequest(req)));

    ctx.appendAuditEntry(
      createAuditEntry({
        eventType: result.session.permissions.canAccessGmConsole
          ? 'ADMIN_LOGIN_SUCCESS'
          : 'PLAYER_SESSION_ISSUED',
        actorEmail: result.session.email,
        actorRole: result.session.role,
        outcome: 'allowed',
        detail: `Verified Firebase Google session exchanged for ${result.session.email} (Clearance Lv.${result.session.clearanceLevel})`,
      })
    );
    ctx.persistStoreToDisk(ctx.store);

    res.json({
      ok: true,
      authenticated: true,
      authSource: 'firebase_id_token',
      session: result.session,
    });
  });

  const MAX_ISSUED_GUEST_IDS = 50_000;
  const issuedGuestIds = new Set<string>();

  const trackIssuedGuestId = (commanderId: string): void => {
    if (issuedGuestIds.size >= MAX_ISSUED_GUEST_IDS) {
      const oldest = issuedGuestIds.values().next().value;
      if (oldest) {
        issuedGuestIds.delete(oldest);
      }
    }
    issuedGuestIds.add(commanderId);
  };

  const guestIdAlreadyExists = (candidateId: string): boolean =>
    issuedGuestIds.has(candidateId) ||
    Boolean(ctx.store.commanders[candidateId]) ||
    Boolean(ctx.store.economyAccounts?.[candidateId]) ||
    Boolean(ctx.store.vipSubscriptions?.[candidateId]) ||
    Boolean(ctx.store.heroesByCommander?.[candidateId]) ||
    Boolean(ctx.store.leaderboardEntries?.[candidateId]) ||
    Boolean(ctx.store.chargeSafeLocks?.[candidateId]);

  app.post('/api/auth/player-session', (req, res) => {
    const body = (req.body || {}) as {
      commanderId?: string;
      displayName?: string;
    };

    const existingSession = ctx.resolveRequestSession(req);
    let targetCommanderId: string;

    if (existingSession && existingSession.commanderId.startsWith('guest-')) {
      targetCommanderId = existingSession.commanderId;
    } else {
      if (typeof body.commanderId === 'string' && body.commanderId.trim().length > 0) {
        const cleaned = body.commanderId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
        const normalizedCandidate = cleaned.startsWith('guest-') ? cleaned : `guest-${cleaned}`;
        if (cleaned && guestIdAlreadyExists(normalizedCandidate)) {
          ctx.appendAuditEntry(
            createAuditEntry({
              eventType: 'AUTHZ_DENIED',
              actorEmail: 'anonymous',
              actorRole: 'anonymous',
              outcome: 'denied',
              detail: `Blocked unauthenticated guest takeover attempt for ${normalizedCandidate}`,
            })
          );
          res.status(403).json({
            ok: false,
            error: 'Cannot claim an existing guest commanderId without its signed session cookie.',
          });
          return;
        }
      }
      // Always generate a fresh cryptographically random 96-bit guest commanderId for unauthenticated callers.
      targetCommanderId = `guest-${crypto.randomBytes(12).toString('hex')}`;
    }

    const issued = issueSessionTokenForPlayer({
      commanderId: targetCommanderId,
      displayName: body.displayName || 'Guest Vanguard',
      secret: ctx.securityConfig.sessionSecret,
    });
    trackIssuedGuestId(issued.session.commanderId);

    res.setHeader('Set-Cookie', buildSessionSetCookieHeader(issued.token, isHttpsRequest(req)));

    ctx.appendAuditEntry(
      createAuditEntry({
        eventType: 'PLAYER_SESSION_ISSUED',
        actorEmail: issued.session.email,
        actorRole: 'player',
        outcome: 'allowed',
        detail: `Issued scoped guest session (Clearance Lv.1) for ${issued.session.commanderId}`,
      })
    );
    ctx.persistStoreToDisk(ctx.store);

    res.json({
      ok: true,
      authenticated: true,
      session: issued.session,
    });
  });

  app.post('/api/auth/admin-login', (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const lockoutKey = `${clientIp}:admin-login`;
    const lockStatus = ctx.loginLockoutGuard.isLocked(lockoutKey);
    if (lockStatus.locked) {
      res.setHeader('Retry-After', String(lockStatus.retryAfterSec));
      res.status(429).json({
        ok: false,
        error: `Too many failed operator login attempts. Account locked for ${lockStatus.retryAfterSec}s.`,
      });
      return;
    }

    const body = (req.body || {}) as { email?: string; passkey?: string };
    const result = issueSessionTokenForOperator({
      email: body.email || '',
      passkey: body.passkey || '',
      configuredPasskey: ctx.securityConfig.adminPasskey,
      roster: ctx.store.moderatedPlayers,
      secret: ctx.securityConfig.sessionSecret,
      allowGodMode: ctx.securityConfig.allowProductionGodMode,
    });

    if (!result.ok) {
      if (result.statusCode === 401 || result.statusCode === 403) {
        const failInfo = ctx.loginLockoutGuard.recordFailure(lockoutKey);
        if (failInfo.lockedNow) {
          res.setHeader('Retry-After', String(failInfo.retryAfterSec));
        }
      }
      ctx.appendAuditEntry(
        createAuditEntry({
          eventType: 'ADMIN_LOGIN_FAILED',
          actorEmail: (body.email || 'anonymous').trim().toLowerCase() || 'anonymous',
          actorRole: 'anonymous',
          outcome: 'denied',
          detail: result.error,
        })
      );
      ctx.persistStoreToDisk(ctx.store);
      res.status(result.statusCode).json({
        ok: false,
        error: result.error,
      });
      return;
    }

    ctx.loginLockoutGuard.recordSuccess(lockoutKey);
    res.setHeader(
      'Set-Cookie',
      buildSessionSetCookieHeader(
        result.token,
        isHttpsRequest(req),
        Math.floor(DEFAULT_OPERATOR_SESSION_TTL_MS / 1000)
      )
    );

    ctx.appendAuditEntry(
      createAuditEntry({
        eventType: 'ADMIN_LOGIN_SUCCESS',
        actorEmail: result.session.email,
        actorRole: result.session.role,
        outcome: 'allowed',
        detail: `Operator session minted for ${result.session.email} (Clearance Lv.${result.session.clearanceLevel})`,
      })
    );
    ctx.persistStoreToDisk(ctx.store);

    res.json({
      ok: true,
      authenticated: true,
      session: result.session,
    });
  });

  app.post('/api/auth/logout', async (req, res) => {
    const session = ctx.resolveRequestSession(req);
    res.setHeader('Set-Cookie', buildClearSessionCookieHeader(isHttpsRequest(req)));
    if (session) {
      const remainingTtlMs = Math.max(
        60_000,
        Date.parse(session.expiresAtIso) - Date.now() || DEFAULT_OPERATOR_SESSION_TTL_MS
      );
      await ctx.coordinationStore.revokeSession(session.sessionId, remainingTtlMs);
      ctx.appendAuditEntry(
        createAuditEntry({
          eventType: 'SESSION_LOGOUT',
          actorEmail: session.email,
          actorRole: session.role,
          outcome: 'allowed',
          detail: `Signed out and revoked verified session ${session.sessionId}`,
        })
      );
      ctx.persistStoreToDisk(ctx.store);
    }
    res.json({ ok: true, authenticated: false, session: null, sessionRevoked: Boolean(session) });
  });
}
