/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  InMemoryCoordinationStore,
  RedisRestCoordinationStore,
  createCoordinationStore,
} from './coordinationStore';

test('InMemoryCoordinationStore revokes sessions and sweeps expired entries', async () => {
  const store = new InMemoryCoordinationStore(100);
  assert.equal(store.backendKind, 'memory');
  assert.equal(store.isSessionRevoked('sess-1'), false);

  await store.revokeSession('sess-1', 5_000);
  assert.equal(store.isSessionRevoked('sess-1'), true);
  assert.equal(store.getRevokedCount(), 1);

  const removed = store.sweepExpired(Date.now() + 10_000);
  assert.equal(removed, 1);
  assert.equal(store.isSessionRevoked('sess-1'), false);
});

test('RedisRestCoordinationStore writes revocations to external REST endpoint and reads remotely', async () => {
  const calls: Array<{ url: string; method: string; body?: string }> = [];
  const mockFetch = (async (url: string | URL | Request, init?: RequestInit) => {
    const urlStr = String(url);
    calls.push({ url: urlStr, method: init?.method || 'GET', body: String(init?.body ?? '') });
    if (urlStr.includes('/get/')) {
      return new Response(JSON.stringify({ result: '1' }), { status: 200 });
    }
    return new Response(JSON.stringify([{ result: 'OK' }]), { status: 200 });
  }) as typeof fetch;

  const redisStore = new RedisRestCoordinationStore({
    restUrl: 'https://redis.example.test',
    restToken: 'secret-token',
    fetchImpl: mockFetch,
  });

  await redisStore.revokeSession('sess-abc', 30_000);
  assert.equal(redisStore.isSessionRevoked('sess-abc'), true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://redis.example.test/pipeline');

  const remoteRevoked = await redisStore.isSessionRevokedAsync('sess-other-pod');
  assert.equal(remoteRevoked, true);
  assert.equal(redisStore.isSessionRevoked('sess-other-pod'), true);
});

test('createCoordinationStore selects Redis REST only when both env vars are configured', () => {
  const mem = createCoordinationStore({});
  assert.equal(mem.backendKind, 'memory');

  const redis = createCoordinationStore({
    REDIS_REST_URL: 'https://redis.example.test',
    REDIS_REST_TOKEN: 'tok',
  });
  assert.equal(redis.backendKind, 'redis_rest');
});

test('RedisRestCoordinationStore reports degraded=true on HTTP 503 and network errors', async () => {
  const httpErrStore = new RedisRestCoordinationStore({
    restUrl: 'https://redis.example.test',
    restToken: 'tok',
    fetchImpl: (async () => new Response('Unavailable', { status: 503 })) as typeof fetch,
  });
  const res503 = await httpErrStore.checkSessionRevocationAsync('sess-503');
  assert.equal(res503.revoked, false);
  assert.equal(res503.degraded, true);
  assert.match(res503.error ?? '', /503/);

  const netErrStore = new RedisRestCoordinationStore({
    restUrl: 'https://redis.example.test',
    restToken: 'tok',
    fetchImpl: (async () => {
      throw new Error('ECONNREFUSED');
    }) as typeof fetch,
  });
  const resNet = await netErrStore.checkSessionRevocationAsync('sess-net');
  assert.equal(resNet.revoked, false);
  assert.equal(resNet.degraded, true);
  assert.match(resNet.error ?? '', /ECONNREFUSED/);
});

test('Privileged /api/admin/state fails closed with HTTP 503 when Redis revocation store is degraded', async () => {
  const os = await import('node:os');
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { createVoxelServerRuntime } = await import('./createApp');
  const { resolveServerRuntimeSecurityConfig } = await import('../game/serverAuth');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vr-coord-failclosed-'));
  let failRedis = false;
  const flakyRedis = new RedisRestCoordinationStore({
    restUrl: 'https://redis.example.test',
    restToken: 'tok',
    fetchImpl: (async () => {
      if (failRedis) {
        throw new Error('Redis REST timeout');
      }
      return new Response(JSON.stringify({ result: null }), { status: 200 });
    }) as typeof fetch,
  });

  const securityConfig = resolveServerRuntimeSecurityConfig({
    NODE_ENV: 'production',
    VOXEL_SESSION_SECRET: '0123456789abcdef0123456789abcdef0123456789abcdef',
    VOXEL_ADMIN_PASSKEY: 'test-operator-passkey-2026',
  });
  const runtime = createVoxelServerRuntime({
    port: 0,
    dataDir: tmpDir,
    securityConfig,
    coordinationStore: flakyRedis,
    enableTickLoop: false,
  });

  await new Promise<void>((resolve) => {
    runtime.httpServer.listen(0, '127.0.0.1', () => resolve());
  });

  try {
    const addr = runtime.httpServer.address();
    assert.ok(addr && typeof addr === 'object');
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    const loginRes = await fetch(`${baseUrl}/api/auth/admin-login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: baseUrl,
      },
      body: JSON.stringify({
        email: 'creatergame31@gmail.com',
        passkey: 'test-operator-passkey-2026',
      }),
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(loginRes.status, 200);
    const cookie = (loginRes.headers.get('set-cookie') || '').split(';')[0] || '';
    assert.ok(cookie.startsWith('vr_session='));

    // Healthy Redis allows authenticated admin access
    const okRes = await fetch(`${baseUrl}/api/admin/state`, {
      headers: { Cookie: cookie },
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(okRes.status, 200);

    // Degraded Redis fails closed with HTTP 503 and increments coordinationErrors
    failRedis = true;
    const degradedRes = await fetch(`${baseUrl}/api/admin/state`, {
      headers: { Cookie: cookie },
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(degradedRes.status, 503);
    assert.equal(runtime.ctx.opsCounters.coordinationErrors, 1);
  } finally {
    await runtime.shutdown();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
