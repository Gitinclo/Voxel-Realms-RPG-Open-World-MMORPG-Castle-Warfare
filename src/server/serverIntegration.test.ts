/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { createVoxelServerRuntime } from './createApp';
import { applyAuthoritativeEconomyTransaction } from '../game/economyLedger';
import { decryptJsonEnvelope, resolveEnvelopeKeyRingFromEnv } from '../game/cryptoEnvelope';
import type {
  EconomyAccountRow,
  EconomyLedgerRow,
  PgTransactionalPool,
} from '../db/economyRepository';

async function startEphemeralRuntime(options?: {
  isProduction?: boolean;
  pgPool?: PgTransactionalPool | null;
  extraEnv?: Record<string, string>;
}) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vr-int-test-'));
  const runtime = createVoxelServerRuntime({
    port: 0,
    dataDir,
    enableTickLoop: false,
    pgPool: options?.pgPool ?? null,
    env: {
      NODE_ENV: options?.isProduction ? 'production' : 'test',
      ALLOW_PREVIEW_IFRAME: 'false',
      VOXEL_TRUST_PROXY: 'loopback',
      ...(options?.extraEnv ?? {}),
    },
    securityConfig: {
      isProduction: Boolean(options?.isProduction),
      sessionSecret: 'integration-test-session-secret-0123456789abcdef',
      adminPasskey: 'integration-test-admin-passkey-9876543210',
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

function extractSessionCookie(res: Response): string {
  const raw = res.headers.get('set-cookie') || '';
  return raw.split(';')[0] || '';
}

test('Vertical Slice Integration: session -> character sync -> authoritative economy -> export -> DSR delete -> revocation', async () => {
  const { baseUrl, cleanup } = await startEphemeralRuntime({ isProduction: true });
  try {
    // 1. Verify production security headers drop unsafe-eval
    const healthRes = await fetch(`${baseUrl}/healthz`);
    assert.equal(healthRes.status, 200);
    const csp = healthRes.headers.get('content-security-policy') || '';
    assert.equal(csp.includes("'unsafe-eval'"), false);
    assert.equal(healthRes.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(healthRes.headers.get('x-frame-options'), 'SAMEORIGIN');

    // 2. Mint scoped player session
    const loginRes = await fetch(`${baseUrl}/api/auth/player-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ commanderId: 'slice-hero-1', displayName: 'Slice Hero' }),
    });
    assert.equal(loginRes.status, 200);
    const loginJson = (await loginRes.json()) as {
      ok: boolean;
      session: { commanderId: string };
    };
    const issuedCommanderId = loginJson.session.commanderId;
    assert.ok(issuedCommanderId.startsWith('guest-'));
    const cookie = extractSessionCookie(loginRes);
    assert.ok(cookie.startsWith('vr_session='));

    // 3. Sync character profile
    const syncRes = await fetch(`${baseUrl}/api/online/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ commanderName: 'Slice Hero', allianceTag: 'SOL', sector: 'B2' }),
    });
    assert.equal(syncRes.status, 200);
    const syncJson = (await syncRes.json()) as {
      ok: boolean;
      syncedProfile: { commanderName: string };
    };
    assert.equal(syncJson.ok, true);
    assert.equal(syncJson.syncedProfile.commanderName, 'Slice Hero');

    // 4. Server-authoritative gameplay reward claim + idempotency replay
    const claimBody = JSON.stringify({
      idempotencyKey: 'evt-gather-1',
      actionType: 'GATHER_WOOD_NODE',
      entityId: 'wood-node-1',
    });
    const claim1 = await fetch(`${baseUrl}/api/online/economy/claim-action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: claimBody,
    });
    assert.equal(claim1.status, 200);
    const claim2 = await fetch(`${baseUrl}/api/online/economy/claim-action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: claimBody,
    });
    const claim2Json = (await claim2.json()) as { ok: boolean; replayed: boolean };
    assert.equal(claim2Json.ok, true);
    assert.equal(claim2Json.replayed, true);

    // 5. Server-authoritative castle upgrade & troop purchase
    const upgradeRes = await fetch(`${baseUrl}/api/online/economy/castle-upgrade`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ idempotencyKey: 'evt-castle-up-1' }),
    });
    assert.equal(upgradeRes.status, 200);
    const upgradeJson = (await upgradeRes.json()) as { ok: boolean; newLevel: number };
    assert.equal(upgradeJson.newLevel, 2);

    const troopRes = await fetch(`${baseUrl}/api/online/economy/purchase-troops`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        idempotencyKey: 'evt-troop-buy-1',
        branch: 'shieldbearers',
        tier: 1,
        quantity: 10,
      }),
    });
    assert.equal(troopRes.status, 200);

    // Locked high tier rejected 403
    const lockedTroopRes = await fetch(`${baseUrl}/api/online/economy/purchase-troops`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        idempotencyKey: 'evt-troop-buy-locked',
        branch: 'bombers',
        tier: 15,
        quantity: 5,
      }),
    });
    assert.equal(lockedTroopRes.status, 403);

    // 6. Export PII & Delete Account (DSR)
    const exportRes = await fetch(`${baseUrl}/api/online/account/export`, {
      headers: { Cookie: cookie },
    });
    assert.equal(exportRes.status, 200);
    const exportJson = (await exportRes.json()) as {
      ok: boolean;
      commanderSnapshot: { commanderId: string };
      economyAccount: { castleLevel: number };
    };
    assert.equal(exportJson.commanderSnapshot.commanderId, issuedCommanderId);
    assert.equal(exportJson.economyAccount.castleLevel, 2);

    const deleteRes = await fetch(`${baseUrl}/api/online/account`, {
      method: 'DELETE',
      headers: { Cookie: cookie },
    });
    assert.equal(deleteRes.status, 200);
    const deleteJson = (await deleteRes.json()) as {
      ok: boolean;
      erased: boolean;
      dsrReceiptId: string;
      erasurePipelineStatus: { serverSessionId: string };
    };
    assert.equal(deleteJson.erased, true);
    assert.ok(deleteJson.dsrReceiptId.startsWith('dsr_'));
    assert.equal(deleteJson.erasurePipelineStatus.serverSessionId, 'revoked_in_memory');

    // 7. Replaying deleted cookie MUST fail with 401 due to server-side session revocation
    const replayAfterDelete = await fetch(`${baseUrl}/api/online/economy/balance`, {
      headers: { Cookie: cookie },
    });
    assert.equal(replayAfterDelete.status, 401);
  } finally {
    await cleanup();
  }
});

