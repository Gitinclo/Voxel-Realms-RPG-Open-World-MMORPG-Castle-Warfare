/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Real Firebase Firestore Rules Emulator Verification Suite.
 *
 * Executes live REST `:commit` / `GET` requests with unsigned emulator JWTs
 * against a running Firestore Emulator (FIRESTORE_EMULATOR_HOST, default 127.0.0.1:8080)
 * using server-side `REQUEST_TIME` field transforms so every `firestore.rules`
 * invariant (including `request.time`, `diff().affectedKeys()`, `isValidCodexIdList`,
 * monotonic progression caps, and admin/RBAC boundaries) is evaluated by the real
 * Firebase Rules engine.
 *
 * Usage:
 *   firebase emulators:exec --only firestore --project demo-voxel-realms "node scripts/verify-firestore-emulator.mjs"
 */

import assert from 'node:assert/strict';

const PROJECT_ID =
  process.env.GCLOUD_PROJECT || process.env.FIREBASE_PROJECT || 'demo-voxel-realms';
const EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
const BASE_URL = `http://${EMULATOR_HOST}/v1/projects/${PROJECT_ID}/databases/(default)`;
const DOC_PREFIX = `projects/${PROJECT_ID}/databases/(default)/documents`;

function base64Url(obj) {
  return Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');
}

function createEmulatorToken({ uid, email, emailVerified = true }) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url({ alg: 'none', typ: 'JWT' });
  const payload = base64Url({
    iss: `https://securetoken.google.com/${PROJECT_ID}`,
    aud: PROJECT_ID,
    auth_time: now,
    user_id: uid,
    sub: uid,
    iat: now,
    exp: now + 3600,
    email,
    email_verified: emailVerified,
    firebase: {
      identities: { email: [email] },
      sign_in_provider: 'password',
    },
  });
  return `${header}.${payload}.`;
}

function encodeValue(value) {
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') {
    if (Number.isInteger(value)) return { integerValue: String(value) };
    return { doubleValue: value };
  }
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map(encodeValue) } };
  }
  if (value && typeof value === 'object' && value.__timestampValue) {
    return { timestampValue: value.__timestampValue };
  }
  throw new Error(`Unsupported Firestore value: ${JSON.stringify(value)}`);
}

function encodeFields(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj)) {
    fields[k] = encodeValue(v);
  }
  return fields;
}

async function clearEmulator() {
  const res = await fetch(
    `http://${EMULATOR_HOST}/emulator/v1/projects/${PROJECT_ID}/databases/(default)/documents`,
    {
      method: 'DELETE',
      signal: AbortSignal.timeout(10_000),
    }
  );
  assert.equal(res.status, 200, `Failed to clear Firestore emulator: HTTP ${res.status}`);
}

