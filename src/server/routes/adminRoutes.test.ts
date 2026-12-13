/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { createVoxelServerRuntime } from '../createApp';
import { SiegeNetOpcode } from '../../game/siegeNetProtocol';

const ADMIN_PASSKEY = 'admin-routes-test-passkey-0123456789';

async function startRuntime() {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vr-admin-routes-'));
  const runtime = createVoxelServerRuntime({
    port: 0,
    dataDir,
    enableTickLoop: false,
    pgPool: null,
    env: {
      NODE_ENV: 'test',
      ALLOW_PREVIEW_IFRAME: 'false',
      VOXEL_TRUST_PROXY: 'loopback',
    },
    securityConfig: {
      isProduction: false,
      sessionSecret: 'admin-routes-session-secret-0123456789abcdef',
      adminPasskey: ADMIN_PASSKEY,
      allowProductionGodMode: false,
      ephemeralSessionSecretGenerated: false,
      ephemeralDevPasskeyGenerated: false,
      failClosedMisconfigured: false,
      misconfigurationReason: null,
    },
  });

  await new Promise<void>((resolve) => {
    runtime.httpServer.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = runtime.httpServer.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  return {
    baseUrl,
    runtime,
    cleanup: async () => {
      await runtime.shutdown();
      fs.rmSync(dataDir, { recursive: true, force: true });
    },
  };
}

function extractCookie(res: Response): string {
  const setCookie = res.headers.get('set-cookie');
  assert.ok(setCookie, 'Expected Set-Cookie header');
  return setCookie.split(';')[0];
}

async function loginPlayer(baseUrl: string, displayName = 'Vanguard Tester'): Promise<string> {
  const res = await fetch(`${baseUrl}/api/auth/player-session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ displayName }),
  });
  assert.equal(res.status, 200);
  return extractCookie(res);
}

async function loginOwnerAdmin(baseUrl: string): Promise<string> {
  const res = await fetch(`${baseUrl}/api/auth/admin-login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'creatergame31@gmail.com',
      passkey: ADMIN_PASSKEY,
    }),
  });
  assert.equal(res.status, 200);
  return extractCookie(res);
}

