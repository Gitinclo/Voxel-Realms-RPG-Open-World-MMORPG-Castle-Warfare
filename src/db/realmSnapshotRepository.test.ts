/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import type { PgTransactionalPool } from './economyRepository';
import {
  GLOBAL_REALM_STORE_SECTOR_CODE,
  loadRealmStoreSnapshotFromPg,
  saveRealmStoreSnapshotToPg,
} from './realmSnapshotRepository';
import { createDefaultStore } from '../server/storeFactory';

function createInMemoryRealmSnapshotPool(): {
  pool: PgTransactionalPool;
  rows: Map<
    string,
    {
      cluster_id: string;
      sector_code: string;
      snapshot_json: string;
      checksum_sha256: string;
      version: number;
      updated_at: Date;
    }
  >;
} {
  const rows = new Map<
    string,
    {
      cluster_id: string;
      sector_code: string;
      snapshot_json: string;
      checksum_sha256: string;
      version: number;
      updated_at: Date;
    }
  >();

  const pool: PgTransactionalPool = {
    connect: async () => ({
      query: async <T = Record<string, unknown>>(sql: string, params?: unknown[]) => {
        const trimmed = sql.trim();
        if (trimmed === 'BEGIN' || trimmed === 'COMMIT' || trimmed === 'ROLLBACK') {
          return { rows: [] as T[], rowCount: 0 };
        }
        if (trimmed.startsWith('INSERT INTO realm_snapshots')) {
          const [clusterId, sectorCode, snapshotJson, checksumSha256] = params as [
            string,
            string,
            string,
            string,
          ];
          const existing = rows.get(sectorCode);
          const nextVersion = existing ? existing.version + 1 : 1;
          rows.set(sectorCode, {
            cluster_id: clusterId,
            sector_code: sectorCode,
            snapshot_json: snapshotJson,
            checksum_sha256: checksumSha256,
            version: nextVersion,
            updated_at: new Date('2026-12-13T00:00:00Z'),
          });
          return { rows: [{ version: nextVersion }] as T[], rowCount: 1 };
        }
        if (trimmed.startsWith('SELECT cluster_id, sector_code, snapshot_json')) {
          const [sectorCode] = params as [string];
          const found = rows.get(sectorCode);
          return { rows: (found ? [found] : []) as T[], rowCount: found ? 1 : 0 };
        }
        throw new Error(`Unexpected SQL in realmSnapshotRepository test: ${sql}`);
      },
      release: () => {},
    }),
  };

  return { pool, rows };
}

test('realmSnapshotRepository saves, increments version, strips economyAccounts, and hydrates all non-economy domains', async () => {
  const { pool } = createInMemoryRealmSnapshotPool();

  // Initially empty
  assert.equal(await loadRealmStoreSnapshotFromPg(pool), null);

  const store = createDefaultStore();
  store.speciesSwitchGlobalApproved = true;
  store.vipSubscriptions = {
    'cmdr-pg-1': {
      activeTier: 'golden_immortal',
      billingCycle: 'monthly',
      subscribedAtDateKey: '2026-12-13',
      expiresAtDaysRemaining: 30,
      autoRenewEnabled: true,
      lastStipendClaimDateKey: '2026-12-13',
      totalStipendsClaimed: 1,
      vipLoyaltyPoints: 250,
      simulatedVipDayOffset: 0,
      lifecycleStatus: 'ACTIVE',
    },
  };
  store.chargeSafeLocks = {
    'cmdr-pg-1': {
      locked: true,
      reason: 'Public USB detected',
      lockedAtIso: '2026-12-13T00:00:00Z',
      lastEventKind: null,
      anomalyCount: 1,
      updatedAtIso: '2026-12-13T00:00:00Z',
    },
  };
  store.economyAccounts = {
    'cmdr-pg-1': {
      commanderId: 'cmdr-pg-1',
      castleLevel: 5,
      balances: {
        wood: '100',
        steel: '100',
        copper: '50',
        oil: '25',
        grain: '100',
        diamonds: '50',
        spiritStones: '10',
      },
      troops: { shieldbearers: {}, shooters: {}, bombers: {} },
      totalTaxCollectedWire: '0',
      lastActionClaimMs: {},
      ledger: [],
      idempotencyIndex: {},
      version: 1,
      updatedAtIso: '2026-12-13T00:00:00Z',
    },
  };

  const firstSave = await saveRealmStoreSnapshotToPg(pool, store);
  assert.equal(firstSave.version, 1);
  assert.equal(firstSave.checksumSha256.length, 64);

  const secondSave = await saveRealmStoreSnapshotToPg(pool, store);
  assert.equal(secondSave.version, 2);

  const loaded = await loadRealmStoreSnapshotFromPg(pool);
  assert.ok(loaded);
  assert.equal(loaded.version, 2);
  assert.equal(loaded.store.speciesSwitchGlobalApproved, true);
  assert.equal(loaded.store.vipSubscriptions?.['cmdr-pg-1']?.activeTier, 'golden_immortal');
  assert.equal(loaded.store.chargeSafeLocks?.['cmdr-pg-1']?.locked, true);
  assert.deepEqual(
    loaded.store.economyAccounts,
    {},
    'economyAccounts must be stripped because economy_accounts table owns economy persistence'
  );
});

