/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
  var _drizzleDb: NodePgDatabase<typeof schema> | undefined;
}

const TRANSIENT_PG_IDLE_CODES = new Set([
  '57P01',
  '57P02',
  '57P03',
  '08006',
  '08001',
  'ECONNRESET',
  'ETIMEDOUT',
  'EPIPE',
  'ECONNABORTED',
]);

export function isTransientPgIdleError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const candidate = err as { code?: unknown; message?: unknown };
  const code = typeof candidate.code === 'string' ? candidate.code : '';
  if (code && TRANSIENT_PG_IDLE_CODES.has(code)) {
    return true;
  }
  const message = typeof candidate.message === 'string' ? candidate.message : '';
  return (
    /connection terminated unexpectedly/i.test(message) ||
    /server closed the connection unexpectedly/i.test(message) ||
    /terminating connection due to administrator command/i.test(message) ||
    /client has encountered a connection error/i.test(message) ||
    /socket hang up/i.test(message)
  );
}

export function isPostgresConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(env.SQL_HOST && env.SQL_USER && env.SQL_DB_NAME);
}

export const createPool = () => {
  if (!global._postgresPool) {
    global._postgresPool = new Pool({
      host: process.env.SQL_HOST,
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME,
      max: 10,
      idleTimeoutMillis: 25_000,
      connectionTimeoutMillis: 15_000,
      keepAlive: true,
      keepAliveInitialDelayMillis: 10_000,
      allowExitOnIdle: true,
    });

    global._postgresPool.on('error', (err) => {
      const message = err instanceof Error ? err.message : String(err);
      if (isTransientPgIdleError(err)) {
        console.info(
          `[SQL Pool] Idle Cloud SQL connection recycled (${message}); next query will open a fresh client.`
        );
        return;
      }
      const errWithCode = err as Error & { code?: unknown };
      const code = typeof errWithCode.code === 'string' ? errWithCode.code : 'unknown';
      console.error(`[SQL Pool] PostgreSQL pool error (${code}): ${message}`);
    });
  }
  return global._postgresPool;
};

export async function closePool(): Promise<void> {
  const pool = global._postgresPool;
  global._postgresPool = undefined;
  global._drizzleDb = undefined;
  if (pool) {
    await pool.end().catch(() => {
      // Ignore already-closed pool errors during graceful shutdown
    });
  }
}

export const getDb = (): NodePgDatabase<typeof schema> => {
  if (!global._drizzleDb) {
    global._drizzleDb = drizzle(createPool(), { schema });
  }
  return global._drizzleDb;
};

export const db: NodePgDatabase<typeof schema> = new Proxy({} as NodePgDatabase<typeof schema>, {
  get(_target, prop, receiver) {
    const instance = getDb();
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === 'function' ? value.bind(instance) : value;
  },
});