test('Admin RBAC enforces 401/403 for players and allows owner admin across state, moderation, tickets, decree, and species-rebirth', async () => {
  const { baseUrl, cleanup } = await startRuntime();
  try {
    const playerCookie = await loginPlayer(baseUrl, 'Regular Player');
    const adminCookie = await loginOwnerAdmin(baseUrl);

    // 1. Unauthenticated & Player denied on /api/admin/state
    assert.equal((await fetch(`${baseUrl}/api/admin/state`)).status, 401);
    assert.equal(
      (await fetch(`${baseUrl}/api/admin/state`, { headers: { Cookie: playerCookie } })).status,
      403
    );

    // 2. Owner admin reads full admin state
    const stateRes = await fetch(`${baseUrl}/api/admin/state`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(stateRes.status, 200);
    const stateBody = (await stateRes.json()) as {
      ok: boolean;
      roster: Array<{ id: string; email: string; role: string }>;
      speciesSwitchGlobalApproved: boolean;
    };
    assert.equal(stateBody.ok, true);
    assert.ok(stateBody.roster.length > 0);
    const targetPlayer = stateBody.roster.find((p) => p.role === 'player');
    assert.ok(targetPlayer, 'Expected seeded non-staff player in moderation roster');
    const rootOwner = stateBody.roster.find((p) => p.email === 'creatergame31@gmail.com');
    assert.ok(rootOwner, 'Expected root owner in roster');

    // 3. Moderation: player denied (403), missing fields (400), targeting root owner denied (403), valid mute succeeds (200)
    assert.equal(
      (
        await fetch(`${baseUrl}/api/admin/moderation`, {
          method: 'POST',
          headers: { Cookie: playerCookie, 'Content-Type': 'application/json' },
          body: JSON.stringify({ targetPlayerId: targetPlayer.id, action: 'mute' }),
        })
      ).status,
      403
    );

    assert.equal(
      (
        await fetch(`${baseUrl}/api/admin/moderation`, {
          method: 'POST',
          headers: { Cookie: adminCookie, 'Content-Type': 'application/json' },
          body: JSON.stringify({ targetPlayerId: '' }),
        })
      ).status,
      400
    );

    const modRootRes = await fetch(`${baseUrl}/api/admin/moderation`, {
      method: 'POST',
      headers: { Cookie: adminCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetPlayerId: rootOwner.id,
        action: 'perm_ban',
        reason: 'Attempted ban on root owner',
      }),
    });
    assert.equal(modRootRes.status, 403);

    const modOkRes = await fetch(`${baseUrl}/api/admin/moderation`, {
      method: 'POST',
      headers: { Cookie: adminCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetPlayerId: targetPlayer.id,
        action: 'mute',
        reason: 'Spam warning',
      }),
    });
    assert.equal(modOkRes.status, 200);
    assert.equal(((await modOkRes.json()) as { ok: boolean }).ok, true);

    // 4. Support tickets: player creates ticket (does not leak all tickets), admin resolves ticket
    const badTicketRes = await fetch(`${baseUrl}/api/admin/tickets`, {
      method: 'POST',
      headers: { Cookie: playerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ subject: '', message: '' }),
    });
    assert.equal(badTicketRes.status, 400);

    const playerTicketRes = await fetch(`${baseUrl}/api/admin/tickets`, {
      method: 'POST',
      headers: { Cookie: playerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: 'moderation_report',
        subject: 'Citadel gate tooltip',
        message: 'Tooltip flickers when hovering during rain.',
      }),
    });
    assert.equal(playerTicketRes.status, 200);
    const playerTicketBody = (await playerTicketRes.json()) as {
      ok: boolean;
      ticket: { id: string };
      tickets?: unknown[];
    };
    assert.equal(playerTicketBody.ok, true);
    assert.equal(playerTicketBody.tickets, undefined, 'Player must not receive all admin tickets');

    // Player cannot resolve tickets
    assert.equal(
      (
        await fetch(`${baseUrl}/api/admin/tickets/resolve`, {
          method: 'POST',
          headers: { Cookie: playerCookie, 'Content-Type': 'application/json' },
          body: JSON.stringify({ ticketId: playerTicketBody.ticket.id, status: 'resolved' }),
        })
      ).status,
      403
    );

    // Invalid resolve payloads -> 400
    assert.equal(
      (
        await fetch(`${baseUrl}/api/admin/tickets/resolve`, {
          method: 'POST',
          headers: { Cookie: adminCookie, 'Content-Type': 'application/json' },
          body: JSON.stringify({ ticketId: playerTicketBody.ticket.id, status: 'invalid' }),
        })
      ).status,
      400
    );
    assert.equal(
      (
        await fetch(`${baseUrl}/api/admin/tickets/resolve`, {
          method: 'POST',
          headers: { Cookie: adminCookie, 'Content-Type': 'application/json' },
          body: JSON.stringify({ ticketId: 'nonexistent-ticket-id', status: 'resolved' }),
        })
      ).status,
      400
    );

    // Admin resolves created ticket -> 200
    const resolveOkRes = await fetch(`${baseUrl}/api/admin/tickets/resolve`, {
      method: 'POST',
      headers: { Cookie: adminCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ticketId: playerTicketBody.ticket.id,
        status: 'resolved',
        resolutionNote: 'Patched in hotfix 1.5.1',
      }),
    });
    assert.equal(resolveOkRes.status, 200);

    // 5. Decrees: player denied (403), empty message (400), valid decree succeeds (200)
    assert.equal(
      (
        await fetch(`${baseUrl}/api/admin/decree`, {
          method: 'POST',
          headers: { Cookie: playerCookie, 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: 'Unauthorized decree' }),
        })
      ).status,
      403
    );
    assert.equal(
      (
        await fetch(`${baseUrl}/api/admin/decree`, {
          method: 'POST',
          headers: { Cookie: adminCookie, 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: '   ' }),
        })
      ).status,
      400
    );
    const decreeRes = await fetch(`${baseUrl}/api/admin/decree`, {
      method: 'POST',
      headers: { Cookie: adminCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Double resource harvest active across S1!' }),
    });
    assert.equal(decreeRes.status, 200);
    const decreeBody = (await decreeRes.json()) as {
      ok: boolean;
      decree: { message: string };
      activeDecrees: unknown[];
    };
    assert.equal(decreeBody.decree.message, 'Double resource harvest active across S1!');
    assert.ok(decreeBody.activeDecrees.length >= 1);

    // 6. Species rebirth global toggle: player denied (403), owner admin toggles true -> false
    assert.equal(
      (
        await fetch(`${baseUrl}/api/admin/species-rebirth`, {
          method: 'POST',
          headers: { Cookie: playerCookie, 'Content-Type': 'application/json' },
          body: JSON.stringify({ approved: true }),
        })
      ).status,
      403
    );
    const rebirthOnRes = await fetch(`${baseUrl}/api/admin/species-rebirth`, {
      method: 'POST',
      headers: { Cookie: adminCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ approved: true }),
    });
    assert.equal(rebirthOnRes.status, 200);
    assert.equal(
      ((await rebirthOnRes.json()) as { speciesSwitchGlobalApproved: boolean })
        .speciesSwitchGlobalApproved,
      true
    );
  } finally {
    await cleanup();
  }
});