test('Server-side session revocation rejects replayed cookies immediately after POST /api/auth/logout', async () => {
  const { baseUrl, cleanup } = await startEphemeralRuntime();
  try {
    const loginRes = await fetch(`${baseUrl}/api/auth/player-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ commanderId: 'revoke-test-1', displayName: 'Revoke Tester' }),
    });
    const cookie = extractSessionCookie(loginRes);

    const beforeLogout = await fetch(`${baseUrl}/api/auth/session`, {
      headers: { Cookie: cookie },
    });
    const beforeJson = (await beforeLogout.json()) as { authenticated: boolean };
    assert.equal(beforeJson.authenticated, true);

    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Cookie: cookie },
    });
    const logoutJson = (await logoutRes.json()) as { ok: boolean; sessionRevoked: boolean };
    assert.equal(logoutJson.sessionRevoked, true);

    const replayBalance = await fetch(`${baseUrl}/api/online/economy/balance`, {
      headers: { Cookie: cookie },
    });
    assert.equal(replayBalance.status, 401);
  } finally {
    await cleanup();
  }
});

test('PostgreSQL ACID economy backend runs BEGIN -> SELECT FOR UPDATE -> INSERT -> UPDATE -> COMMIT via HTTP', async () => {
  const executedSql: string[] = [];
  const accountRows = new Map<string, EconomyAccountRow>();
  const ledgerRows = new Map<string, EconomyLedgerRow[]>();

  const mockPgPool: PgTransactionalPool = {
    async connect() {
      return {
        async query<TRow extends Record<string, unknown>>(text: string, values: unknown[] = []) {
          const sql = text.replace(/\s+/g, ' ').trim();
          executedSql.push(sql);

          if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') {
            return { rows: [] as TRow[], rowCount: 0 };
          }
          if (sql.startsWith('INSERT INTO economy_accounts')) {
            const cmdrId = String(values[0]);
            if (!accountRows.has(cmdrId)) {
              accountRows.set(cmdrId, {
                commander_id: cmdrId,
                castle_level: Number(values[1]),
                balances_json: JSON.parse(String(values[2])),
                troops_json: JSON.parse(String(values[3])),
                total_tax_collected_wire: String(values[4]),
                last_action_claim_json: JSON.parse(String(values[5])),
                version: Number(values[6]),
                updated_at: String(values[7]),
              });
              ledgerRows.set(cmdrId, []);
            }
            return { rows: [] as TRow[], rowCount: 1 };
          }
          if (sql.includes('FROM economy_accounts')) {
            const row = accountRows.get(String(values[0]));
            return { rows: (row ? [row] : []) as unknown as TRow[], rowCount: row ? 1 : 0 };
          }
          if (sql.includes('FROM economy_ledger_entries')) {
            const rows = ledgerRows.get(String(values[0])) ?? [];
            return { rows: rows as unknown as TRow[], rowCount: rows.length };
          }
          if (sql.startsWith('INSERT INTO economy_ledger_entries')) {
            const cmdrId = String(values[0]);
            const list = ledgerRows.get(cmdrId) ?? [];
            list.push({
              commander_id: cmdrId,
              seq: Number(values[1]),
              tx_id: String(values[2]),
              event_id: String(values[3]),
              idempotency_key: String(values[4]),
              resource: values[5] as EconomyLedgerRow['resource'],
              direction: values[6] as EconomyLedgerRow['direction'],
              amount_wire: String(values[7]),
              balance_after_wire: String(values[8]),
              reason: values[9] as EconomyLedgerRow['reason'],
              prev_hash: String(values[10]),
              entry_hash: String(values[11]),
              created_at_iso: String(values[12]),
            });
            ledgerRows.set(cmdrId, list);
            return { rows: [] as TRow[], rowCount: 1 };
          }
          if (sql.startsWith('UPDATE economy_accounts')) {
            const cmdrId = String(values[0]);
            const existing = accountRows.get(cmdrId);
            if (!existing || existing.version !== Number(values[8])) {
              return { rows: [] as TRow[], rowCount: 0 };
            }
            accountRows.set(cmdrId, {
              commander_id: cmdrId,
              castle_level: Number(values[1]),
              balances_json: JSON.parse(String(values[2])),
              troops_json: JSON.parse(String(values[3])),
              total_tax_collected_wire: String(values[4]),
              last_action_claim_json: JSON.parse(String(values[5])),
              version: Number(values[6]),
              updated_at: String(values[7]),
            });
            return { rows: [] as TRow[], rowCount: 1 };
          }
          return { rows: [] as TRow[], rowCount: 0 };
        },
        release() {},
      };
    },
  };

  const { baseUrl, cleanup } = await startEphemeralRuntime({ pgPool: mockPgPool });
  try {
    const loginRes = await fetch(`${baseUrl}/api/auth/player-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ commanderId: 'pg-cmdr-1', displayName: 'PG Sovereign' }),
    });
    const cookie = extractSessionCookie(loginRes);

    const upgradeRes = await fetch(`${baseUrl}/api/online/economy/castle-upgrade`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ idempotencyKey: 'pg-castle-up-1' }),
    });
    assert.equal(upgradeRes.status, 200);
    const upgradeJson = (await upgradeRes.json()) as {
      ok: boolean;
      backend: string;
      newLevel: number;
    };
    assert.equal(upgradeJson.backend, 'postgres');
    assert.equal(upgradeJson.newLevel, 2);

    assert.equal(executedSql.includes('BEGIN'), true);
    assert.equal(
      executedSql.some((s) => s.includes('FOR UPDATE')),
      true
    );
    assert.equal(
      executedSql.some((s) => s.startsWith('INSERT INTO economy_ledger_entries')),
      true
    );
    assert.equal(executedSql.includes('COMMIT'), true);
  } finally {
    await cleanup();
  }
});

