/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import type { Response } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import {
  AuthRequest,
  createRequireAuthMiddleware,
  verifyFirebaseBearerToken,
} from './auth.ts';

function makeMockResponse() {
  let statusCode = 200;
  let jsonBody: unknown = null;
  const res = {
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(body: unknown) {
      jsonBody = body;
      return res;
    },
  } as unknown as Response;
  return {
    res,
    getStatus: () => statusCode,
    getBody: () => jsonBody,
  };
}

test('verifyFirebaseBearerToken rejects missing, non-Bearer, and whitespace-only headers', async () => {
  const uncalledAuth = async () => {
    throw new Error('getAuth should not be called for malformed header');
  };

  assert.deepEqual(await verifyFirebaseBearerToken(undefined, uncalledAuth), {
    ok: false,
    error: 'Unauthorized: Missing token',
  });
  assert.deepEqual(await verifyFirebaseBearerToken('Basic abc123', uncalledAuth), {
    ok: false,
    error: 'Unauthorized: Missing token',
  });
  assert.deepEqual(await verifyFirebaseBearerToken('Bearer    ', uncalledAuth), {
    ok: false,
    error: 'Unauthorized: Empty token',
  });
});

test('verifyFirebaseBearerToken rejects missing uid subject and verification exceptions', async () => {
  const noUidAuth = async () => ({
    verifyIdToken: async () => ({ email: 'nouid@example.com' }) as unknown as DecodedIdToken,
  });
  assert.deepEqual(await verifyFirebaseBearerToken('Bearer fake-jwt', noUidAuth), {
    ok: false,
    error: 'Unauthorized: Invalid token subject',
  });

  const failingAuth = async () => ({
    verifyIdToken: async () => {
      throw new Error('Token expired');
    },
  });
  assert.deepEqual(await verifyFirebaseBearerToken('Bearer expired-jwt', failingAuth), {
    ok: false,
    error: 'Unauthorized: Invalid token',
  });
});

test('verifyFirebaseBearerToken returns decoded token on valid Bearer JWT', async () => {
  const decodedToken = {
    uid: 'firebase_uid_123',
    email: 'commander@example.com',
    name: 'Commander Solara',
  } as unknown as DecodedIdToken;

  let observedToken = '';
  const validAuth = async () => ({
    verifyIdToken: async (token: string) => {
      observedToken = token;
      return decodedToken;
    },
  });

  const result = await verifyFirebaseBearerToken('Bearer   valid.jwt.token  ', validAuth);
  assert.equal(observedToken, 'valid.jwt.token');
  assert.deepEqual(result, { ok: true, decoded: decodedToken });
});

test('createRequireAuthMiddleware enforces 401 on invalid token and attaches req.user on valid token', async () => {
  const decodedToken = {
    uid: 'uid_auth_ok',
    email: 'vanguard@example.com',
  } as unknown as DecodedIdToken;

  const middleware = createRequireAuthMiddleware(async () => ({
    verifyIdToken: async (token: string) => {
      if (token === 'good-token') return decodedToken;
      throw new Error('Invalid signature');
    },
  }));

  // 1. Missing header -> 401, next not called
  const badReq = { headers: {} } as AuthRequest;
  const badRes = makeMockResponse();
  let nextCalled = false;
  await middleware(badReq, badRes.res, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(badRes.getStatus(), 401);
  assert.deepEqual(badRes.getBody(), { ok: false, error: 'Unauthorized: Missing token' });

  // 2. Valid header -> next called and req.user populated
  const goodReq = { headers: { authorization: 'Bearer good-token' } } as AuthRequest;
  const goodRes = makeMockResponse();
  await middleware(goodReq, goodRes.res, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
  assert.equal(goodReq.user?.uid, 'uid_auth_ok');
  assert.equal(goodReq.user?.email, 'vanguard@example.com');
});
