/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * 2026 AES-256-GCM Versioned Cryptographic Envelope & HKDF-SHA256 Key Hierarchy
 * Wire Format (base64url):
 *   [Version: 1B (0x01)] || [Key_ID: 4B UInt32BE] || [Nonce: 12B] || [Ciphertext: N bytes] || [Auth_Tag: 16B]
 *
 * Properties:
 *  - RFC 5869 HKDF-SHA256 domain-separated 256-bit subkeys per purpose + Key_ID
 *  - Strict AAD context binding: header (Version || Key_ID || Nonce) || UTF-8 context string
 *  - Multi-Key-ID key ring for zero-downtime key rotation
 *  - Tag-before-release authenticated decryption & explicit Buffer.fill(0) key zeroing
 */

import crypto from 'node:crypto';

export const CRYPTO_ENVELOPE_VERSION = 0x01;
export const CRYPTO_ENVELOPE_VERSION_BYTES = 1;
export const CRYPTO_ENVELOPE_KEY_ID_BYTES = 4;
export const CRYPTO_ENVELOPE_NONCE_BYTES = 12;
export const CRYPTO_ENVELOPE_HEADER_BYTES =
  CRYPTO_ENVELOPE_VERSION_BYTES + CRYPTO_ENVELOPE_KEY_ID_BYTES + CRYPTO_ENVELOPE_NONCE_BYTES; // 17B
export const CRYPTO_ENVELOPE_TAG_BYTES = 16;
export const CRYPTO_ENVELOPE_MIN_BYTES = CRYPTO_ENVELOPE_HEADER_BYTES + CRYPTO_ENVELOPE_TAG_BYTES; // 33B

export type CryptoEnvelopePurpose = 'realm-save' | 'dsar-export' | 'audit-seal' | 'vip-receipt';

export interface EnvelopeKeyRing {
  activeKeyId: number;
  keys: ReadonlyMap<number, Buffer>;
}

export interface EnvelopeInspectResult {
  version: number;
  keyId: number;
  nonceLength: number;
  ciphertextLength: number;
  tagLength: number;
}

const HKDF_SALT_PREFIX = 'voxel-realms-rpg:hkdf-salt:v1:';
const HKDF_INFO_PREFIX = 'voxel-realms-rpg:aes-256-gcm:v1:';

function normalizeMasterKeyMaterial(rawMaterial: string | Buffer): Buffer {
  if (Buffer.isBuffer(rawMaterial)) {
    if (rawMaterial.length < 16) {
      throw new Error('Master key material must be at least 16 bytes.');
    }
    return Buffer.from(rawMaterial);
  }
  const trimmed = rawMaterial.trim();
  if (!trimmed) {
    throw new Error('Master key material cannot be empty.');
  }
  // Support 64-char hex (32 bytes)
  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    return Buffer.from(trimmed, 'hex');
  }
  // Support base64 / base64url encoded >= 32 bytes
  if (/^[A-Za-z0-9+/_-]{43,}=*$/.test(trimmed)) {
    const normalized = trimmed.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = Buffer.from(normalized, 'base64');
    if (decoded.length >= 32) {
      return decoded;
    }
  }
  // High-entropy UTF-8 secret fallback (>= 16 chars)
  const utf8 = Buffer.from(trimmed, 'utf8');
  if (utf8.length < 16) {
    throw new Error('Master key material must be at least 16 bytes (recommended 32-byte CSPRNG).');
  }
  return utf8;
}

export function createEnvelopeKeyRing(params: {
  activeKeyId: number;
  keys: Record<number, string | Buffer>;
}): EnvelopeKeyRing {
  if (
    !Number.isInteger(params.activeKeyId) ||
    params.activeKeyId < 1 ||
    params.activeKeyId > 0xffffffff
  ) {
    throw new Error('activeKeyId must be a positive 32-bit unsigned integer (1..4294967295).');
  }

  const keyMap = new Map<number, Buffer>();
  for (const [rawId, material] of Object.entries(params.keys)) {
    const keyId = Number(rawId);
    if (!Number.isInteger(keyId) || keyId < 1 || keyId > 0xffffffff) {
      throw new Error(`Invalid keyId "${rawId}" in key ring.`);
    }
    keyMap.set(keyId, normalizeMasterKeyMaterial(material));
  }

  if (!keyMap.has(params.activeKeyId)) {
    throw new Error(`activeKeyId ${params.activeKeyId} is missing from key ring.`);
  }

  return {
    activeKeyId: params.activeKeyId,
    keys: keyMap,
  };
}