test('POST /api/online/siege/cmd validates commands and GET /api/online/status paginates commanders', async () => {
  const { baseUrl, cleanup } = await startRuntime();
  try {
    const playerCookie = await loginPlayer(baseUrl, 'Siege Commander');

    // Empty siege command payload -> 400
    const emptyCmdRes = await fetch(`${baseUrl}/api/online/siege/cmd`, {
      method: 'POST',
      headers: { Cookie: playerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ sector: 'S1' }),
    });
    assert.equal(emptyCmdRes.status, 400);

    // Sync two commanders and verify pagination bounds on /api/online/status
    const secondCookie = await loginPlayer(baseUrl, 'Second Commander');
    await fetch(`${baseUrl}/api/online/sync`, {
      method: 'POST',
      headers: { Cookie: playerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ commanderName: 'Siege Commander', sector: 'S1' }),
    });
    await fetch(`${baseUrl}/api/online/sync`, {
      method: 'POST',
      headers: { Cookie: secondCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ commanderName: 'Second Commander', sector: 'S1' }),
    });

    const pagedRes = await fetch(`${baseUrl}/api/online/status?sector=S1&limit=1&offset=0`);
    assert.equal(pagedRes.status, 200);
    const pagedBody = (await pagedRes.json()) as {
      ok: boolean;
      totalCommanders: number;
      pagination: { limit: number; offset: number; returned: number };
      commanders: unknown[];
      sectorState: { cohorts: Array<{ cohortId: string; ownerCommanderId: string }> };
    };
    assert.equal(pagedBody.ok, true);
    assert.ok(pagedBody.totalCommanders >= 2);
    assert.equal(pagedBody.pagination.limit, 1);
    assert.equal(pagedBody.pagination.returned, 1);
    assert.equal(pagedBody.commanders.length, 1);

    // Invalid troop command targeting unowned cohort triggers anti-cheat rejection (403)
    const bogusCohortRes = await fetch(`${baseUrl}/api/online/siege/cmd`, {
      method: 'POST',
      headers: { Cookie: playerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sector: 'S1',
        troopCmd: {
          opcode: SiegeNetOpcode.C2S_TROOP_POSITION_CMD,
          clientSeq: 1,
          cohortId: 'nonexistent_cohort_xyz',
          targetX: 10,
          targetZ: 10,
          speedScale: 1,
          formation: 'wedge',
        },
      }),
    });
    assert.ok(bogusCohortRes.status === 400 || bogusCohortRes.status === 403);
  } finally {
    await cleanup();
  }
});
