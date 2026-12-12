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
import {
  CRYPTO_ENVELOPE_NONCE_BYTES,
  CRYPTO_ENVELOPE_TAG_BYTES,
  CRYPTO_ENVELOPE_VERSION,
  createEnvelopeKeyRing,
  decryptJsonEnvelope,
  encryptJsonEnvelope,
  inspectEnvelopeHeader,
  resolveEnvelopeKeyRingFromEnv,
} from './cryptoEnvelope';
import { AtomicRealmPersistence } from './serverPersistence';
import {
  AUDIT_CHAIN_GENESIS_HASH,
  computeAuditEntryHash,
  redactSensitiveText,
  redactStructuredLogObject,
  validateOutboundUrl,
  verifyAuditHashChain,
} from './serverHardening';

const key1Hex = crypto.randomBytes(32).toString('hex');
const key2Hex = crypto.randomBytes(32).toString('hex');

test('AES-256-GCM versioned envelope encrypts and decrypts with exact wire layout', () => {
  const ring = createEnvelopeKeyRing({ activeKeyId: 1, keys: { 1: key1Hex } });
  const original = { commanderId: 'cmd-01', diamonds: '50000', vipTier: 3 };
  const envelope = encryptJsonEnvelope({
    payload: original,
    keyRing: ring,
    purpose: 'realm-save',
    aadContext: 'online_realm_state.json:v3',
  });

  const header = inspectEnvelopeHeader(envelope);
  assert.equal(header.version, CRYPTO_ENVELOPE_VERSION);
  assert.equal(header.keyId, 1);
  assert.equal(header.nonceLength, CRYPTO_ENVELOPE_NONCE_BYTES);
  assert.equal(header.tagLength, CRYPTO_ENVELOPE_TAG_BYTES);
  assert.ok(header.ciphertextLength > 0);

  const decoded = decryptJsonEnvelope<typeof original>({
    envelope,
    keyRing: ring,
    purpose: 'realm-save',
    aadContext: 'online_realm_state.json:v3',
  });
  assert.deepEqual(decoded.payload, original);
  assert.equal(decoded.keyId, 1);
  assert.equal(decoded.version, 1);
});