/**
 * Parses an EnvelopeKeyRing from environment variables:
 *  - VOXEL_ENCRYPTION_KEY_RING="2:<hex-or-b64>,1:<older-hex-or-b64>" (first entry or highest ID is active; optional VOXEL_ENCRYPTION_ACTIVE_KEY_ID)
 *  - VOXEL_ENCRYPTION_KEY="<hex-or-b64>" (single key with keyId=1)
 * Returns null if neither variable is configured (allowing graceful disk/dev operation without forced encryption).
 */
export function resolveEnvelopeKeyRingFromEnv(
  env: NodeJS.ProcessEnv = process.env
): EnvelopeKeyRing | null {
  const ringRaw = env.VOXEL_ENCRYPTION_KEY_RING?.trim();
  const singleRaw = env.VOXEL_ENCRYPTION_KEY?.trim();

  if (ringRaw) {
    const keys: Record<number, string> = {};
    let firstKeyId: number | null = null;
    for (const entry of ringRaw.split(',')) {
      const trimmed = entry.trim();
      if (!trimmed) continue;
      const sepIdx = trimmed.indexOf(':');
      if (sepIdx <= 0) {
        throw new Error('Malformed VOXEL_ENCRYPTION_KEY_RING entry; expected "<keyId>:<secret>".');
      }
      const keyId = Number.parseInt(trimmed.slice(0, sepIdx).trim(), 10);
      const secret = trimmed.slice(sepIdx + 1).trim();
      if (!Number.isInteger(keyId) || keyId < 1) {
        throw new Error(
          `Invalid keyId in VOXEL_ENCRYPTION_KEY_RING: "${trimmed.slice(0, sepIdx)}".`
        );
      }
      if (firstKeyId === null) firstKeyId = keyId;
      keys[keyId] = secret;
    }

    const explicitActive = env.VOXEL_ENCRYPTION_ACTIVE_KEY_ID
      ? Number.parseInt(env.VOXEL_ENCRYPTION_ACTIVE_KEY_ID, 10)
      : firstKeyId;

    if (explicitActive === null || !Number.isInteger(explicitActive)) {
      return null;
    }
    return createEnvelopeKeyRing({ activeKeyId: explicitActive, keys });
  }

  if (singleRaw && !singleRaw.startsWith('replace-with-')) {
    return createEnvelopeKeyRing({
      activeKeyId: 1,
      keys: { 1: singleRaw },
    });
  }

  return null;
}

function derivePurposeSubkey(
  masterKey: Buffer,
  keyId: number,
  purpose: CryptoEnvelopePurpose | string
): Buffer {
  const salt = Buffer.from(`${HKDF_SALT_PREFIX}${keyId}`, 'utf8');
  const info = Buffer.from(`${HKDF_INFO_PREFIX}${purpose}:key-${keyId}`, 'utf8');
  const derived = crypto.hkdfSync('sha256', masterKey, salt, info, 32);
  return Buffer.from(derived);
}

function buildAad(header: Buffer, aadContext: string): Buffer {
  const ctxBuf = Buffer.from(aadContext, 'utf8');
  return Buffer.concat([header, ctxBuf]);
}

export function encryptEnvelopeBytes(params: {
  plaintext: Buffer;
  keyRing: EnvelopeKeyRing;
  purpose: CryptoEnvelopePurpose | string;
  aadContext: string;
}): string {
  const { plaintext, keyRing, purpose, aadContext } = params;
  if (!aadContext || aadContext.trim().length === 0) {
    throw new Error('aadContext must be a non-empty string for AAD binding.');
  }
  const masterKey = keyRing.keys.get(keyRing.activeKeyId);
  if (!masterKey) {
    throw new Error(`Active keyId ${keyRing.activeKeyId} not found in key ring.`);
  }

  const nonce = crypto.randomBytes(CRYPTO_ENVELOPE_NONCE_BYTES);
  const header = Buffer.allocUnsafe(CRYPTO_ENVELOPE_HEADER_BYTES);
  header.writeUInt8(CRYPTO_ENVELOPE_VERSION, 0);
  header.writeUInt32BE(keyRing.activeKeyId >>> 0, 1);
  nonce.copy(header, 5);

  const subkey = derivePurposeSubkey(masterKey, keyRing.activeKeyId, purpose);
  try {
    const cipher = crypto.createCipheriv('aes-256-gcm', subkey, nonce, {
      authTagLength: CRYPTO_ENVELOPE_TAG_BYTES,
    });
    cipher.setAAD(buildAad(header, aadContext));
    const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
    const authTag = cipher.getAuthTag();
    const wire = Buffer.concat([header, ciphertext, authTag]);
    return wire.toString('base64url');
  } finally {
    subkey.fill(0);
  }
}

