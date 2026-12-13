/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'node:crypto';
import type { PgTransactionalPool } from './economyRepository';
import { isValidPersistedStore } from '../server/storeFactory';
import type { PersistedMultiRegionStore } from '../server/types';

export const GLOBAL_REALM_STORE_SECTOR_CODE = '__global_realm_store__';

export interface RealmStoreSnapshotRecord {
  store: PersistedMultiRegionStore;
  version: number;
  checksumSha256: string;
  clusterId: string;
  updatedAtIso: string;
}

/**
 * Computes a deterministic SHA-256 digest of a serialized realm store snapshot
 * so corrupted or tampered JSONB rows are rejected on hydration.
 */
export function computeRealmSnapshotChecksum(serializedJson: string): string {
  return crypto.createHash('sha256').update(serializedJson, 'utf8').digest('hex');
}

/**
 * Strips the `economyAccounts` sub-map when PostgreSQL `economy_accounts` /
 * `economy_ledger_entries` already hold the authoritative economy ledger,
 * keeping `realm_snapshots` focused on non-economy realm domains
 * (VIP subscriptions, heroes, moderation, tickets, Charge-Safe locks,
 * leaderboards, commanders, decrees, audit log, and siege sectors).
 */
export function buildExternalizedRealmStorePayload(
  store: PersistedMultiRegionStore
): PersistedMultiRegionStore {
  return {
    ...store,
    economyAccounts: {},
  };
}

/**
 * Atomically upserts the non-economy realm store into PostgreSQL `realm_snapshots`
 * using `INSERT ... ON CONFLICT (sector_code) DO UPDATE` with optimistic version increment
 * and a SHA-256 integrity digest.
 */
export async function saveRealmStoreSnapshotToPg(
  pool: PgTransactionalPool,
  store: PersistedMultiRegionStore
): Promise<{ version: number; checksumSha256: string }> {
  const payload = buildExternalizedRealmStorePayload(store);
  const serialized = JSON.stringify(payload);
  const checksumSha256 = computeRealmSnapshotChecksum(serialized);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await client.query<{ version: number }>(
      `INSERT INTO realm_snapshots (
        cluster_id,
        sector_code,
        snapshot_json,
        checksum_sha256,
        version,
        updated_at
      ) VALUES ($1, $2, $3::jsonb, $4, 1, NOW())
      ON CONFLICT (sector_code) DO UPDATE SET
        cluster_id = EXCLUDED.cluster_id,
        snapshot_json = EXCLUDED.snapshot_json,
        checksum_sha256 = EXCLUDED.checksum_sha256,
        version = realm_snapshots.version + 1,
        updated_at = NOW()
      RETURNING version`,
      [store.primaryClusterId, GLOBAL_REALM_STORE_SECTOR_CODE, serialized, checksumSha256]
    );
    await client.query('COMMIT');
    const version = Number(result.rows[0]?.version ?? 1);
    return { version, checksumSha256 };
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // Ignore rollback error on dropped connection
    }
    throw err;
  } finally {
    client.release?.();
  }
}

interface RawRealmSnapshotRow extends Record<string, unknown> {
  cluster_id: string;
  sector_code: string;
  snapshot_json: unknown;
  checksum_sha256: string;
  version: number;
  updated_at?: Date | string | null;
}

/**
 * Loads the latest persisted non-economy realm store from PostgreSQL `realm_snapshots`,
 * verifying SHA-256 checksum integrity and structural validity before returning.
 * Returns `null` when no row exists, or throws if checksum/shape verification fails.
 */
export async function loadRealmStoreSnapshotFromPg(
  pool: PgTransactionalPool
): Promise<RealmStoreSnapshotRecord | null> {
  const client = await pool.connect();
  try {
    const result = await client.query<RawRealmSnapshotRow>(
      `SELECT cluster_id, sector_code, snapshot_json, checksum_sha256, version, updated_at
       FROM realm_snapshots
       WHERE sector_code = $1
       LIMIT 1`,
      [GLOBAL_REALM_STORE_SECTOR_CODE]
    );
    const row = result.rows[0];
    if (!row) return null;

    const rawObj =
      typeof row.snapshot_json === 'string'
        ? (JSON.parse(row.snapshot_json) as unknown)
        : row.snapshot_json;

    const serialized =
      typeof row.snapshot_json === 'string' ? row.snapshot_json : JSON.stringify(rawObj);
    const expectedChecksum = computeRealmSnapshotChecksum(serialized);
    if (expectedChecksum !== row.checksum_sha256) {
      throw new Error(
        `PostgreSQL realm_snapshots checksum mismatch for ${GLOBAL_REALM_STORE_SECTOR_CODE}`
      );
    }

    if (!isValidPersistedStore(rawObj)) {
      throw new Error(
        `PostgreSQL realm_snapshots payload failed PersistedMultiRegionStore validation`
      );
    }

    const updatedAtIso =
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : typeof row.updated_at === 'string'
          ? row.updated_at
          : rawObj.lastDiskFlushIso || new Date().toISOString();

    return {
      store: rawObj,
      version: Number(row.version ?? 1),
      checksumSha256: row.checksum_sha256,
      clusterId: row.cluster_id,
      updatedAtIso,
    };
  } finally {
    client.release?.();
  }
}