test('AES-256-GCM key ring supports zero-downtime key rotation and auto-upgrades v2 saves to v3', () => {
  const ringV1 = createEnvelopeKeyRing({ activeKeyId: 1, keys: { 1: key1Hex } });
  const oldEnvelope = encryptJsonEnvelope({
    payload: { secret: 'legacy-save-v1' },
    keyRing: ringV1,
    purpose: 'realm-save',
    aadContext: 'save:slot1',
  });

  const ringV2 = createEnvelopeKeyRing({ activeKeyId: 2, keys: { 1: key1Hex, 2: key2Hex } });
  const newEnvelope = encryptJsonEnvelope({
    payload: { secret: 'rotated-save-v2' },
    keyRing: ringV2,
    purpose: 'realm-save',
    aadContext: 'save:slot1',
  });

  assert.equal(inspectEnvelopeHeader(oldEnvelope).keyId, 1);
  assert.equal(inspectEnvelopeHeader(newEnvelope).keyId, 2);

  assert.equal(
    decryptJsonEnvelope<{ secret: string }>({
      envelope: oldEnvelope,
      keyRing: ringV2,
      purpose: 'realm-save',
      aadContext: 'save:slot1',
    }).payload.secret,
    'legacy-save-v1'
  );

  // Test AtomicRealmPersistence v2 -> v3 encrypted upgrade + key rotation re-encryption
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vr-crypto-persist-'));
  try {
    interface SampleState {
      version: number;
      realm: string;
    }
    const isSample = (x: unknown): x is SampleState =>
      Boolean(x && typeof x === 'object' && typeof (x as SampleState).version === 'number');

    const plainPersist = new AtomicRealmPersistence<SampleState>({
      dataDir: tmpDir,
      fileName: 'state.json',
      validateState: isSample,
    });
    plainPersist.saveAtomic({ version: 10, realm: 'Solara' });

    const encryptedV1 = new AtomicRealmPersistence<SampleState>({
      dataDir: tmpDir,
      fileName: 'state.json',
      validateState: isSample,
      encryptionKeyRing: ringV1,
    });
    const loadedV1 = encryptedV1.loadWithBackupRecovery(() => ({ version: 0, realm: 'Fallback' }));
    assert.equal(loadedV1.version, 10);
    assert.equal(encryptedV1.getHealthMetrics().encryptionAtRestEnabled, true);
    const onDisk1 = JSON.parse(fs.readFileSync(path.join(tmpDir, 'state.json'), 'utf8'));
    assert.equal(onDisk1.schemaVersion, 3);
    assert.equal(inspectEnvelopeHeader(onDisk1.envelope).keyId, 1);

    const encryptedV2 = new AtomicRealmPersistence<SampleState>({
      dataDir: tmpDir,
      fileName: 'state.json',
      validateState: isSample,
      encryptionKeyRing: ringV2,
    });
    const loadedV2 = encryptedV2.loadWithBackupRecovery(() => ({ version: 0, realm: 'Fallback' }));
    assert.equal(loadedV2.realm, 'Solara');
    const onDisk2 = JSON.parse(fs.readFileSync(path.join(tmpDir, 'state.json'), 'utf8'));
    assert.equal(inspectEnvelopeHeader(onDisk2.envelope).keyId, 2);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('AES-256-GCM rejects wrong AAD, cross-purpose replay, tampered ciphertext, and tampered tag', () => {
  const ring = createEnvelopeKeyRing({ activeKeyId: 7, keys: { 7: key1Hex } });
  const envelope = encryptJsonEnvelope({
    payload: { owner: 'cmd-01', gold: 999 },
    keyRing: ring,
    purpose: 'dsar-export',
    aadContext: 'commander:cmd-01',
  });

  assert.throws(() =>
    decryptJsonEnvelope({
      envelope,
      keyRing: ring,
      purpose: 'dsar-export',
      aadContext: 'commander:cmd-02',
    })
  );
  assert.throws(() =>
    decryptJsonEnvelope({
      envelope,
      keyRing: ring,
      purpose: 'realm-save',
      aadContext: 'commander:cmd-01',
    })
  );

  const rawCipher = Buffer.from(envelope, 'base64url');
  rawCipher[20] ^= 0x01;
  assert.throws(() =>
    decryptJsonEnvelope({
      envelope: rawCipher.toString('base64url'),
      keyRing: ring,
      purpose: 'dsar-export',
      aadContext: 'commander:cmd-01',
    })
  );

  const rawTag = Buffer.from(envelope, 'base64url');
  rawTag[rawTag.length - 1] ^= 0x80;
  assert.throws(() =>
    decryptJsonEnvelope({
      envelope: rawTag.toString('base64url'),
      keyRing: ring,
      purpose: 'dsar-export',
      aadContext: 'commander:cmd-01',
    })
  );

  assert.equal(resolveEnvelopeKeyRingFromEnv({}), null);
  const parsed = resolveEnvelopeKeyRingFromEnv({
    VOXEL_ENCRYPTION_KEY_RING: `2:${key2Hex},1:${key1Hex}`,
  });
  assert.equal(parsed?.activeKeyId, 2);
});

test('Outbound URL guard blocks SSRF/private/metadata/loopback hosts and allows public HTTPS', () => {
  assert.equal(validateOutboundUrl('https://redis.upstash.io/pipeline').allowed, true);
  assert.equal(
    validateOutboundUrl('http://127.0.0.1:8080/admin', { allowHttp: true }).allowed,
    false
  );
  assert.equal(validateOutboundUrl('https://169.254.169.254/latest/meta-data/').allowed, false);
  assert.equal(validateOutboundUrl('https://10.0.0.5/internal').allowed, false);
  assert.equal(validateOutboundUrl('https://172.16.4.2/internal').allowed, false);
  assert.equal(validateOutboundUrl('https://192.168.1.1/router').allowed, false);
  assert.equal(validateOutboundUrl('https://100.64.0.1/cgnat').allowed, false);
  assert.equal(validateOutboundUrl('https://[::1]/loopback').allowed, false);
  assert.equal(validateOutboundUrl('https://[fd12:3456::1]/ula').allowed, false);
  assert.equal(
    validateOutboundUrl('https://metadata.google.internal/computeMetadata').allowed,
    false
  );
  assert.equal(validateOutboundUrl('https://user:pass@redis.upstash.io/').allowed, false);
  assert.equal(validateOutboundUrl('file:///etc/passwd').allowed, false);
  assert.equal(validateOutboundUrl('http://redis.upstash.io/no-tls').allowed, false);
});

test('Log redactor masks tokens, cookies, secrets, emails, and audit hash chain detects tampering', () => {
  const scrubbed = redactSensitiveText(
    'Failed auth Bearer eyJhbGciOiJIUzI1NiJ9.abcdef for alice.commander@example.com with voxel_session=abc123.sig'
  );
  assert.ok(!scrubbed.includes('eyJhbGciOiJIUzI1NiJ9'));
  assert.ok(!scrubbed.includes('alice.commander@example.com'));
  assert.ok(!scrubbed.includes('abc123.sig'));

  const obj = redactStructuredLogObject({
    authorization: 'Bearer secret-token-12345',
    email: 'player@example.com',
    nested: { apiKey: 'sk-1234567890abcdef', ok: true },
  }) as Record<string, unknown>;
  assert.equal(obj.authorization, '[REDACTED]');
  assert.equal(obj.email, 'pl***@example.com');
  assert.equal((obj.nested as Record<string, unknown>).apiKey, '[REDACTED]');

  const e1Base = {
    id: 'a1',
    timestampIso: '2026-12-11T00:00:00.000Z',
    eventType: 'VIP_ENTITLEMENT_UPDATED',
    actorEmail: 'pl***@example.com',
    actorRole: 'player',
    outcome: 'allowed',
    detail: 'Activated VIP 1',
    prevHash: AUDIT_CHAIN_GENESIS_HASH,
  };
  const e1 = { ...e1Base, entryHash: computeAuditEntryHash(e1Base, AUDIT_CHAIN_GENESIS_HASH) };
  const e2Base = {
    id: 'a2',
    timestampIso: '2026-12-11T00:01:00.000Z',
    eventType: 'VIP_WEBHOOK_VERIFIED',
    actorEmail: 'billing@voxelrealms.example',
    actorRole: 'player',
    outcome: 'allowed',
    detail: 'Renewal processed',
    prevHash: e1.entryHash,
  };
  const e2 = { ...e2Base, entryHash: computeAuditEntryHash(e2Base, e1.entryHash) };

  // Newest-first storage order
  const validCheck = verifyAuditHashChain([e2, e1]);
  assert.equal(validCheck.valid, true);
  assert.equal(validCheck.verifiedCount, 2);

  // Tampering detail breaks verification
  const tampered = [{ ...e2 }, { ...e1, detail: 'TAMPERED' }];
  const invalidCheck = verifyAuditHashChain(tampered);
  assert.equal(invalidCheck.valid, false);
  assert.equal(invalidCheck.brokenIndex, 0);
});