test('OpenAPI 3.2 contract parity: every path documented in docs/openapi.yaml is mounted on Express', () => {
  const openapiText = fs.readFileSync(path.resolve(process.cwd(), 'docs/openapi.yaml'), 'utf8');
  const documentedPaths = Array.from(openapiText.matchAll(/^ {2}(\/[^\s:]+):$/gm)).map((m) => m[1]);
  assert.ok(documentedPaths.length >= 30, 'Expected at least 30 OpenAPI paths');

  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vr-openapi-test-'));
  const runtime = createVoxelServerRuntime({
    port: 0,
    dataDir,
    enableTickLoop: false,
    securityConfig: {
      isProduction: false,
      sessionSecret: 'openapi-parity-secret-0123456789',
      adminPasskey: 'openapi-parity-passkey',
      allowProductionGodMode: false,
      ephemeralSessionSecretGenerated: false,
      ephemeralDevPasskeyGenerated: false,
      failClosedMisconfigured: false,
      misconfigurationReason: null,
    },
  });

  try {
    const mountedPaths = new Set<string>();
    const routerStack =
      (
        runtime.app as unknown as {
          router?: { stack?: Array<{ route?: { path?: string | string[] } }> };
        }
      ).router?.stack ?? [];
    for (const layer of routerStack) {
      const p = layer.route?.path;
      if (typeof p === 'string') mountedPaths.add(p);
      else if (Array.isArray(p)) p.forEach((item) => mountedPaths.add(item));
    }

    for (const docPath of documentedPaths) {
      assert.equal(
        mountedPaths.has(docPath),
        true,
        `OpenAPI documented route ${docPath} is not mounted on Express`
      );
    }
  } finally {
    void runtime.shutdown();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test('VIP authoritative routes, signed raw-body webhook, and encrypted AES-256-GCM DSAR export work end-to-end', async () => {
  const testKeyHex = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  const sessionSecret = 'integration-test-session-secret-0123456789abcdef';
  const { baseUrl, cleanup } = await startEphemeralRuntime({
    extraEnv: {
      VOXEL_ENCRYPTION_KEY_RING: `1:${testKeyHex}`,
      VOXEL_ENCRYPTION_ACTIVE_KEY_ID: '1',
    },
  });

  try {
    const loginRes = await fetch(`${baseUrl}/api/auth/player-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ commanderId: 'vip-int-cmdr-1', displayName: 'Sovereign Tester' }),
    });
    assert.equal(loginRes.status, 200);
    const cookie = extractSessionCookie(loginRes);
    const loginJson = (await loginRes.json()) as { session: { commanderId: string } };
    const commanderId = loginJson.session.commanderId;

    // 1. Check initial VIP status
    const statusRes = await fetch(`${baseUrl}/api/online/vip/status`, {
      method: 'GET',
      headers: { Cookie: cookie },
    });
    assert.equal(statusRes.status, 200);
    const statusJson = (await statusRes.json()) as {
      ok: boolean;
      lifecycleStatus: string;
      effectiveTier: string;
    };
    assert.equal(statusJson.ok, true);
    assert.equal(statusJson.effectiveTier, 'free');
    assert.equal(statusJson.lifecycleStatus, 'FREE');

    // 2. Activate silver_vanguard via signed raw-body VIP billing webhook
    const actPayload = JSON.stringify({
      eventId: 'int-wh-act-1',
      commanderId,
      eventType: 'SUBSCRIPTION_ACTIVATED',
      targetTier: 'silver_vanguard',
      billingCycle: 'monthly',
      eventTimestampMs: Date.now() + 1_000,
    });
    const tsHeader = String(Math.floor(Date.now() / 1000));
    const actSig = crypto
      .createHmac('sha256', sessionSecret)
      .update(`${tsHeader}.${actPayload}`)
      .digest('hex');

    const actWhRes = await fetch(`${baseUrl}/api/online/vip/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-voxel-webhook-timestamp': tsHeader,
        'x-voxel-webhook-signature': actSig,
      },
      body: actPayload,
    });
    assert.equal(actWhRes.status, 200);
    const actWhJson = (await actWhRes.json()) as {
      ok: boolean;
      lifecycleStatus: string;
      effectiveTier: string;
    };
    assert.equal(actWhJson.ok, true);
    assert.equal(actWhJson.effectiveTier, 'silver_vanguard');
    assert.equal(actWhJson.lifecycleStatus, 'ACTIVE');

    // 3. Claim daily VIP stipend once and confirm second claim returns 409
    const stipendRes = await fetch(`${baseUrl}/api/online/vip/stipend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({}),
    });
    assert.equal(stipendRes.status, 200);
    const stipendDupRes = await fetch(`${baseUrl}/api/online/vip/stipend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({}),
    });
    assert.equal(stipendDupRes.status, 409);

    // 4. Transition to PAST_DUE via signed raw-body webhook
    const pastDuePayload = JSON.stringify({
      eventId: 'int-wh-pastdue-1',
      commanderId,
      eventType: 'PAYMENT_PAST_DUE',
      eventTimestampMs: Date.now() + 2_000,
    });
    const pastDueSig = crypto
      .createHmac('sha256', sessionSecret)
      .update(`${tsHeader}.${pastDuePayload}`)
      .digest('hex');

    const whRes = await fetch(`${baseUrl}/api/online/vip/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-voxel-webhook-timestamp': tsHeader,
        'x-voxel-webhook-signature': pastDueSig,
      },
      body: pastDuePayload,
    });
    assert.equal(whRes.status, 200);
    const whJson = (await whRes.json()) as {
      ok: boolean;
      lifecycleStatus: string;
    };
    assert.equal(whJson.ok, true);
    assert.equal(whJson.lifecycleStatus, 'PAST_DUE');

    // 5. Reject forged webhook signature
    const badWhRes = await fetch(`${baseUrl}/api/online/vip/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-voxel-webhook-timestamp': tsHeader,
        'x-voxel-webhook-signature':
          '0000000000000000000000000000000000000000000000000000000000000000',
      },
      body: pastDuePayload,
    });
    assert.equal(badWhRes.status, 401);

    // 6. Encrypted AES-256-GCM DSAR account export decrypts cleanly with configured key ring
    const exportRes = await fetch(`${baseUrl}/api/online/account/export?encrypted=true`, {
      method: 'GET',
      headers: { Cookie: cookie },
    });
    assert.equal(exportRes.status, 200);
    const exportJson = (await exportRes.json()) as {
      ok: boolean;
      encrypted: boolean;
      aadContext: string;
      encryptedEnvelope: string;
    };
    assert.equal(exportJson.encrypted, true);
    const keyRing = resolveEnvelopeKeyRingFromEnv({
      VOXEL_ENCRYPTION_KEY_RING: `1:${testKeyHex}`,
      VOXEL_ENCRYPTION_ACTIVE_KEY_ID: '1',
    });
    assert.ok(keyRing, 'Expected resolved test encryption key ring');
    const decrypted = decryptJsonEnvelope<{
      account: { commanderId: string };
      vipSubscription: { lifecycleStatus: string };
    }>({
      envelope: exportJson.encryptedEnvelope,
      keyRing,
      purpose: 'dsar-export',
      aadContext: exportJson.aadContext,
    });
    assert.equal(decrypted.payload.account.commanderId, commanderId);
    assert.equal(decrypted.payload.vipSubscription.lifecycleStatus, 'PAST_DUE');
  } finally {
    await cleanup();
  }
});

