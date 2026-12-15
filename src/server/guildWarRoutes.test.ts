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
import { createVoxelServerRuntime } from './createApp';
import { resolveServerRuntimeSecurityConfig } from '../game/serverAuth';

test('Guild War HTTP APIs enforce auth, idempotency, Charge-Safe lock, beacon cooldown, and authoritative loot crediting', async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vr-guild-war-test-'));
  const runtime = createVoxelServerRuntime({
    port: 0,
    dataDir,
    enableTickLoop: false,
    securityConfig: resolveServerRuntimeSecurityConfig({
      NODE_ENV: 'production',
      VOXEL_SESSION_SECRET: '0123456789abcdef0123456789abcdef0123456789abcdef',
      VOXEL_ADMIN_PASSKEY: 'guild-war-test-passkey-2026',
    }),
  });

  await new Promise<void>((resolve) => {
    runtime.httpServer.listen(0, '127.0.0.1', () => resolve());
  });

  try {
    const addr = runtime.httpServer.address() as AddressInfo;
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    // 1. Public read-only war-state returns 4 seeded Spirit Beacons
    const stateRes = await fetch(`${baseUrl}/api/online/guild/war-state`, {
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(stateRes.status, 200);
    const stateJson = (await stateRes.json()) as {
      ok: boolean;
      guildWar: { beacons: Array<{ id: string }>; standings: Array<{ allianceTag: string }> };
    };
    assert.equal(stateJson.ok, true);
    assert.equal(stateJson.guildWar.beacons.length, 4);
    assert.ok(stateJson.guildWar.standings.length >= 3);

    // 2. Unauthenticated mutations fail closed with 401
    const unauthRally = await fetch(`${baseUrl}/api/online/guild/war-rally`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: baseUrl },
      body: JSON.stringify({
        idempotencyKey: 'rally-unauth-1',
        shieldbearersCommitted: '1000',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(unauthRally.status, 401);

    // 3. Mint scoped player session
    const sessionRes = await fetch(`${baseUrl}/api/auth/player-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: baseUrl },
      body: JSON.stringify({ displayName: 'Warden Lyra', allianceTag: 'SOL' }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(sessionRes.status, 200);
    const cookie = (sessionRes.headers.get('set-cookie') || '').split(';')[0] || '';
    assert.ok(cookie.startsWith('vr_session='));

    // 4. Capture North Aether Spire beacon -> credits authoritative wood/steel/diamonds
    const capRes = await fetch(`${baseUrl}/api/online/guild/tactical-action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: baseUrl },
      body: JSON.stringify({
        action: 'capture_beacon',
        idempotencyKey: 'cap-spire-001',
        beaconId: 'beacon-north-spire',
        allianceTag: 'SOL',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(capRes.status, 200);
    const capJson = (await capRes.json()) as {
      ok: boolean;
      replayed: boolean;
      beacon: { ownerAllianceTag: string };
      balances: { wood: string };
    };
    assert.equal(capJson.ok, true);
    assert.equal(capJson.replayed, false);
    assert.equal(capJson.beacon.ownerAllianceTag, 'SOL');
    assert.ok(BigInt(capJson.balances.wood) > 0n);

    // 5. Idempotency replay returns replayed=true without triggering 429 cooldown
    const capReplay = await fetch(`${baseUrl}/api/online/guild/tactical-action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: baseUrl },
      body: JSON.stringify({
        action: 'capture_beacon',
        idempotencyKey: 'cap-spire-001',
        beaconId: 'beacon-north-spire',
        allianceTag: 'SOL',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(capReplay.status, 200);
    const capReplayJson = (await capReplay.json()) as { replayed: boolean };
    assert.equal(capReplayJson.replayed, true);

    // 6. Fresh capture attempt during 15s cooldown returns 429
    const capCooldown = await fetch(`${baseUrl}/api/online/guild/tactical-action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: baseUrl },
      body: JSON.stringify({
        action: 'capture_beacon',
        idempotencyKey: 'cap-spire-002',
        beaconId: 'beacon-north-spire',
        allianceTag: 'SOL',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(capCooldown.status, 429);

    // 7. Deploy Tactical Sector Ping with clamped coordinates and sanitized note
    const pingRes = await fetch(`${baseUrl}/api/online/guild/tactical-action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: baseUrl },
      body: JSON.stringify({
        action: 'tactical_ping',
        idempotencyKey: 'ping-001',
        sector: 'B2',
        pingKind: 'BOSS',
        x: 9999,
        z: -9999,
        note: '  Rally\t\nNorth Boss!  ',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(pingRes.status, 200);
    const pingJson = (await pingRes.json()) as {
      ok: boolean;
      ping: { x: number; z: number; note: string; kind: string };
    };
    assert.equal(pingJson.ping.x, 240);
    assert.equal(pingJson.ping.z, -240);
    assert.equal(pingJson.ping.note, 'Rally North Boss!');
    assert.equal(pingJson.ping.kind, 'BOSS');

    // 8. Authoritative Guild War Rally resolves deterministically and credits loot
    const rallyRes = await fetch(`${baseUrl}/api/online/guild/war-rally`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: baseUrl },
      body: JSON.stringify({
        idempotencyKey: 'rally-boss-001',
        sector: 'B2',
        targetId: 'boss-titan',
        targetName: 'Obsidian Siege Titan',
        targetLevel: 35,
        isWorldBoss: true,
        isRallyMode: true,
        weather: 'clear',
        shieldbearersCommitted: '6000',
        shootersCommitted: '6000',
        bombersCommitted: '6000',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(rallyRes.status, 200);
    const rallyJson = (await rallyRes.json()) as {
      ok: boolean;
      replayed: boolean;
      rally: { victory: boolean; lootWoodWire: string };
    };
    assert.equal(rallyJson.ok, true);
    assert.equal(rallyJson.replayed, false);
    assert.equal(rallyJson.rally.victory, true);
    assert.ok(BigInt(rallyJson.rally.lootWoodWire) > 0n);

    // 9. Charge-Safe lockdown blocks guild mutations with HTTP 423
    const lockRes = await fetch(`${baseUrl}/api/online/security/usb-guard`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: baseUrl },
      body: JSON.stringify({
        action: 'lock',
        reason: 'Public USB test',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(lockRes.status, 200);

    const blockedRes = await fetch(`${baseUrl}/api/online/guild/tactical-action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: baseUrl },
      body: JSON.stringify({
        action: 'tactical_ping',
        idempotencyKey: 'ping-blocked-001',
        pingKind: 'DEFEND',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(blockedRes.status, 423);
  } finally {
    await runtime.shutdown();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});