export function decryptEnvelopeBytes(params: {
  envelope: string;
  keyRing: EnvelopeKeyRing;
  purpose: CryptoEnvelopePurpose | string;
  aadContext: string;
}): { plaintext: Buffer; keyId: number; version: number } {
  const { envelope, keyRing, purpose, aadContext } = params;
  if (typeof envelope !== 'string' || envelope.trim().length === 0) {
    throw new Error('Envelope payload must be a non-empty base64url string.');
  }
  if (!aadContext || aadContext.trim().length === 0) {
    throw new Error('aadContext must be a non-empty string for AAD verification.');
  }

  const raw = Buffer.from(envelope, 'base64url');
  if (raw.length < CRYPTO_ENVELOPE_MIN_BYTES) {
    throw new Error(
      `Envelope truncated: expected at least ${CRYPTO_ENVELOPE_MIN_BYTES} bytes, got ${raw.length}.`
    );
  }

  const version = raw.readUInt8(0);
  if (version !== CRYPTO_ENVELOPE_VERSION) {
    throw new Error(`Unsupported crypto envelope version: 0x${version.toString(16)}.`);
  }

  const keyId = raw.readUInt32BE(1);
  const masterKey = keyRing.keys.get(keyId);
  if (!masterKey) {
    throw new Error(`Unknown encryption keyId ${keyId}; key not present in key ring.`);
  }

  const header = raw.subarray(0, CRYPTO_ENVELOPE_HEADER_BYTES);
  const nonce = raw.subarray(5, CRYPTO_ENVELOPE_HEADER_BYTES);
  const ciphertext = raw.subarray(
    CRYPTO_ENVELOPE_HEADER_BYTES,
    raw.length - CRYPTO_ENVELOPE_TAG_BYTES
  );
  const authTag = raw.subarray(raw.length - CRYPTO_ENVELOPE_TAG_BYTES);

  const subkey = derivePurposeSubkey(masterKey, keyId, purpose);
  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', subkey, nonce, {
      authTagLength: CRYPTO_ENVELOPE_TAG_BYTES,
    });
    decipher.setAAD(buildAad(header, aadContext));
    decipher.setAuthTag(authTag);

    // Tag-before-release: decipher.final() throws on ANY bit flip in header, ciphertext, tag, or AAD
    const part1 = decipher.update(ciphertext);
    const part2 = decipher.final();
    const plaintext = Buffer.concat([part1, part2]);

    return { plaintext, keyId, version };
  } finally {
    subkey.fill(0);
  }
}

export function encryptJsonEnvelope(params: {
  payload: unknown;
  keyRing: EnvelopeKeyRing;
  purpose: CryptoEnvelopePurpose | string;
  aadContext: string;
}): string {
  const plaintext = Buffer.from(JSON.stringify(params.payload), 'utf8');
  return encryptEnvelopeBytes({
    plaintext,
    keyRing: params.keyRing,
    purpose: params.purpose,
    aadContext: params.aadContext,
  });
}

export function decryptJsonEnvelope<T>(params: {
  envelope: string;
  keyRing: EnvelopeKeyRing;
  purpose: CryptoEnvelopePurpose | string;
  aadContext: string;
}): { payload: T; keyId: number; version: number } {
  const { plaintext, keyId, version } = decryptEnvelopeBytes(params);
  const payload = JSON.parse(plaintext.toString('utf8')) as T;
  return { payload, keyId, version };
}

export function inspectEnvelopeHeader(envelope: string): EnvelopeInspectResult {
  const raw = Buffer.from(envelope, 'base64url');
  if (raw.length < CRYPTO_ENVELOPE_MIN_BYTES) {
    throw new Error('Invalid or truncated envelope.');
  }
  return {
    version: raw.readUInt8(0),
    keyId: raw.readUInt32BE(1),
    nonceLength: CRYPTO_ENVELOPE_NONCE_BYTES,
    ciphertextLength: raw.length - CRYPTO_ENVELOPE_MIN_BYTES,
    tagLength: CRYPTO_ENVELOPE_TAG_BYTES,
  };
}
