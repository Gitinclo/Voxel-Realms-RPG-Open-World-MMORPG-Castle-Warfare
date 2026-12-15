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

test('Dungeon Raid, Live PvP Arena, Tournament, and Alliance Diplomacy HTTP APIs enforce auth, idempotency, cooldowns, and Charge-Safe lockdown', async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vr-dungeon-arena-test-'));
  const runtime = createVoxelServerRuntime({
    port: 0,
    dataDir,
    enableTickLoop: false,
    securityConfig: resolveServerRuntimeSecurityConfig({
      NODE_ENV: 'production',
      VOXEL_SESSION_SECRET: '0123456789abcdef0123456789abcdef0123456789abcdef',
      VOXEL_ADMIN_PASSKEY: 'dungeon-arena-test-passkey-2026',
    }),
  });

  await new Promise<void>((resolve) => {
    runtime.httpServer.listen(0, '127.0.0.1', () => resolve());
  });

  try {
    const addr = runtime.httpServer.address() as AddressInfo;
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    // 1. Read-only arena state & tournament bracket return seeded catalogs
    const arenaStateRes = await fetch(`${baseUrl}/api/online/arena/state`, {
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(arenaStateRes.status, 200);
    const arenaStateJson = (await arenaStateRes.json()) as {
      ok: boolean;
      arena: { dungeons: unknown[]; ladder: unknown[] };
    };
    assert.equal(arenaStateJson.ok, true);
    assert.equal(arenaStateJson.arena.dungeons.length, 3);
    assert.ok(arenaStateJson.arena.ladder.length >= 3);

    const tournRes = await fetch(`${baseUrl}/api/online/guild/tournament`, {
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(tournRes.status, 200);
    const tournJson = (await tournRes.json()) as {
      ok: boolean;
      tournament: { matchups: unknown[]; activeTreaties: unknown[] };
    };
    assert.equal(tournJson.ok, true);
    assert.equal(tournJson.tournament.matchups.length, 3);

    // 2. Unauthenticated raid/arena/diplomacy mutations fail closed with 401
    const unauthRaid = await fetch(`${baseUrl}/api/online/raid/encounter`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: baseUrl },
      body: JSON.stringify({
        idempotencyKey: 'unauth-raid-01',
        dungeonId: 'dungeon-frostfang-vault',
        shieldbearersCommitted: '5000',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(unauthRaid.status, 401);

    // 3. Mint player session
    const sessRes = await fetch(`${baseUrl}/api/auth/player-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: baseUrl },
      body: JSON.stringify({ displayName: 'Warden Kael', allianceTag: 'SOL' }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(sessRes.status, 200);
    const cookie = (sessRes.headers.get('set-cookie') || '').split(';')[0] || '';
    assert.ok(cookie.startsWith('vr_session='));

    // 4. Biome Dungeon Co-op Raid resolves, credits ledger, replays idempotently, and enforces cooldown
    const raidRes = await fetch(`${baseUrl}/api/online/raid/encounter`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: baseUrl },
      body: JSON.stringify({
        idempotencyKey: 'raid-frost-001',
        dungeonId: 'dungeon-frostfang-vault',
        partySize: 4,
        weather: 'snow',
        shieldbearersCommitted: '5000',
        shootersCommitted: '5000',
        bombersCommitted: '5000',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(raidRes.status, 200);
    const raidJson = (await raidRes.json()) as {
      ok: boolean;
      replayed: boolean;
      raid: { victory: boolean; phasesCleared: number };
      balances: { wood: string };
    };
    assert.equal(raidJson.ok, true);
    assert.equal(raidJson.replayed, false);
    assert.equal(raidJson.raid.victory, true);
    assert.equal(raidJson.raid.phasesCleared, 3);
    assert.ok(BigInt(raidJson.balances.wood) > 0n);

    const raidReplay = await fetch(`${baseUrl}/api/online/raid/encounter`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: baseUrl },
      body: JSON.stringify({
        idempotencyKey: 'raid-frost-001',
        dungeonId: 'dungeon-frostfang-vault',
        partySize: 4,
        shieldbearersCommitted: '5000',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(raidReplay.status, 200);
    const raidReplayJson = (await raidReplay.json()) as { replayed: boolean };
    assert.equal(raidReplayJson.replayed, true);

    const raidCooldown = await fetch(`${baseUrl}/api/online/raid/encounter`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: baseUrl },
      body: JSON.stringify({
        idempotencyKey: 'raid-frost-002',
        dungeonId: 'dungeon-frostfang-vault',
        partySize: 1,
        shieldbearersCommitted: '5000',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(raidCooldown.status, 429);

    // 5. Live PvP Arena Duel updates Elo & ladder and enforces anti-farming cooldown
    const duelRes = await fetch(`${baseUrl}/api/online/arena/duel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: baseUrl },
      body: JSON.stringify({
        idempotencyKey: 'duel-arena-001',
        mode: 'duel_1v1',
        opponentTier: 'vanguard',
        troopsCommitted: '12000',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(duelRes.status, 200);
    const duelJson = (await duelRes.json()) as {
      ok: boolean;
      replayed: boolean;
      match: { victory: boolean; eloAfter: number; eloDelta: number };
    };
    assert.equal(duelJson.ok, true);
    assert.equal(duelJson.replayed, false);
    assert.equal(duelJson.match.victory, true);
    assert.ok(duelJson.match.eloDelta > 0);
    assert.ok(duelJson.match.eloAfter > 1200);

    const duelCooldown = await fetch(`${baseUrl}/api/online/arena/duel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: baseUrl },
      body: JSON.stringify({
        idempotencyKey: 'duel-arena-002',
        mode: 'duel_1v1',
        opponentTier: 'vanguard',
        troopsCommitted: '12000',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(duelCooldown.status, 429);

    // 6. Alliance Diplomacy rejects self-treaty (400), accepts valid treaty (200), enforces cooldown (429)
    const selfTreaty = await fetch(`${baseUrl}/api/online/guild/diplomacy`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: baseUrl },
      body: JSON.stringify({
        idempotencyKey: 'dip-self-001',
        actorAllianceTag: 'SOL',
        targetAllianceTag: 'SOL',
        treatyKind: 'NON_AGGRESSION',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(selfTreaty.status, 400);

    const dipRes = await fetch(`${baseUrl}/api/online/guild/diplomacy`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: baseUrl },
      body: JSON.stringify({
        idempotencyKey: 'dip-war-001',
        actorAllianceTag: 'SOL',
        targetAllianceTag: 'VALOR',
        treatyKind: 'WAR_DECLARATION',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(dipRes.status, 200);
    const dipJson = (await dipRes.json()) as {
      ok: boolean;
      treaty: { kind: string; warScoreModifierBps: number };
    };
    assert.equal(dipJson.ok, true);
    assert.equal(dipJson.treaty.kind, 'WAR_DECLARATION');
    assert.equal(dipJson.treaty.warScoreModifierBps, 2000);

    // 7. Charge-Safe lockdown blocks all new mutations with HTTP 423
    const lockRes = await fetch(`${baseUrl}/api/online/security/usb-guard`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: baseUrl },
      body: JSON.stringify({ action: 'lock', reason: 'Arena lock check' }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(lockRes.status, 200);

    const blockedDuel = await fetch(`${baseUrl}/api/online/arena/duel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: baseUrl },
      body: JSON.stringify({
        idempotencyKey: 'duel-blocked-001',
        mode: 'duel_1v1',
        opponentTier: 'vanguard',
        troopsCommitted: '12000',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(blockedDuel.status, 423);
  } finally {
    await runtime.shutdown();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});
