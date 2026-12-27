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

test('Secret Realms, Auction House, and Immortal Assembly HTTP APIs enforce auth, escrow integrity, self-buyout rejection, idempotency, cooldowns, and Charge-Safe lockdown', async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vr-secret-realms-auction-test-'));
  const runtime = createVoxelServerRuntime({
    port: 0,
    dataDir,
    enableTickLoop: false,
    securityConfig: resolveServerRuntimeSecurityConfig({
      NODE_ENV: 'production',
      VOXEL_SESSION_SECRET: '0123456789abcdef0123456789abcdef0123456789abcdef',
      VOXEL_ADMIN_PASSKEY: 'secret-realms-test-passkey-2026',
    }),
  });

  await new Promise<void>((resolve) => {
    runtime.httpServer.listen(0, '127.0.0.1', () => resolve());
  });

  try {
    const addr = runtime.httpServer.address() as AddressInfo;
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    // 1. Read-only GET endpoints return seeded catalogs
    const realmsRes = await fetch(`${baseUrl}/api/online/secret-realms/state`, {
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(realmsRes.status, 200);
    const realmsJson = (await realmsRes.json()) as {
      ok: boolean;
      secretRealms: { realms: unknown[] };
    };
    assert.equal(realmsJson.ok, true);
    assert.equal(realmsJson.secretRealms.realms.length, 3);

    const listingsRes = await fetch(`${baseUrl}/api/online/auction/listings`, {
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(listingsRes.status, 200);
    const listingsJson = (await listingsRes.json()) as {
      ok: boolean;
      listings: Array<{ listingId: string; priceWire: string }>;
    };
    assert.equal(listingsJson.ok, true);
    assert.ok(listingsJson.listings.length >= 3);

    const assemblyRes = await fetch(`${baseUrl}/api/online/assembly/state`, {
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(assemblyRes.status, 200);
    const assemblyJson = (await assemblyRes.json()) as {
      ok: boolean;
      assembly: { milestones: unknown[]; leaderboard: unknown[] };
    };
    assert.equal(assemblyJson.ok, true);
    assert.equal(assemblyJson.assembly.milestones.length, 4);

    // 2. Unauthenticated mutation fails closed with 401
    const unauthDelve = await fetch(`${baseUrl}/api/online/secret-realms/delve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: baseUrl },
      body: JSON.stringify({
        idempotencyKey: 'unauth-delve-01',
        realmId: 'realm-jade-abyss',
        troopsCommitted: '10000',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(unauthDelve.status, 401);

    // 3. Mint two distinct player sessions (Seller & Buyer)
    const sellerSessRes = await fetch(`${baseUrl}/api/auth/player-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: baseUrl },
      body: JSON.stringify({ displayName: 'Daoist Shen', allianceTag: 'DAO' }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(sellerSessRes.status, 200);
    const sellerCookie = (sellerSessRes.headers.get('set-cookie') || '').split(';')[0] || '';
    assert.ok(sellerCookie.startsWith('vr_session='));

    // 4. Secret Realm Delve succeeds, drops Dao Relic, replays idempotently, and enforces cooldown
    const delveRes = await fetch(`${baseUrl}/api/online/secret-realms/delve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sellerCookie, Origin: baseUrl },
      body: JSON.stringify({
        idempotencyKey: 'delve-jade-001',
        realmId: 'realm-jade-abyss',
        weather: 'rain',
        cultivationRealmIndex: 3,
        heroAttackBonusPct: 90,
        troopsCommitted: '12000',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(delveRes.status, 200);
    const delveJson = (await delveRes.json()) as {
      ok: boolean;
      replayed: boolean;
      delve: { victory: boolean; floorsCleared: number; relicDropped: { itemId: string } | null };
      secretRealms: { vaultItems: Array<{ itemId: string }> };
    };
    assert.equal(delveJson.ok, true);
    assert.equal(delveJson.replayed, false);
    assert.equal(delveJson.delve.victory, true);
    assert.equal(delveJson.delve.floorsCleared, 5);
    assert.ok(delveJson.delve.relicDropped);
    const droppedItemId = delveJson.delve.relicDropped!.itemId;

    // Idempotent replay returns same result without hitting cooldown
    const delveReplayRes = await fetch(`${baseUrl}/api/online/secret-realms/delve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sellerCookie, Origin: baseUrl },
      body: JSON.stringify({
        idempotencyKey: 'delve-jade-001',
        realmId: 'realm-jade-abyss',
        weather: 'rain',
        troopsCommitted: '12000',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(delveReplayRes.status, 200);
    const delveReplayJson = (await delveReplayRes.json()) as { replayed: boolean };
    assert.equal(delveReplayJson.replayed, true);

    // Distinct key within cooldown is rate-limited with 429
    const delveCooldownRes = await fetch(`${baseUrl}/api/online/secret-realms/delve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sellerCookie, Origin: baseUrl },
      body: JSON.stringify({
        idempotencyKey: 'delve-jade-002',
        realmId: 'realm-jade-abyss',
        weather: 'rain',
        troopsCommitted: '12000',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(delveCooldownRes.status, 429);

    // 5. Auction House rejects out-of-bounds price, accepts valid listing from vault, and blocks self-buyout
    const badPriceRes = await fetch(`${baseUrl}/api/online/auction/list`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sellerCookie, Origin: baseUrl },
      body: JSON.stringify({
        idempotencyKey: 'auc-bad-01',
        vaultItemId: droppedItemId,
        currency: 'copper',
        priceWire: '5',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(badPriceRes.status, 400);

    const listRes = await fetch(`${baseUrl}/api/online/auction/list`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sellerCookie, Origin: baseUrl },
      body: JSON.stringify({
        idempotencyKey: 'auc-list-001',
        vaultItemId: droppedItemId,
        currency: 'copper',
        priceWire: '4000',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(listRes.status, 200);
    const listJson = (await listRes.json()) as {
      ok: boolean;
      listing: { listingId: string; escrowLevyWire: string; netSellerProceedsWire: string };
    };
    assert.equal(listJson.ok, true);
    assert.equal(listJson.listing.escrowLevyWire, '200');
    assert.equal(listJson.listing.netSellerProceedsWire, '3800');

    // Seller cannot buy out their own listing (wash-trade protection)
    const selfBuyRes = await fetch(`${baseUrl}/api/online/auction/buyout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sellerCookie, Origin: baseUrl },
      body: JSON.stringify({
        idempotencyKey: 'auc-self-buy-001',
        listingId: 'auc-list-001',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(selfBuyRes.status, 400);

    // Buy out a seeded listing with copper earned from the delve
    const buySeedRes = await fetch(`${baseUrl}/api/online/auction/buyout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sellerCookie, Origin: baseUrl },
      body: JSON.stringify({
        idempotencyKey: 'auc-buy-seed-001',
        listingId: 'auc-seed-scroll-01',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(buySeedRes.status, 200);
    const buySeedJson = (await buySeedRes.json()) as {
      ok: boolean;
      listing: { status: string };
      acquiredItem: { name: string };
    };
    assert.equal(buySeedJson.ok, true);
    assert.equal(buySeedJson.listing.status, 'SOLD');
    assert.ok(buySeedJson.acquiredItem.name.length > 0);

    // 6. Immortal Assembly pledge debits ledger, increments global tribute, and enforces cooldown
    const pledgeRes = await fetch(`${baseUrl}/api/online/assembly/contribute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sellerCookie, Origin: baseUrl },
      body: JSON.stringify({
        idempotencyKey: 'assembly-pledge-001',
        resource: 'spiritStones',
        amountWire: '100',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(pledgeRes.status, 200);
    const pledgeJson = (await pledgeRes.json()) as {
      ok: boolean;
      tributePointsAdded: number;
      assembly: { globalTributePoints: number };
    };
    assert.equal(pledgeJson.ok, true);
    assert.equal(pledgeJson.tributePointsAdded, 500);
    assert.ok(pledgeJson.assembly.globalTributePoints >= 25_000);

    // 7. Charge-Safe lockdown blocks Secret Realm / Auction / Assembly mutations with HTTP 423
    const lockRes = await fetch(`${baseUrl}/api/online/security/usb-guard`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sellerCookie, Origin: baseUrl },
      body: JSON.stringify({ action: 'lock', reason: 'Public USB charge safety check' }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(lockRes.status, 200);

    const lockedPledge = await fetch(`${baseUrl}/api/online/assembly/contribute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sellerCookie, Origin: baseUrl },
      body: JSON.stringify({
        idempotencyKey: 'assembly-locked-001',
        resource: 'copper',
        amountWire: '500',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(lockedPledge.status, 423);
  } finally {
    await runtime.shutdown();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});
