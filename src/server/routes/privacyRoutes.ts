/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'node:crypto';
import type { Express } from 'express';
import { buildClearSessionCookieHeader, createAuditEntry } from '../../game/serverAuth';
import { encryptJsonEnvelope } from '../../game/cryptoEnvelope';
import { isPostgresConfigured } from '../../db/index.ts';
import { deleteUserDataForUid } from '../../db/users.ts';
import { isHttpsRequest } from '../securityHeaders';
import type { ServerContext } from '../types';

function ticketBelongsToSession(
  ticket: { commanderId?: string; senderEmail: string },
  session: { commanderId: string; email: string }
): boolean {
  if (ticket.commanderId) {
    return ticket.commanderId === session.commanderId;
  }
  const normalizedSessionEmail = session.email.trim().toLowerCase();
  if (!normalizedSessionEmail || normalizedSessionEmail === 'guest@voxelrealms.example') {
    return false;
  }
  return ticket.senderEmail.trim().toLowerCase() === normalizedSessionEmail;
}

export function registerPrivacyRoutes(app: Express, ctx: ServerContext): void {
  app.get('/api/online/account/export', async (req, res) => {
    const session = ctx.requireAuthenticatedSession(req, res);
    if (!session) return;
    if (!ctx.requireChargeSafeUnlocked(req, res, session.commanderId)) return;

    const commander = ctx.store.commanders[session.commanderId] ?? null;
    let economy = ctx.store.economyAccounts?.[session.commanderId] ?? null;
    if (ctx.economyService.backendKind === 'postgres') {
      try {
        economy = await ctx.economyService.getAccount(session.commanderId);
      } catch (error) {
        console.error('Failed to export PostgreSQL economy account during DSAR export:', error);
        res.status(503).json({
          ok: false,
          code: 'ECONOMY_BACKEND_UNAVAILABLE',
          error: 'Authoritative PostgreSQL economy store temporarily unavailable for DSAR export.',
        });
        return;
      }
    }
    const vipSubscription = ctx.store.vipSubscriptions?.[session.commanderId] ?? null;
    const heroes = ctx.store.heroesByCommander?.[session.commanderId] ?? [];
    const heroPity = ctx.store.heroPityByCommander?.[session.commanderId] ?? null;
    const resourceNodeStates =
      ctx.store.resourceNodeStateByCommander?.[session.commanderId] ?? null;
    const leaderboardEntry = ctx.store.leaderboardEntries?.[session.commanderId] ?? null;
    const chargeSafeState = ctx.store.chargeSafeLocks?.[session.commanderId] ?? null;
    const tickets = ctx.store.supportTickets.filter((t) => ticketBelongsToSession(t, session));

    const exportBundle = {
      exportedAtIso: new Date().toISOString(),
      account: {
        commanderId: session.commanderId,
        email: session.email,
        displayName: session.displayName,
        role: session.role,
      },
      commanderSnapshot: commander,
      economyAccount: economy,
      vipSubscription,
      heroes,
      heroPity,
      resourceNodeStates,
      leaderboardEntry,
      chargeSafeState,
      supportTickets: tickets,
      backingStores: {
        memoryAndDiskStore: 'included',
        economyBackend: ctx.economyService.backendKind,
        postgresqlConfigured: isPostgresConfigured(),
        firestoreClientSync: 'client_owned_or_user_scoped',
        gmailOAuthTokens: 'in_memory_browser_only_not_persisted_on_server',
      },
    };

    const wantsEncrypted = req.query.encrypted === 'true' && Boolean(ctx.encryptionKeyRing);
    if (wantsEncrypted && ctx.encryptionKeyRing) {
      const aadContext = `dsar-export:${session.commanderId}`;
      const encryptedEnvelope = encryptJsonEnvelope({
        payload: exportBundle,
        keyRing: ctx.encryptionKeyRing,
        purpose: 'dsar-export',
        aadContext,
      });
      res.json({
        ok: true,
        encrypted: true,
        algorithm: 'AES-256-GCM-HKDF-SHA256',
        aadContext,
        encryptedEnvelope,
      });
      return;
    }

    res.json({
      ok: true,
      ...exportBundle,
    });
  });

  app.delete('/api/online/account', async (req, res) => {
    const session = ctx.requireAuthenticatedSession(req, res);
    if (!session) return;
    if (!ctx.requireChargeSafeUnlocked(req, res, session.commanderId)) return;

    const dsrReceiptId = `dsr_${crypto.randomUUID().slice(0, 12)}`;
    const existedCommander = Boolean(ctx.store.commanders[session.commanderId]);
    const existedEconomy = Boolean(ctx.store.economyAccounts?.[session.commanderId]);
    const existedVip = Boolean(ctx.store.vipSubscriptions?.[session.commanderId]);
    const existedHeroes = Boolean(ctx.store.heroesByCommander?.[session.commanderId]?.length);
    const existedLeaderboard = Boolean(ctx.store.leaderboardEntries?.[session.commanderId]);
    const previousTicketsCount = ctx.store.supportTickets.length;

    delete ctx.store.commanders[session.commanderId];
    if (ctx.store.economyAccounts) {
      delete ctx.store.economyAccounts[session.commanderId];
    }
    if (ctx.store.vipSubscriptions) {
      delete ctx.store.vipSubscriptions[session.commanderId];
    }
    if (ctx.store.heroesByCommander) {
      delete ctx.store.heroesByCommander[session.commanderId];
    }
    if (ctx.store.heroPityByCommander) {
      delete ctx.store.heroPityByCommander[session.commanderId];
    }
    if (ctx.store.resourceNodeStateByCommander) {
      delete ctx.store.resourceNodeStateByCommander[session.commanderId];
    }
    if (ctx.store.leaderboardEntries) {
      delete ctx.store.leaderboardEntries[session.commanderId];
    }
    if (ctx.store.chargeSafeLocks) {
      delete ctx.store.chargeSafeLocks[session.commanderId];
    }
    ctx.store.supportTickets = ctx.store.supportTickets.filter(
      (t) => !ticketBelongsToSession(t, session)
    );
    const removedSupportTickets = previousTicketsCount - ctx.store.supportTickets.length;

    let sqlDeleted = false;
    let sqlStatus: 'deleted' | 'not_configured' | 'error' = 'not_configured';
    if (isPostgresConfigured()) {
      try {
        const sqlRes = await deleteUserDataForUid(session.commanderId);
        sqlDeleted = sqlRes.deleted;
        sqlStatus = 'deleted';
      } catch (err) {
        sqlStatus = 'error';
        console.warn(
          'Non-fatal PostgreSQL erasure warning during DELETE /api/online/account:',
          err
        );
      }
    }

    const remainingTtlMs = Math.max(
      60_000,
      Date.parse(session.expiresAtIso) - Date.now() || 3_600_000
    );
    await ctx.coordinationStore.revokeSession(session.sessionId, remainingTtlMs);

    ctx.appendAuditEntry(
      createAuditEntry({
        eventType: 'SESSION_LOGOUT',
        actorEmail: '[erased-subject]',
        actorRole: session.role,
        outcome: 'allowed',
        detail: `DSR erasure receipt ${dsrReceiptId} executed for subject ${session.commanderId} (commander=${existedCommander}, economy=${existedEconomy}, vip=${existedVip}, heroes=${existedHeroes}, leaderboard=${existedLeaderboard}, tickets=${removedSupportTickets}, sql=${sqlStatus})`,
      })
    );
    ctx.persistStoreToDisk(ctx.store);

    res.setHeader('Set-Cookie', buildClearSessionCookieHeader(isHttpsRequest(req)));
    res.json({
      ok: true,
      erased: true,
      dsrReceiptId,
      erasedAtIso: new Date().toISOString(),
      commanderId: session.commanderId,
      erasedRecords: {
        commanderProfile: existedCommander,
        economyLedger: existedEconomy,
        vipSubscription: existedVip,
        heroProgression: existedHeroes,
        leaderboardEntry: existedLeaderboard,
        supportTicketsRemoved: removedSupportTickets,
        postgresUser: sqlDeleted,
      },
      erasurePipelineStatus: {
        memoryAndDisk: 'erased_and_flushed',
        postgresql: sqlStatus,
        sessionCookie: 'revoked',
        serverSessionId: `revoked_in_${ctx.coordinationStore.backendKind}`,
        gmailOAuthTokens: 'none_stored_server_side',
        firebaseAuthAndFirestore: 'manual_or_client_sdk_deletion_required',
        securityAuditLogRetention: 'anonymized_subject_retained_for_compliance',
      },
    });
  });
}