async function getDoc(docPath, token) {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const res = await fetch(`${BASE_URL}/documents/${docPath}`, {
    method: 'GET',
    headers,
    signal: AbortSignal.timeout(10_000),
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

async function commitWrite({
  docPath,
  fields,
  serverTimestampFields = ['updatedAt'],
  existsPrecondition,
  token,
}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  const write = {
    update: {
      name: `${DOC_PREFIX}/${docPath}`,
      fields: encodeFields(fields),
    },
    updateTransforms: serverTimestampFields.map((fieldPath) => ({
      fieldPath,
      setToServerValue: 'REQUEST_TIME',
    })),
  };
  if (typeof existsPrecondition === 'boolean') {
    write.currentDocument = { exists: existsPrecondition };
  }
  const res = await fetch(`${BASE_URL}/documents:commit`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ writes: [write] }),
    signal: AbortSignal.timeout(10_000),
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

async function main() {
  await clearEmulator();

  const playerA = createEmulatorToken({
    uid: 'player_alpha_01',
    email: 'alpha@voxelrealms.test',
    emailVerified: true,
  });
  const playerB = createEmulatorToken({
    uid: 'player_beta_02',
    email: 'beta@voxelrealms.test',
    emailVerified: true,
  });
  const unverifiedA = createEmulatorToken({
    uid: 'player_alpha_01',
    email: 'alpha@voxelrealms.test',
    emailVerified: false,
  });
  const adminToken = createEmulatorToken({
    uid: 'admin_sovereign_01',
    email: 'creatergame31@gmail.com',
    emailVerified: true,
  });

  // 1. Unauthenticated access denied (fail-closed)
  const anonRead = await getDoc('users/player_alpha_01/public/profile', null);
  assert.equal(anonRead.status, 403, 'Unauthenticated read must be denied');

  // 2. Unverified email user denied
  const unverifiedCreate = await commitWrite({
    docPath: 'users/player_alpha_01/private/account',
    fields: {
      uid: 'player_alpha_01',
      email: 'alpha@voxelrealms.test',
      role: 'player',
    },
    serverTimestampFields: ['createdAt', 'updatedAt'],
    existsPrecondition: false,
    token: unverifiedA,
  });
  assert.equal(unverifiedCreate.status, 403, 'Unverified email user must be denied');

  // 3. Verified owner cannot self-assign admin role
  const forgedAdminAccount = await commitWrite({
    docPath: 'users/player_alpha_01/private/account',
    fields: {
      uid: 'player_alpha_01',
      email: 'alpha@voxelrealms.test',
      role: 'admin',
    },
    serverTimestampFields: ['createdAt', 'updatedAt'],
    existsPrecondition: false,
    token: playerA,
  });
  assert.equal(forgedAdminAccount.status, 403, 'Client cannot self-assign role=admin');

  // 4. Verified owner valid private account create succeeds
  const validAccount = await commitWrite({
    docPath: 'users/player_alpha_01/private/account',
    fields: {
      uid: 'player_alpha_01',
      email: 'alpha@voxelrealms.test',
      role: 'player',
    },
    serverTimestampFields: ['createdAt', 'updatedAt'],
    existsPrecondition: false,
    token: playerA,
  });
  assert.equal(
    validAccount.status,
    200,
    `Valid private account create failed: ${JSON.stringify(validAccount.body)}`
  );

  // 5. Non-admin cannot forge vipRank or inflated initial castleLevel on public profile
  const forgedVipProfile = await commitWrite({
    docPath: 'users/player_alpha_01/public/profile',
    fields: {
      uid: 'player_alpha_01',
      commanderName: 'Alpha',
      allianceTag: 'VXR',
      castleLevel: 1,
      cultivationRealmIndex: 0,
      vipRank: 3,
      karmaValue: 0,
      garrisonTroopsWire: '10',
      discoveredCodexCount: 0,
    },
    existsPrecondition: false,
    token: playerA,
  });
  assert.equal(forgedVipProfile.status, 403, 'Non-admin cannot forge vipRank > 0');

  const forgedCastleProfile = await commitWrite({
    docPath: 'users/player_alpha_01/public/profile',
    fields: {
      uid: 'player_alpha_01',
      commanderName: 'Alpha',
      allianceTag: 'VXR',
      castleLevel: 50,
      cultivationRealmIndex: 0,
      vipRank: 0,
      karmaValue: 0,
      garrisonTroopsWire: '10',
      discoveredCodexCount: 0,
    },
    existsPrecondition: false,
    token: playerA,
  });
  assert.equal(forgedCastleProfile.status, 403, 'Non-admin cannot forge initial castleLevel > 15');

  // 6. Valid initial public profile succeeds
  const validProfile = await commitWrite({
    docPath: 'users/player_alpha_01/public/profile',
    fields: {
      uid: 'player_alpha_01',
      commanderName: 'Alpha',
      allianceTag: 'VXR',
      castleLevel: 1,
      cultivationRealmIndex: 0,
      vipRank: 0,
      karmaValue: 0,
      garrisonTroopsWire: '10',
      discoveredCodexCount: 0,
    },
    existsPrecondition: false,
    token: playerA,
  });
  assert.equal(
    validProfile.status,
    200,
    `Valid public profile create failed: ${JSON.stringify(validProfile.body)}`
  );

  // 7. Bounded monotonic progression on update (+5 castleLevel cap, immutable vipRank)
  const excessiveJump = await commitWrite({
    docPath: 'users/player_alpha_01/public/profile',
    fields: {
      uid: 'player_alpha_01',
      commanderName: 'Alpha',
      allianceTag: 'VXR',
      castleLevel: 20,
      cultivationRealmIndex: 0,
      vipRank: 0,
      karmaValue: 10,
      garrisonTroopsWire: '20',
      discoveredCodexCount: 1,
    },
    existsPrecondition: true,
    token: playerA,
  });
  assert.equal(excessiveJump.status, 403, 'Non-admin castleLevel jump > +5 must be denied');

  const validUpdate = await commitWrite({
    docPath: 'users/player_alpha_01/public/profile',
    fields: {
      uid: 'player_alpha_01',
      commanderName: 'Alpha',
      allianceTag: 'VXR',
      castleLevel: 3,
      cultivationRealmIndex: 1,
      vipRank: 0,
      karmaValue: 15,
      garrisonTroopsWire: '25',
      discoveredCodexCount: 2,
    },
    existsPrecondition: true,
    token: playerA,
  });
  assert.equal(
    validUpdate.status,
    200,
    `Valid bounded profile update failed: ${JSON.stringify(validUpdate.body)}`
  );

  // 8. Cross-tenant write denied
  const crossTenantWrite = await commitWrite({
    docPath: 'users/player_alpha_01/public/profile',
    fields: {
      uid: 'player_alpha_01',
      commanderName: 'Hijacked',
      allianceTag: 'VXR',
      castleLevel: 3,
      cultivationRealmIndex: 1,
      vipRank: 0,
      karmaValue: 15,
      garrisonTroopsWire: '25',
      discoveredCodexCount: 2,
    },
    existsPrecondition: true,
    token: playerB,
  });
  assert.equal(crossTenantWrite.status, 403, 'Cross-tenant profile update must be denied');

  // 9. Realm save: invalid codex ID denied, valid v1 create succeeds, monotonic v2 update succeeds, skipped version denied
  const badCodexSave = await commitWrite({
    docPath: 'users/player_alpha_01/saves/main',
    fields: {
      ownerId: 'player_alpha_01',
      saveId: 'main',
      castleLevel: 1,
      cultivationRealmIndex: 0,
      allianceTag: 'VXR',
      garrisonTroopsWire: '10',
      discoveredCodexIds: ['invalid codex id!'],
      version: 1,
    },
    serverTimestampFields: ['createdAt', 'updatedAt'],
    existsPrecondition: false,
    token: playerA,
  });
  assert.equal(badCodexSave.status, 403, 'Invalid codex ID format must be denied');

  const validSave = await commitWrite({
    docPath: 'users/player_alpha_01/saves/main',
    fields: {
      ownerId: 'player_alpha_01',
      saveId: 'main',
      castleLevel: 1,
      cultivationRealmIndex: 0,
      allianceTag: 'VXR',
      garrisonTroopsWire: '10',
      discoveredCodexIds: ['codex_origin_01'],
      version: 1,
    },
    serverTimestampFields: ['createdAt', 'updatedAt'],
    existsPrecondition: false,
    token: playerA,
  });
  assert.equal(
    validSave.status,
    200,
    `Valid realm save create failed: ${JSON.stringify(validSave.body)}`
  );

  const savedDoc = await getDoc('users/player_alpha_01/saves/main', playerA);
  assert.equal(savedDoc.status, 200, 'Owner must be able to read own save');
  const createdAtTs = savedDoc.body.fields.createdAt.timestampValue;

  const skippedVersionSave = await commitWrite({
    docPath: 'users/player_alpha_01/saves/main',
    fields: {
      ownerId: 'player_alpha_01',
      saveId: 'main',
      castleLevel: 2,
      cultivationRealmIndex: 0,
      allianceTag: 'VXR',
      garrisonTroopsWire: '15',
      discoveredCodexIds: ['codex_origin_01', 'codex_origin_02'],
      version: 3,
      createdAt: { __timestampValue: createdAtTs },
    },
    serverTimestampFields: ['updatedAt'],
    existsPrecondition: true,
    token: playerA,
  });
  assert.equal(
    skippedVersionSave.status,
    403,
    'Non-monotonic save version jump (1 -> 3) must be denied'
  );

  const validSaveUpdate = await commitWrite({
    docPath: 'users/player_alpha_01/saves/main',
    fields: {
      ownerId: 'player_alpha_01',
      saveId: 'main',
      castleLevel: 2,
      cultivationRealmIndex: 1,
      allianceTag: 'VXR',
      garrisonTroopsWire: '15',
      discoveredCodexIds: ['codex_origin_01', 'codex_origin_02'],
      version: 2,
      createdAt: { __timestampValue: createdAtTs },
    },
    serverTimestampFields: ['updatedAt'],
    existsPrecondition: true,
    token: playerA,
  });
  assert.equal(
    validSaveUpdate.status,
    200,
    `Valid save v2 update failed: ${JSON.stringify(validSaveUpdate.body)}`
  );

  // 10. Non-admin writes to VIP entitlements, leaderboards, and admins registry are denied
  const playerVipWrite = await commitWrite({
    docPath: 'users/player_alpha_01/entitlements/vip',
    fields: {
      uid: 'player_alpha_01',
      activeTier: 'celestial_sovereign',
      lifecycleStatus: 'ACTIVE',
      vipRank: 3,
    },
    existsPrecondition: false,
    token: playerA,
  });
  assert.equal(playerVipWrite.status, 403, 'Non-admin cannot write VIP entitlements');

  const playerLeaderboardWrite = await commitWrite({
    docPath: 'leaderboards/player_alpha_01',
    fields: {
      commanderId: 'player_alpha_01',
      commanderName: 'Alpha',
      clanTag: 'VXR',
      castleLevel: 100,
      powerWire: '999999',
      monstersSlain: 999,
      rankTier: 'Sovereign',
    },
    existsPrecondition: false,
    token: playerA,
  });
  assert.equal(playerLeaderboardWrite.status, 403, 'Non-admin cannot write leaderboards');

  const adminRegistryWrite = await commitWrite({
    docPath: 'admins/player_alpha_01',
    fields: { role: 'admin' },
    existsPrecondition: false,
    token: adminToken,
  });
  assert.equal(
    adminRegistryWrite.status,
    403,
    'Even admin JWTs cannot mutate /admins/{uid} from client rules'
  );

  // 11. Admin can write valid VIP entitlement & leaderboard entry
  const adminVipWrite = await commitWrite({
    docPath: 'users/player_alpha_01/entitlements/vip',
    fields: {
      uid: 'player_alpha_01',
      activeTier: 'golden_immortal',
      lifecycleStatus: 'ACTIVE',
      vipRank: 2,
    },
    existsPrecondition: false,
    token: adminToken,
  });
  assert.equal(
    adminVipWrite.status,
    200,
    `Admin VIP write failed: ${JSON.stringify(adminVipWrite.body)}`
  );

  const adminLeaderboardWrite = await commitWrite({
    docPath: 'leaderboards/player_alpha_01',
    fields: {
      commanderId: 'player_alpha_01',
      commanderName: 'Alpha',
      clanTag: 'VXR',
      castleLevel: 3,
      powerWire: '12500',
      monstersSlain: 42,
      rankTier: 'Commander',
    },
    existsPrecondition: false,
    token: adminToken,
  });
  assert.equal(
    adminLeaderboardWrite.status,
    200,
    `Admin leaderboard write failed: ${JSON.stringify(adminLeaderboardWrite.body)}`
  );

  // 12. Oversized saveId (>64 chars) rejected by isValidShortId()
  const oversizedSaveId = 's'.repeat(65);
  const oversizedSave = await commitWrite({
    docPath: `users/player_alpha_01/saves/${oversizedSaveId}`,
    fields: {
      ownerId: 'player_alpha_01',
      saveId: oversizedSaveId,
      castleLevel: 1,
      cultivationRealmIndex: 0,
      allianceTag: 'VXR',
      garrisonTroopsWire: '10',
      discoveredCodexIds: [],
      version: 1,
    },
    serverTimestampFields: ['createdAt', 'updatedAt'],
    existsPrecondition: false,
    token: playerA,
  });
  assert.equal(oversizedSave.status, 403, 'Oversized saveId (>64 chars) must be denied');

  console.log(
    '[FirestoreEmulator] PASS: All 12 live Firestore Rules Emulator security & progression assertions passed.'
  );
}

main().catch((err) => {
  console.error('[FirestoreEmulator] FAIL:', err);
  process.exit(1);
});