test('realmSnapshotRepository rejects tampered JSONB payloads with checksum mismatch', async () => {
  const { pool, rows } = createInMemoryRealmSnapshotPool();
  const store = createDefaultStore();
  await saveRealmStoreSnapshotToPg(pool, store);

  const stored = rows.get(GLOBAL_REALM_STORE_SECTOR_CODE);
  assert.ok(stored);
  stored.snapshot_json = stored.snapshot_json.replace(
    '"speciesSwitchGlobalApproved":false',
    '"speciesSwitchGlobalApproved":true'
  );

  await assert.rejects(
    () => loadRealmStoreSnapshotFromPg(pool),
    /checksum mismatch/i,
    'Tampered PostgreSQL snapshot must fail checksum verification'
  );
});

test('createVoxelServerRuntime persists non-economy mutations to PostgreSQL and hydrates a fresh runtime on restart', async () => {
  const fs = await import('node:fs');
  const os = await import('node:os');
  const path = await import('node:path');
  const { createVoxelServerRuntime } = await import('../server/createApp');

  const { pool } = createInMemoryRealmSnapshotPool();
  const dataDir1 = fs.mkdtempSync(path.join(os.tmpdir(), 'vr-pg-snap-1-'));
  const dataDir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'vr-pg-snap-2-'));

  const securityConfig = {
    isProduction: false,
    sessionSecret: 'pg-snapshot-test-secret-0123456789abcdef',
    adminPasskey: 'pg-snapshot-admin-passkey-9876543210',
    allowProductionGodMode: false,
    ephemeralSessionSecretGenerated: false,
    ephemeralDevPasskeyGenerated: false,
    failClosedMisconfigured: false,
    misconfigurationReason: null,
  };

  try {
    const rt1 = createVoxelServerRuntime({
      port: 0,
      dataDir: dataDir1,
      securityConfig,
      pgPool: pool,
      enableTickLoop: false,
    });
    rt1.ctx.store.speciesSwitchGlobalApproved = true;
    rt1.ctx.store.activeDecrees.unshift({
      id: 'dec_pg_test',
      authorEmail: 'creatergame31@gmail.com',
      authorRole: 'owner_admin',
      message: 'Persisted across pod restarts via PostgreSQL realm_snapshots',
      createdAtIso: '2026-12-13T00:00:00Z',
    });
    rt1.ctx.persistStoreToDisk(rt1.ctx.store);
    await rt1.shutdown();

    // Boot a brand-new runtime with a completely empty local dataDir and hydrate from PostgreSQL
    const rt2 = createVoxelServerRuntime({
      port: 0,
      dataDir: dataDir2,
      securityConfig,
      pgPool: pool,
      enableTickLoop: false,
    });
    assert.equal(rt2.ctx.store.speciesSwitchGlobalApproved, false);
    const hydrated = await rt2.hydrateFromPg();
    assert.equal(hydrated.hydrated, true);
    assert.ok(hydrated.version >= 1);
    assert.equal(rt2.ctx.store.speciesSwitchGlobalApproved, true);
    assert.equal(rt2.ctx.store.activeDecrees[0]?.id, 'dec_pg_test');
    await rt2.shutdown();
  } finally {
    fs.rmSync(dataDir1, { recursive: true, force: true });
    fs.rmSync(dataDir2, { recursive: true, force: true });
  }
});
