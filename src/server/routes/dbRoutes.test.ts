/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import express, { type RequestHandler } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import type { AuthRequest } from '../../middleware/auth.ts';
import type { ServerContext } from '../types';
import { registerDbRoutes, type DbRouteDeps } from './dbRoutes';

function createMockServerContext(options?: { chargeSafeLocked?: boolean }) {
  const auditEntries: Array<Record<string, unknown>> = [];
  let persistCount = 0;

  const ctx = {
    store: {
      securityAuditLog: auditEntries,
    },
    opsCounters: {
      antiCheatSanitizedWrites: 0,
    },
    requireChargeSafeUnlocked: (_req: express.Request, res: express.Response) => {
      if (options?.chargeSafeLocked) {
        res.status(423).json({
          ok: false,
          error: 'Charge-Safe Lock active.',
        });
        return false;
      }
      return true;
    },
    appendAuditEntry: (entry: Record<string, unknown>) => {
      auditEntries.push(entry);
    },
    persistStoreToDisk: () => {
      persistCount += 1;
    },
  } as unknown as ServerContext;

  return {
    ctx,
    auditEntries,
    getPersistCount: () => persistCount,
  };
}

async function startDbRoutesHarness(
  deps: Partial<DbRouteDeps>,
  options?: { chargeSafeLocked?: boolean }
) {
  const app = express();
  app.use(express.json({ limit: '512kb' }));
  const mockCtx = createMockServerContext(options);

  const defaultAuth: RequestHandler = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ ok: false, error: 'Unauthorized: Missing token' });
      return;
    }
    const uid = authHeader.slice('Bearer '.length).trim();
    (req as AuthRequest).user = {
      uid,
      email: `${uid}@example.com`,
      name: `Commander ${uid}`,
    } as unknown as DecodedIdToken;
    next();
  };

  registerDbRoutes(app, mockCtx.ctx, {
    authMiddleware: defaultAuth,
    ...deps,
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  return {
    baseUrl,
    mockCtx,
    close: () =>
      new Promise<void>((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}

test('dbRoutes rejects unauthenticated requests with 401 across all /api/db/* endpoints', async () => {
  const harness = await startDbRoutesHarness({});
  try {
    for (const [method, endpoint] of [
      ['GET', '/api/db/profile'],
      ['PUT', '/api/db/profile'],
      ['GET', '/api/db/save'],
      ['PUT', '/api/db/save'],
      ['GET', '/api/db/tickets'],
      ['POST', '/api/db/tickets'],
    ] as const) {
      const res = await fetch(`${harness.baseUrl}${endpoint}`, { method });
      assert.equal(res.status, 401, `${method} ${endpoint} should return 401 without Bearer token`);
    }
  } finally {
    await harness.close();
  }
});

test('GET and PUT /api/db/profile handle happy path, anti-cheat clamping, and Charge-Safe 423 lock', async () => {
  const savedPatches: Array<Record<string, unknown>> = [];
  const harness = await startDbRoutesHarness({
    getOrCreateUser: async (uid, email, displayName) => ({
      id: 1,
      uid,
      email,
      displayName: displayName ?? 'Sovereign Vanguard',
      role: 'player',
      createdAt: new Date(),
      updatedAt: new Date(),
    }),
    getCommanderProfileForUid: async (uid) => ({
      user: {
        id: 1,
        uid,
        email: `${uid}@example.com`,
        displayName: 'Alpha',
        role: 'player',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      profile: {
        id: 10,
        userId: 1,
        commanderName: 'Alpha',
        allianceTag: 'SOL',
        castleLevel: 3,
        cultivationRealmIndex: 1,
        vipTier: 0,
        karma: 0,
        garrisonTroopsWire: '25000',
        discoveredCodexCount: 0,
        preferredRegion: 'asia-southeast1',
        activeSector: 'S1',
        updatedAt: new Date(),
      },
    }),
    getRealmSaveForUid: async () => ({
      id: 2,
      userId: 1,
      snapshotJson: JSON.stringify({ castleLevel: 3 }),
      version: 2,
      updatedAt: new Date('2026-11-15T00:00:00Z'),
    }),
    upsertCommanderProfileForUid: async (uid, email, displayName, patch) => {
      savedPatches.push(patch as Record<string, unknown>);
      return {
        user: {
          id: 1,
          uid,
          email,
          displayName: displayName ?? 'Alpha',
          role: 'player',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        profile: {
          id: 10,
          userId: 1,
          commanderName: patch.commanderName ?? 'Alpha',
          allianceTag: patch.allianceTag ?? 'SOL',
          castleLevel: patch.castleLevel ?? 3,
          cultivationRealmIndex: patch.cultivationRealmIndex ?? 1,
          vipTier: patch.vipTier ?? 0,
          karma: patch.karma ?? 0,
          garrisonTroopsWire: patch.garrisonTroopsWire ?? '25000',
          discoveredCodexCount: patch.discoveredCodexCount ?? 0,
          preferredRegion: patch.preferredRegion ?? 'asia-southeast1',
          activeSector: patch.activeSector ?? 'S1',
          updatedAt: new Date(),
        },
      };
    },
  });

  try {
    const getRes = await fetch(`${harness.baseUrl}/api/db/profile`, {
      headers: { Authorization: 'Bearer uid_player_1' },
    });
    assert.equal(getRes.status, 200);
    const getBody = (await getRes.json()) as {
      ok: boolean;
      hasRealmSave: boolean;
      user: { uid: string };
      profile: { castleLevel: number };
    };
    assert.equal(getBody.ok, true);
    assert.equal(getBody.hasRealmSave, true);
    assert.equal(getBody.user.uid, 'uid_player_1');
    assert.equal(getBody.profile.castleLevel, 3);

    // Attempt tampered VIP elevation & castle jump on PUT /api/db/profile
    const putRes = await fetch(`${harness.baseUrl}/api/db/profile`, {
      method: 'PUT',
      headers: {
        Authorization: 'Bearer uid_player_1',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        commanderName: 'Alpha',
        castleLevel: 99,
        vipTier: 3,
      }),
    });
    assert.equal(putRes.status, 200);
    const putBody = (await putRes.json()) as {
      ok: boolean;
      sanitizedFields: string[];
      profile: { castleLevel: number; vipTier: number };
    };
    assert.equal(putBody.ok, true);
    assert.ok(putBody.sanitizedFields.length > 0, 'Tampered fields must be flagged and clamped');
    assert.equal(putBody.profile.vipTier, 0);
    assert.ok(putBody.profile.castleLevel < 99);
    assert.equal(harness.mockCtx.ctx.opsCounters.antiCheatSanitizedWrites, 1);
    assert.equal(harness.mockCtx.auditEntries.length, 1);
    assert.equal(harness.mockCtx.getPersistCount(), 1);
    assert.equal(savedPatches.length, 1);
  } finally {
    await harness.close();
  }

  // Charge-Safe lock blocks PUT /api/db/profile with 423
  const lockedHarness = await startDbRoutesHarness({}, { chargeSafeLocked: true });
  try {
    const lockedRes = await fetch(`${lockedHarness.baseUrl}/api/db/profile`, {
      method: 'PUT',
      headers: {
        Authorization: 'Bearer uid_locked',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ commanderName: 'Blocked' }),
    });
    assert.equal(lockedRes.status, 423);
  } finally {
    await lockedHarness.close();
  }
});

test('GET and PUT /api/db/save cover empty state, 400 invalid payload, 413 oversized payload, anti-cheat clamping, and Charge-Safe 423', async () => {
  let storedJson: string | null = null;
  let storedVersion = 0;

  const harness = await startDbRoutesHarness({
    getCommanderProfileForUid: async (uid) => ({
      user: {
        id: 1,
        uid,
        email: `${uid}@example.com`,
        displayName: 'Beta',
        role: 'player',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      profile: {
        id: 11,
        userId: 1,
        commanderName: 'Beta',
        allianceTag: 'SOL',
        castleLevel: 2,
        cultivationRealmIndex: 0,
        vipTier: 0,
        karma: 0,
        garrisonTroopsWire: '10000',
        discoveredCodexCount: 0,
        preferredRegion: 'asia-southeast1',
        activeSector: 'S1',
        updatedAt: new Date(),
      },
    }),
    getRealmSaveForUid: async () =>
      (storedJson
        ? {
            id: 5,
            userId: 1,
            snapshotJson: storedJson,
            version: storedVersion,
            updatedAt: new Date('2026-11-15T00:00:00Z'),
          }
        : undefined) as never,
    upsertRealmSaveForUid: async (_uid, _email, _name, snapshotJson, version = 1) => {
      storedJson = snapshotJson;
      storedVersion = version;
      return {
        id: 5,
        userId: 1,
        snapshotJson,
        version,
        updatedAt: new Date('2026-11-15T00:00:00Z'),
      };
    },
  });

  try {
    // 1. Empty save returns exists: false
    const emptyRes = await fetch(`${harness.baseUrl}/api/db/save`, {
      headers: { Authorization: 'Bearer uid_beta' },
    });
    assert.equal(emptyRes.status, 200);
    assert.equal(((await emptyRes.json()) as { exists: boolean }).exists, false);

    // 2. Missing snapshot -> 400
    const badRes = await fetch(`${harness.baseUrl}/api/db/save`, {
      method: 'PUT',
      headers: { Authorization: 'Bearer uid_beta', 'Content-Type': 'application/json' },
      body: JSON.stringify({ version: 1 }),
    });
    assert.equal(badRes.status, 400);

    // 3. Oversized snapshot > 256 KB -> 413
    const hugeRes = await fetch(`${harness.baseUrl}/api/db/save`, {
      method: 'PUT',
      headers: { Authorization: 'Bearer uid_beta', 'Content-Type': 'application/json' },
      body: JSON.stringify({ snapshot: { blob: 'x'.repeat(270_000) }, version: 1 }),
    });
    assert.equal(hugeRes.status, 413);

    // 4. Tampered snapshot gets clamped before persisting
    const putRes = await fetch(`${harness.baseUrl}/api/db/save`, {
      method: 'PUT',
      headers: { Authorization: 'Bearer uid_beta', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        snapshot: {
          castleLevel: 95,
          cultivationRealmIndex: 20,
          vipTier: 3,
          garrisonTroopsWire: '999999999999',
        },
        version: 4,
      }),
    });
    assert.equal(putRes.status, 200);
    const putBody = (await putRes.json()) as {
      ok: boolean;
      version: number;
      sanitizedFields: string[];
    };
    assert.equal(putBody.ok, true);
    assert.equal(putBody.version, 4);
    assert.ok(putBody.sanitizedFields.length > 0);

    // 5. Subsequent GET returns sanitized snapshot
    const loadedRes = await fetch(`${harness.baseUrl}/api/db/save`, {
      headers: { Authorization: 'Bearer uid_beta' },
    });
    assert.equal(loadedRes.status, 200);
    const loadedBody = (await loadedRes.json()) as {
      exists: boolean;
      version: number;
      snapshot: { castleLevel: number; vipTier: number };
    };
    assert.equal(loadedBody.exists, true);
    assert.equal(loadedBody.version, 4);
    assert.equal(loadedBody.snapshot.vipTier, 0);
    assert.ok(loadedBody.snapshot.castleLevel < 95);
  } finally {
    await harness.close();
  }

  // 6. Charge-Safe lock blocks PUT /api/db/save with 423
  const lockedHarness = await startDbRoutesHarness({}, { chargeSafeLocked: true });
  try {
    const lockedRes = await fetch(`${lockedHarness.baseUrl}/api/db/save`, {
      method: 'PUT',
      headers: { Authorization: 'Bearer uid_locked', 'Content-Type': 'application/json' },
      body: JSON.stringify({ snapshot: { castleLevel: 1 } }),
    });
    assert.equal(lockedRes.status, 423);
  } finally {
    await lockedHarness.close();
  }
});

test('GET and POST /api/db/tickets plus SQL 503 / 500 error handling work deterministically', async () => {
  const prevSqlHost = process.env.SQL_HOST;
  const tickets: Array<Record<string, unknown>> = [];

  const harness = await startDbRoutesHarness({
    listSupportTicketsForUid: async () => tickets as never,
    createSupportTicketForUid: async (_uid, _email, _name, input) => {
      const created = {
        id: tickets.length + 1,
        userId: 1,
        category: input.category,
        subject: input.subject,
        message: input.message,
        status: 'open',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      tickets.push(created);
      return created;
    },
  });

  try {
    const badPost = await fetch(`${harness.baseUrl}/api/db/tickets`, {
      method: 'POST',
      headers: { Authorization: 'Bearer uid_ticket', 'Content-Type': 'application/json' },
      body: JSON.stringify({ subject: '   ', message: '' }),
    });
    assert.equal(badPost.status, 400);

    const okPost = await fetch(`${harness.baseUrl}/api/db/tickets`, {
      method: 'POST',
      headers: { Authorization: 'Bearer uid_ticket', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: 'bug',
        subject: 'Siege bridge sync',
        message: 'Observing visual jitter during march.',
      }),
    });
    assert.equal(okPost.status, 201);

    const listRes = await fetch(`${harness.baseUrl}/api/db/tickets`, {
      headers: { Authorization: 'Bearer uid_ticket' },
    });
    assert.equal(listRes.status, 200);
    const listBody = (await listRes.json()) as { ok: boolean; tickets: unknown[] };
    assert.equal(listBody.tickets.length, 1);
  } finally {
    await harness.close();
  }

  // Verify 503 when SQL_HOST is absent or ECONNREFUSED, and 500 on unexpected non-SQL error
  const failingHarness = await startDbRoutesHarness({
    getOrCreateUser: async () => {
      throw new Error('connect ECONNREFUSED 127.0.0.1:5432');
    },
    getCommanderProfileForUid: async () => {
      throw new Error('Unexpected constraint panic');
    },
    getRealmSaveForUid: async () => {
      throw new Error('Unexpected read panic');
    },
    listSupportTicketsForUid: async () => {
      throw new Error('Unexpected ticket list failure');
    },
    createSupportTicketForUid: async () => {
      throw new Error('Unexpected ticket insert failure');
    },
  });

  try {
    delete process.env.SQL_HOST;
    const res503NoHost = await fetch(`${failingHarness.baseUrl}/api/db/profile`, {
      headers: { Authorization: 'Bearer uid_err' },
    });
    assert.equal(res503NoHost.status, 503);

    process.env.SQL_HOST = '127.0.0.1';
    const res503ConnRefused = await fetch(`${failingHarness.baseUrl}/api/db/profile`, {
      headers: { Authorization: 'Bearer uid_err' },
    });
    assert.equal(res503ConnRefused.status, 503);

    const res500PutProfile = await fetch(`${failingHarness.baseUrl}/api/db/profile`, {
      method: 'PUT',
      headers: { Authorization: 'Bearer uid_err', 'Content-Type': 'application/json' },
      body: JSON.stringify({ commanderName: 'X' }),
    });
    assert.equal(res500PutProfile.status, 500);

    const res500GetSave = await fetch(`${failingHarness.baseUrl}/api/db/save`, {
      headers: { Authorization: 'Bearer uid_err' },
    });
    assert.equal(res500GetSave.status, 500);

    const res500PutSave = await fetch(`${failingHarness.baseUrl}/api/db/save`, {
      method: 'PUT',
      headers: { Authorization: 'Bearer uid_err', 'Content-Type': 'application/json' },
      body: JSON.stringify({ snapshot: { castleLevel: 1 } }),
    });
    assert.equal(res500PutSave.status, 500);

    const res500GetTickets = await fetch(`${failingHarness.baseUrl}/api/db/tickets`, {
      headers: { Authorization: 'Bearer uid_err' },
    });
    assert.equal(res500GetTickets.status, 500);

    const res500PostTickets = await fetch(`${failingHarness.baseUrl}/api/db/tickets`, {
      method: 'POST',
      headers: { Authorization: 'Bearer uid_err', 'Content-Type': 'application/json' },
      body: JSON.stringify({ subject: 'Sub', message: 'Valid message body' }),
    });
    assert.equal(res500PostTickets.status, 500);
  } finally {
    if (prevSqlHost === undefined) delete process.env.SQL_HOST;
    else process.env.SQL_HOST = prevSqlHost;
    await failingHarness.close();
  }
});