test('progression APIs enforce authoritative hero summon, ascension, node harvest, and global leaderboard sync', async () => {
  const { baseUrl, runtime, cleanup } = await startEphemeralRuntime();
  try {
    const loginRes = await fetch(`${baseUrl}/api/auth/player-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        commanderId: 'prog-cmdr-01',
        commanderName: 'Marshal Kael',
        email: 'kael@voxelrealms.example',
      }),
    });
    assert.equal(loginRes.status, 200);
    const cookie = extractSessionCookie(loginRes);
    const loginJson = (await loginRes.json()) as {
      session?: { commanderId?: string };
      commanderId?: string;
    };
    const activeCommanderId =
      loginJson.session?.commanderId ?? loginJson.commanderId ?? 'prog-cmdr-01';

    // Credit diamonds through the hash-chained ledger so integrity remains valid
    await runtime.ctx.economyService.mutateAccount({
      commanderId: activeCommanderId,
      mutate: (currentAccount) => {
        const res = applyAuthoritativeEconomyTransaction(currentAccount, {
          idempotencyKey: 'int-seed-diamonds-01',
          resource: 'diamonds',
          direction: 'credit',
          amountWire: '25000',
          reason: 'QUEST_REWARD',
          serverAuthorizedCredit: true,
        });
        return {
          ok: res.ok,
          replayed: res.ok ? res.replayed : false,
          account: res.ok ? res.account : undefined,
          newEntries: res.ok ? res.account.ledger.slice(-1) : [],
          result: res,
        };
      },
    });

    // 1. Summon 1x hero
    const summonRes = await fetch(`${baseUrl}/api/online/progression/hero-summon`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ count: 1, idempotencyKey: 'int-hero-summon-01' }),
    });
    assert.equal(summonRes.status, 200);
    const summonJson = (await summonRes.json()) as {
      ok: boolean;
      summoned: Array<{ id: string; star: number }>;
      pity: { totalPulls: number };
    };
    assert.equal(summonJson.ok, true);
    assert.equal(summonJson.summoned.length, 1);
    assert.equal(summonJson.pity.totalPulls, 1);

    // 2. Ascend the summoned hero from 1* -> 2*
    const heroId = summonJson.summoned[0].id;
    const ascendRes = await fetch(`${baseUrl}/api/online/progression/hero-ascend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ heroId, idempotencyKey: 'int-hero-ascend-01' }),
    });
    assert.equal(ascendRes.status, 200);
    const ascendJson = (await ascendRes.json()) as { ok: boolean; newStar: number };
    assert.equal(ascendJson.ok, true);
    assert.equal(ascendJson.newStar, 2);

    // 3. Claim resource node harvest on authoritative world node rn_steel_6
    const gatherRes = await fetch(`${baseUrl}/api/online/progression/gather-claim`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        nodeId: 'rn_steel_6',
        resourceType: 'steel',
        nodeLevel: 6,
        durationSec: 15,
        weatherYieldMultiplier: 1.25,
        idempotencyKey: 'int-gather-claim-01',
      }),
    });
    assert.equal(gatherRes.status, 200);
    const gatherJson = (await gatherRes.json()) as { ok: boolean; harvestedAmountWire: string };
    assert.equal(gatherJson.ok, true);
    assert.ok(BigInt(gatherJson.harvestedAmountWire) > 0n);

    // 3b. Reject unknown nodeId (404), forged diamond resourceType on steel node (400), and rapid cooldown burst (429)
    const unknownNodeRes = await fetch(`${baseUrl}/api/online/progression/gather-claim`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        nodeId: 'forged_diamond_node_999',
        resourceType: 'diamond',
        nodeLevel: 10,
        durationSec: 60,
        idempotencyKey: 'int-gather-forged-node',
      }),
    });
    assert.equal(unknownNodeRes.status, 404);

    const forgedTypeRes = await fetch(`${baseUrl}/api/online/progression/gather-claim`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        nodeId: 'rn_steel_6',
        resourceType: 'diamond',
        nodeLevel: 10,
        durationSec: 60,
        idempotencyKey: 'int-gather-forged-type',
      }),
    });
    assert.equal(forgedTypeRes.status, 400);

    const cooldownBurstRes = await fetch(`${baseUrl}/api/online/progression/gather-claim`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        nodeId: 'rn_wood_4',
        resourceType: 'wood',
        nodeLevel: 4,
        durationSec: 10,
        idempotencyKey: 'int-gather-cooldown-burst',
      }),
    });
    assert.equal(cooldownBurstRes.status, 429);

    // 4. Sync global leaderboard standing and reject forged castleLevel > 100
    const forgedRes = await fetch(`${baseUrl}/api/online/leaderboard/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        commanderName: 'Marshal Kael',
        clanTag: 'VALOR',
        castleLevel: 150,
        powerWire: '999999999',
        monstersSlain: 42,
      }),
    });
    assert.equal(forgedRes.status, 400);

    const syncRes = await fetch(`${baseUrl}/api/online/leaderboard/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        commanderName: 'Marshal Kael',
        clanTag: 'VALOR',
        castleLevel: 88,
        powerWire: '250000000000000',
        monstersSlain: 1240,
      }),
    });
    assert.equal(syncRes.status, 200);
    const syncJson = (await syncRes.json()) as { ok: boolean; rank: number };
    assert.equal(syncJson.ok, true);
    assert.ok(syncJson.rank >= 1);

    // 5. Query public global leaderboard (castleLevel clamped to authoritative economy level)
    const boardRes = await fetch(`${baseUrl}/api/online/leaderboard?sortBy=power`);
    assert.equal(boardRes.status, 200);
    const boardJson = (await boardRes.json()) as {
      ok: boolean;
      players: Array<{ commanderId: string; rank: number; castleLevel: number }>;
      clans: Array<{ clanTag: string }>;
    };
    assert.equal(boardJson.ok, true);
    const syncedPlayer = boardJson.players.find((p) => p.commanderId === activeCommanderId);
    assert.ok(syncedPlayer, 'Expected synced commander on global leaderboard');
    assert.equal(
      syncedPlayer.castleLevel,
      1,
      'Non-staff leaderboard castleLevel must clamp to authoritative server economy level'
    );
    assert.ok(boardJson.clans.length > 0);

    // 6. Reject unknown heroId ascension with forged client rarity/currentStar
    const forgedHeroRes = await fetch(`${baseUrl}/api/online/progression/hero-ascend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        heroId: 'forged_unknown_hero',
        rarity: 'divine',
        currentStar: 1,
        idempotencyKey: 'int-forged-hero-01',
      }),
    });
    assert.equal(forgedHeroRes.status, 404);

    // 7. Reject path-traversal nodeId on gather-claim
    const badNodeRes = await fetch(`${baseUrl}/api/online/progression/gather-claim`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        nodeId: '../etc/passwd',
        resourceType: 'steel',
        nodeLevel: 5,
        durationSec: 10,
      }),
    });
    assert.equal(badNodeRes.status, 400);

    // 8. GDPR/DSR export and full erasure cover hero roster, pity, nodes, and leaderboard entry
    const exportRes = await fetch(`${baseUrl}/api/online/account/export`, {
      headers: { Cookie: cookie },
    });
    assert.equal(exportRes.status, 200);
    const exportJson = (await exportRes.json()) as {
      ok: boolean;
      heroes: Array<{ id: string }>;
      leaderboardEntry: { commanderId: string } | null;
    };
    assert.equal(exportJson.ok, true);
    assert.ok(exportJson.heroes.length >= 1);
    assert.equal(exportJson.leaderboardEntry?.commanderId, activeCommanderId);

    const eraseRes = await fetch(`${baseUrl}/api/online/account`, {
      method: 'DELETE',
      headers: { Cookie: cookie },
    });
    assert.equal(eraseRes.status, 200);
    const eraseJson = (await eraseRes.json()) as {
      ok: boolean;
      erased: boolean;
      erasedRecords: { heroProgression: boolean; leaderboardEntry: boolean };
    };
    assert.equal(eraseJson.ok, true);
    assert.equal(eraseJson.erased, true);
    assert.equal(eraseJson.erasedRecords.heroProgression, true);
    assert.equal(eraseJson.erasedRecords.leaderboardEntry, true);

    const afterEraseBoard = (await (
      await fetch(`${baseUrl}/api/online/leaderboard?sortBy=power`)
    ).json()) as {
      players: Array<{ commanderId: string }>;
    };
    assert.equal(
      afterEraseBoard.players.some((p) => p.commanderId === activeCommanderId),
      false,
      'Erased commander must be removed from public leaderboard'
    );
  } finally {
    await cleanup();
  }
});

test('production VIP webhook fails closed when VOXEL_VIP_WEBHOOK_SECRET is missing or reuses sessionSecret', async () => {
  const prodDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vr-prod-wh-'));
  const prodSessionSecret = 'prod-session-secret-0123456789abcdef0123456789';
  const runtimeNoWh = createVoxelServerRuntime({
    port: 0,
    dataDir: prodDataDir,
    enableTickLoop: false,
    env: { NODE_ENV: 'production' },
    securityConfig: {
      isProduction: true,
      sessionSecret: prodSessionSecret,
      adminPasskey: 'prod-operator-passkey-strong',
      allowProductionGodMode: false,
      ephemeralSessionSecretGenerated: false,
      ephemeralDevPasskeyGenerated: false,
      failClosedMisconfigured: false,
      misconfigurationReason: null,
    },
  });

  await new Promise<void>((resolve) => {
    runtimeNoWh.httpServer.listen(0, '127.0.0.1', () => resolve());
  });
  try {
    const addr = runtimeNoWh.httpServer.address();
    if (!addr || typeof addr === 'string') throw new Error('Expected TCP port');
    const baseUrl = `http://127.0.0.1:${addr.port}`;
    const tsHeader = String(Math.floor(Date.now() / 1000));
    const payload = JSON.stringify({
      eventId: 'prod-wh-test-1',
      commanderId: 'cmdr-prod-1',
      eventType: 'SUBSCRIPTION_ACTIVATED',
      targetTier: 'silver_vanguard',
    });
    const sigWithSessionSecret = crypto
      .createHmac('sha256', prodSessionSecret)
      .update(`${tsHeader}.${payload}`)
      .digest('hex');

    const res = await fetch(`${baseUrl}/api/online/vip/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-voxel-webhook-timestamp': tsHeader,
        'x-voxel-webhook-signature': sigWithSessionSecret,
      },
      body: payload,
    });
    assert.equal(res.status, 503);
  } finally {
    await runtimeNoWh.shutdown();
    fs.rmSync(prodDataDir, { recursive: true, force: true });
  }
});

test('USB Guard enforces hardware isolation headers, Charge-Safe HTTP 423 lockdown, and emergency revocation', async () => {
  const { baseUrl, cleanup } = await startEphemeralRuntime();
  try {
    const authRes = await fetch(`${baseUrl}/api/auth/player-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        commanderId: 'cmdr-usb-guard-1',
        displayName: 'Shielded Commander',
      }),
    });
    assert.equal(authRes.status, 200);
    const policyHeader = authRes.headers.get('permissions-policy') ?? '';
    for (const token of ['usb=()', 'hid=()', 'serial=()', 'bluetooth=()']) {
      assert.equal(
        policyHeader.includes(token),
        true,
        `Express Permissions-Policy must include ${token}`
      );
    }
    const cookie = extractSessionCookie(authRes);

    // 1. Report rigged-cable BadUSB burst anomaly -> auto-engages Charge-Safe Lock
    const anomalyRes = await fetch(`${baseUrl}/api/online/security/usb-guard`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
      },
      body: JSON.stringify({
        action: 'report_anomaly',
        threatKind: 'badusb_keystroke_burst',
        reason: 'Automated test: simulated rigged cable burst at 71 keys/sec',
      }),
    });
    assert.equal(anomalyRes.status, 200);
    const anomalyBody = (await anomalyRes.json()) as {
      ok: boolean;
      chargeSafeState: { locked: boolean; anomalyCount: number };
    };
    assert.equal(anomalyBody.ok, true);
    assert.equal(anomalyBody.chargeSafeState.locked, true);
    assert.equal(anomalyBody.chargeSafeState.anomalyCount, 1);

    // 2. While Charge-Safe Locked, economy, VIP, export, and delete must all return 423 Locked
    const blockedEconomy = await fetch(`${baseUrl}/api/online/economy/transact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        idempotencyKey: 'usb-lock-tx-1',
        resource: 'wood',
        direction: 'debit',
        amountWire: '1',
        reason: 'MARKET_TRADE',
      }),
    });
    assert.equal(blockedEconomy.status, 423);
    const blockedEconomyBody = (await blockedEconomy.json()) as { code: string };
    assert.equal(blockedEconomyBody.code, 'CHARGE_SAFE_LOCKED');

    const blockedExport = await fetch(`${baseUrl}/api/online/account/export`, {
      headers: { Cookie: cookie },
    });
    assert.equal(blockedExport.status, 423);

    const blockedDelete = await fetch(`${baseUrl}/api/online/account`, {
      method: 'DELETE',
      headers: { Cookie: cookie },
    });
    assert.equal(blockedDelete.status, 423);

    // 3. Unlock restores access cleanly
    const unlockRes = await fetch(`${baseUrl}/api/online/security/usb-guard`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ action: 'unlock' }),
    });
    assert.equal(unlockRes.status, 200);
    const allowedExport = await fetch(`${baseUrl}/api/online/account/export`, {
      headers: { Cookie: cookie },
    });
    assert.equal(allowedExport.status, 200);

    // 4. Emergency revoke locks account AND immediately invalidates the active session cookie
    const revokeRes = await fetch(`${baseUrl}/api/online/security/usb-guard`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        action: 'emergency_revoke',
        threatKind: 'untrusted_charger_policy',
      }),
    });
    assert.equal(revokeRes.status, 200);
    const revokeBody = (await revokeRes.json()) as { sessionRevoked: boolean };
    assert.equal(revokeBody.sessionRevoked, true);

    const replayedGuard = await fetch(`${baseUrl}/api/online/security/usb-guard`, {
      headers: { Cookie: cookie },
    });
    assert.equal(replayedGuard.status, 401);
  } finally {
    await cleanup();
  }
});

test('Audit remediations: guest takeover blocked, ticket PII isolated across guests, VIP requires idempotencyKey, Charge-Safe gates progression, and metrics token enforced', async () => {
  const { baseUrl, cleanup } = await startEphemeralRuntime({
    extraEnv: { VOXEL_METRICS_TOKEN: 'metrics-secret-token-0123456789abcdef' },
  });
  try {
    // 1. Metrics & ops readiness require valid VOXEL_METRICS_TOKEN when configured
    const unauthMetrics = await fetch(`${baseUrl}/metrics`);
    assert.equal(unauthMetrics.status, 401);
    const authMetrics = await fetch(`${baseUrl}/metrics`, {
      headers: { Authorization: 'Bearer metrics-secret-token-0123456789abcdef' },
    });
    assert.equal(authMetrics.status, 200);

    // 2. Guest session takeover prevention
    const g1Res = await fetch(`${baseUrl}/api/auth/player-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'Guest Alpha' }),
    });
    assert.equal(g1Res.status, 200);
    const g1Cookie = extractSessionCookie(g1Res);
    const g1Json = (await g1Res.json()) as { session: { commanderId: string } };
    const g1Id = g1Json.session.commanderId;

    const hijackRes = await fetch(`${baseUrl}/api/auth/player-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ commanderId: g1Id, displayName: 'Attacker' }),
    });
    assert.equal(hijackRes.status, 403);

    const g2Res = await fetch(`${baseUrl}/api/auth/player-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'Guest Beta' }),
    });
    assert.equal(g2Res.status, 200);
    const g2Cookie = extractSessionCookie(g2Res);
    const g2Json = (await g2Res.json()) as { session: { commanderId: string } };
    assert.notEqual(g2Json.session.commanderId, g1Id);

    // 3. Support ticket PII isolation across non-staff & guests
    const t1Res = await fetch(`${baseUrl}/api/admin/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: g1Cookie },
      body: JSON.stringify({
        category: 'administration',
        subject: 'Alpha Private Issue',
        message: 'Confidential alpha detail',
      }),
    });
    assert.equal(t1Res.status, 200);
    const t1Json = (await t1Res.json()) as {
      ok: boolean;
      ticket: { id: string };
      tickets?: unknown;
    };
    assert.equal(t1Json.ok, true);
    assert.equal(t1Json.tickets, undefined, 'Non-staff ticket submit must not return all tickets');

    const g2ExportRes = await fetch(`${baseUrl}/api/online/account/export`, {
      headers: { Cookie: g2Cookie },
    });
    assert.equal(g2ExportRes.status, 200);
    const g2Export = (await g2ExportRes.json()) as { supportTickets: Array<{ id: string }> };
    assert.equal(
      g2Export.supportTickets.some((t) => t.id === t1Json.ticket.id),
      false,
      'Guest Beta DSR export must never include Guest Alpha support ticket'
    );

    // Deleting Guest Beta must NOT delete Guest Alpha's ticket
    const g2DelRes = await fetch(`${baseUrl}/api/online/account`, {
      method: 'DELETE',
      headers: { Cookie: g2Cookie },
    });
    assert.equal(g2DelRes.status, 200);

    const g1ExportRes = await fetch(`${baseUrl}/api/online/account/export`, {
      headers: { Cookie: g1Cookie },
    });
    const g1Export = (await g1ExportRes.json()) as { supportTickets: Array<{ id: string }> };
    assert.equal(
      g1Export.supportTickets.some((t) => t.id === t1Json.ticket.id),
      true,
      'Guest Alpha ticket must survive Guest Beta account deletion'
    );

    // 4. VIP activation requires explicit caller idempotencyKey (>= 8 chars)
    const missingIdemVip = await fetch(`${baseUrl}/api/online/vip/activate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: g1Cookie },
      body: JSON.stringify({ targetTier: 'silver_vanguard', billingCycle: 'monthly' }),
    });
    assert.equal(missingIdemVip.status, 400);

    // 5. Charge-Safe lockdown gates progression endpoints (hero-summon, gather-claim, leaderboard/sync)
    await fetch(`${baseUrl}/api/online/security/usb-guard`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: g1Cookie },
      body: JSON.stringify({ action: 'lock', threatKind: 'manual_charge_safe' }),
    });
    const lockedSummon = await fetch(`${baseUrl}/api/online/progression/hero-summon`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: g1Cookie },
      body: JSON.stringify({ count: 1, idempotencyKey: 'locked-summon-1' }),
    });
    assert.equal(lockedSummon.status, 423);
    const lockedGather = await fetch(`${baseUrl}/api/online/progression/gather-claim`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: g1Cookie },
      body: JSON.stringify({
        nodeId: 'rn_wood_4',
        resourceType: 'wood',
        nodeLevel: 4,
        durationSec: 10,
        idempotencyKey: 'locked-gather-1',
      }),
    });
    assert.equal(lockedGather.status, 423);

    const lockedSync = await fetch(`${baseUrl}/api/online/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: g1Cookie },
      body: JSON.stringify({ displayName: 'Locked Sync Attempt' }),
    });
    assert.equal(lockedSync.status, 423);
  } finally {
    await cleanup();
  }
});

test('Phase A audit fixes: WS broadcast amplification blocked, PG DSAR export complete with LIMIT, concurrent gather serialized, VIP stipend retry-safe, pagination & 96-bit guest IDs', async () => {
  // 1. PostgreSQL DSAR export completeness + bounded LIMIT scan + concurrent gather & VIP stipend failure recovery
  const accountRows = new Map<string, EconomyAccountRow>();
  const ledgerRows = new Map<string, EconomyLedgerRow[]>();
  const executedSql: string[] = [];
  let delayNextMutationMs = 0;
  let failStipendResource: string | null = null;

  const mockPgPool: PgTransactionalPool = {
    async connect() {
      return {
        async query<TRow extends Record<string, unknown> = Record<string, unknown>>(
          text: string,
          values: unknown[] = []
        ) {
          const sql = text.replace(/\s+/g, ' ').trim();
          executedSql.push(sql);

          if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') {
            return { rows: [] as TRow[], rowCount: 0 };
          }
          if (sql.startsWith('INSERT INTO economy_accounts')) {
            const cmdrId = String(values[0]);
            if (!accountRows.has(cmdrId)) {
              accountRows.set(cmdrId, {
                commander_id: cmdrId,
                castle_level: Number(values[1]),
                balances_json: JSON.parse(String(values[2])),
                troops_json: JSON.parse(String(values[3])),
                total_tax_collected_wire: String(values[4]),
                last_action_claim_json: JSON.parse(String(values[5])),
                version: Number(values[6]),
                updated_at: String(values[7]),
              });
              ledgerRows.set(cmdrId, []);
            }
            return { rows: [] as TRow[], rowCount: 1 };
          }
          if (sql.includes('FROM economy_accounts')) {
            if (delayNextMutationMs > 0 && sql.includes('FOR UPDATE')) {
              const delay = delayNextMutationMs;
              await new Promise((resolve) => setTimeout(resolve, delay));
            }
            const row = accountRows.get(String(values[0]));
            return { rows: (row ? [row] : []) as unknown as TRow[], rowCount: row ? 1 : 0 };
          }
          if (sql.includes('FROM economy_ledger_entries')) {
            const rows = ledgerRows.get(String(values[0])) ?? [];
            return { rows: rows.slice(-200) as unknown as TRow[], rowCount: rows.length };
          }
          if (sql.startsWith('INSERT INTO economy_ledger_entries')) {
            const cmdrId = String(values[0]);
            const resource = String(values[5]);
            if (failStipendResource && resource === failStipendResource) {
              failStipendResource = null;
              throw new Error('Simulated transient PostgreSQL blip on stipend credit');
            }
            const list = ledgerRows.get(cmdrId) ?? [];
            const key = String(values[4]);
            if (list.some((r) => r.idempotency_key === key)) {
              return { rows: [] as TRow[], rowCount: 0 };
            }
            list.push({
              commander_id: cmdrId,
              seq: Number(values[1]),
              tx_id: String(values[2]),
              event_id: String(values[3]),
              idempotency_key: key,
              resource: resource as EconomyLedgerRow['resource'],
              direction: String(values[6]) as EconomyLedgerRow['direction'],
              amount_wire: String(values[7]),
              balance_after_wire: String(values[8]),
              reason: String(values[9]) as EconomyLedgerRow['reason'],
              prev_hash: String(values[10]),
              entry_hash: String(values[11]),
              created_at_iso: String(values[12]),
            });
            ledgerRows.set(cmdrId, list);
            return { rows: [] as TRow[], rowCount: 1 };
          }
          if (sql.startsWith('UPDATE economy_accounts')) {
            const cmdrId = String(values[0]);
            const existing = accountRows.get(cmdrId);
            if (!existing || existing.version !== Number(values[8])) {
              return { rows: [] as TRow[], rowCount: 0 };
            }
            accountRows.set(cmdrId, {
              commander_id: cmdrId,
              castle_level: Number(values[1]),
              balances_json: JSON.parse(String(values[2])),
              troops_json: JSON.parse(String(values[3])),
              total_tax_collected_wire: String(values[4]),
              last_action_claim_json: JSON.parse(String(values[5])),
              version: Number(values[6]),
              updated_at: String(values[7]),
            });
            return { rows: [] as TRow[], rowCount: 1 };
          }
          return { rows: [] as TRow[], rowCount: 0 };
        },
        release() {},
      };
    },
  };

  const { baseUrl, runtime, cleanup } = await startEphemeralRuntime({
    isProduction: false,
    pgPool: mockPgPool,
  });

  try {
    // 96-bit guest ID entropy check
    const g1Res = await fetch(`${baseUrl}/api/auth/player-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'PhaseA Commander' }),
    });
    assert.equal(g1Res.status, 200);
    const g1Cookie = extractSessionCookie(g1Res);
    const g1Data = (await g1Res.json()) as { session: { commanderId: string } };
    assert.match(
      g1Data.session.commanderId,
      /^guest-[0-9a-f]{24}$/,
      'Guest commanderId should use 96-bit hex entropy'
    );

    // Execute concurrent gather-claim requests with delayed PG lock -> must serialize so 2nd gets 429 cooldown
    delayNextMutationMs = 30;
    const [gatherA, gatherB] = await Promise.all([
      fetch(`${baseUrl}/api/online/progression/gather-claim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: g1Cookie },
        body: JSON.stringify({
          nodeId: 'rn_wood_4',
          resourceType: 'wood',
          nodeLevel: 4,
          durationSec: 10,
          idempotencyKey: 'race-gather-a',
        }),
      }),
      fetch(`${baseUrl}/api/online/progression/gather-claim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: g1Cookie },
        body: JSON.stringify({
          nodeId: 'rn_wood_4',
          resourceType: 'wood',
          nodeLevel: 4,
          durationSec: 10,
          idempotencyKey: 'race-gather-b',
        }),
      }),
    ]);
    delayNextMutationMs = 0;
    const statuses = [gatherA.status, gatherB.status].sort((a, b) => a - b);
    assert.deepEqual(
      statuses,
      [200, 429],
      'Concurrent gather-claim requests must serialize via per-commander lock so cooldown blocks the 2nd'
    );

    // PostgreSQL DSAR export MUST include authoritative PG economyAccount & query with LIMIT
    const exportRes = await fetch(`${baseUrl}/api/online/account/export`, {
      headers: { Cookie: g1Cookie },
    });
    assert.equal(exportRes.status, 200);
    const exportJson = (await exportRes.json()) as {
      ok: boolean;
      economyAccount: { commanderId: string; ledger: Array<{ idempotencyKey: string }> } | null;
      backingStores: { economyBackend: string };
    };
    assert.equal(exportJson.backingStores.economyBackend, 'postgres');
    assert.ok(
      exportJson.economyAccount,
      'DSAR export in Postgres mode must include economyAccount'
    );
    assert.equal(exportJson.economyAccount.commanderId, g1Data.session.commanderId);
    assert.equal(exportJson.economyAccount.ledger.length, 1);
    assert.ok(
      executedSql.some((s) => s.includes('FROM economy_ledger_entries') && s.includes('LIMIT $2')),
      'economyService.getAccount must apply bounded LIMIT $2 on economy_ledger_entries'
    );

    // Mid-loop VIP stipend failure must return 503 without marking stipend claimed, allowing clean retry
    failStipendResource = 'steel';
    const stipendFailRes = await fetch(`${baseUrl}/api/online/vip/stipend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: g1Cookie },
    });
    assert.equal(stipendFailRes.status, 503);

    const stipendRetryRes = await fetch(`${baseUrl}/api/online/vip/stipend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: g1Cookie },
    });
    assert.equal(
      stipendRetryRes.status,
      200,
      'Retrying VIP stipend after transient DB failure must succeed without forfeiting daily rewards'
    );

    // Paginated GET /api/online/status
    await fetch(`${baseUrl}/api/online/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: g1Cookie },
      body: JSON.stringify({ displayName: 'Cmdr One' }),
    });
    const g2Res = await fetch(`${baseUrl}/api/auth/player-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'Cmdr Two' }),
    });
    const g2Cookie = extractSessionCookie(g2Res);
    await fetch(`${baseUrl}/api/online/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: g2Cookie },
      body: JSON.stringify({ displayName: 'Cmdr Two' }),
    });

    const pagedStatusRes = await fetch(`${baseUrl}/api/online/status?limit=1&offset=0`);
    assert.equal(pagedStatusRes.status, 200);
    const pagedStatus = (await pagedStatusRes.json()) as {
      totalCommanders: number;
      pagination: { limit: number; offset: number; returned: number };
      commanders: unknown[];
    };
    assert.ok(pagedStatus.totalCommanders >= 2);
    assert.equal(pagedStatus.pagination.limit, 1);
    assert.equal(pagedStatus.pagination.returned, 1);
    assert.equal(pagedStatus.commanders.length, 1);

    // WebSocket broadcast amplification DoS guard: unauthenticated `{}` must NOT broadcast snapshots to sector peers
    const wsUrl = `${baseUrl.replace('http://', 'ws://')}/ws/siege?sector=A1`;
    const wsPeer1 = new WebSocket(wsUrl);
    const wsPeer2 = new WebSocket(wsUrl);
    await Promise.all([
      new Promise<void>((resolve, reject) => {
        wsPeer1.addEventListener('open', () => resolve(), { once: true });
        wsPeer1.addEventListener('error', (e) => reject(e), { once: true });
      }),
      new Promise<void>((resolve, reject) => {
        wsPeer2.addEventListener('open', () => resolve(), { once: true });
        wsPeer2.addEventListener('error', (e) => reject(e), { once: true });
      }),
    ]);

    // Wait briefly for initial connect handshake frames to settle
    await new Promise((resolve) => setTimeout(resolve, 60));

    let amplifiedSnapshotsReceived = 0;
    wsPeer2.addEventListener('message', (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as { opcode?: string };
        if (msg.opcode === 'S2C_FULL_SIEGE_SNAPSHOT') {
          amplifiedSnapshotsReceived += 1;
        }
      } catch {
        // ignore
      }
    });

    const rejectedBefore = runtime.ctx.opsCounters.wsFramesRejected;
    wsPeer1.send('{}');
    wsPeer1.send(JSON.stringify({ opcode: 'UNKNOWN_OPCODE' }));
    await new Promise((resolve) => setTimeout(resolve, 100));

    assert.equal(
      amplifiedSnapshotsReceived,
      0,
      'Unauthenticated no-op/unknown WS frames must never broadcast S2C_FULL_SIEGE_SNAPSHOT to other peers'
    );
    assert.ok(
      runtime.ctx.opsCounters.wsFramesRejected >= rejectedBefore + 2,
      'Unknown/no-op WS frames must increment wsFramesRejected counter'
    );

    wsPeer1.close();
    wsPeer2.close();
  } finally {
    await cleanup();
  }
});

test('Authoritative Crafting and Sect Hierarchy endpoints enforce auth, Charge-Safe guard, bounds, and idempotency', async () => {
  const { baseUrl, cleanup } = await startEphemeralRuntime();
  try {
    // 1. Unauthenticated requests fail closed with 401
    const unauthCraft = await fetch(`${baseUrl}/api/online/progression/craft`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recipeId: 'craft_pill_qi_condensation', focusDialPct: 80 }),
    });
    assert.equal(unauthCraft.status, 401);

    const unauthSect = await fetch(`${baseUrl}/api/online/progression/sect-action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actionType: 'dual_cultivate' }),
    });
    assert.equal(unauthSect.status, 401);

    // 2. Authenticate player session
    const authRes = await fetch(`${baseUrl}/api/auth/player-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'Daoist Crafter' }),
    });
    assert.equal(authRes.status, 200);
    const cookie = extractSessionCookie(authRes);

    // 3. Unknown recipe rejected with 400
    const badRecipe = await fetch(`${baseUrl}/api/online/progression/craft`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ recipeId: 'non_existent_pill', focusDialPct: 75 }),
    });
    assert.equal(badRecipe.status, 400);

    // 4. Authoritative craft succeeds & idempotency key replays cleanly without double deduction
    const craftIdem = 'craft-idem-test-0001';
    const craft1 = await fetch(`${baseUrl}/api/online/progression/craft`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        recipeId: 'craft_pill_qi_condensation',
        focusDialPct: 80,
        idempotencyKey: craftIdem,
      }),
    });
    assert.equal(craft1.status, 200);
    const craft1Json = (await craft1.json()) as {
      ok: boolean;
      replayed: boolean;
      totalCraftsCompleted: number;
      materials: { spiritHerbs: number };
    };
    assert.equal(craft1Json.ok, true);
    assert.equal(craft1Json.replayed, false);
    assert.equal(craft1Json.totalCraftsCompleted, 1);

    const craftReplay = await fetch(`${baseUrl}/api/online/progression/craft`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        recipeId: 'craft_pill_qi_condensation',
        focusDialPct: 80,
        idempotencyKey: craftIdem,
      }),
    });
    assert.equal(craftReplay.status, 200);
    const craftReplayJson = (await craftReplay.json()) as {
      replayed: boolean;
      totalCraftsCompleted: number;
    };
    assert.equal(craftReplayJson.replayed, true);
    assert.equal(craftReplayJson.totalCraftsCompleted, 1);

    // 5. Sect actions: bounds check + donate + dual_cultivate + claim_vault
    const badDonation = await fetch(`${baseUrl}/api/online/progression/sect-action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ actionType: 'donate', amount: 5 }),
    });
    assert.equal(badDonation.status, 400);

    const donateRes = await fetch(`${baseUrl}/api/online/progression/sect-action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        actionType: 'donate',
        amount: 300,
        idempotencyKey: 'sect-donate-test-0001',
      }),
    });
    assert.equal(donateRes.status, 200);
    const donateJson = (await donateRes.json()) as {
      ok: boolean;
      sectState: { contributionPoints: number; vault: { spiritStones: number } };
    };
    assert.equal(donateJson.ok, true);
    assert.ok(donateJson.sectState.contributionPoints >= 150);

    const dualRes = await fetch(`${baseUrl}/api/online/progression/sect-action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        actionType: 'dual_cultivate',
        companionId: 'companion_su_qingxue',
        idempotencyKey: 'sect-dual-test-0001',
      }),
    });
    assert.equal(dualRes.status, 200);
    const dualJson = (await dualRes.json()) as {
      ok: boolean;
      sectState: { dualBond: { companionId: string; sessionsCompleted: number } };
    };
    assert.equal(dualJson.sectState.dualBond.companionId, 'companion_su_qingxue');
    assert.equal(dualJson.sectState.dualBond.sessionsCompleted, 1);

    // 6. Charge-Safe Lockdown returns 423 on both craft and sect-action
    await fetch(`${baseUrl}/api/online/security/usb-guard`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ action: 'lock', threatKind: 'manual_charge_safe' }),
    });
    const lockedCraft = await fetch(`${baseUrl}/api/online/progression/craft`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ recipeId: 'craft_pill_qi_condensation', focusDialPct: 50 }),
    });
    assert.equal(lockedCraft.status, 423);
    const lockedSect = await fetch(`${baseUrl}/api/online/progression/sect-action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ actionType: 'claim_vault' }),
    });
    assert.equal(lockedSect.status, 423);
  } finally {
    await cleanup();
  }
});
