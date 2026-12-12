# 🔐 Cryptography Specification (`CRYPTOGRAPHY_SPEC.md`)

> **Project:** Voxel Realms RPG (`v1.5.0` · `17/11/2026`) · **Root Authority:** [`creatergame31@gmail.com`](mailto:creatergame31@gmail.com)

## 1. 2026 Versioned AEAD Envelope (`src/game/cryptoEnvelope.ts`)

- **Cipher:** `AES-256-GCM` (256-bit key, 96-bit CSPRNG nonce via `crypto.randomBytes(12)`, 128-bit authentication tag).
- **Binary Wire Format (`base64url` encoded):**
  `[Version: 1B = 0x01][KeyID: 4B uint32 BE][Nonce: 12B][Ciphertext: N B][AuthTag: 16B]`
- **Domain Separation (`HKDF-SHA256`):** Master key material is never used directly; per-purpose 256-bit subkeys are derived via `crypto.hkdfSync('sha256', ikm, salt, info, 32)` for distinct domains (`realm-persistence-v3`, `dsar-account-export`, `vip-entitlement-snapshot`).
- **Associated Authenticated Data (AAD):** Binds ciphertext to its domain/context (e.g., commander ID, schema version, and file identity) so ciphertexts cannot be transplanted across records.
- **Multi-Key Rotation:** Supports decryption across historical `KeyID` entries in `VOXEL_ENCRYPTION_KEY_RING` while always encrypting new writes with `VOXEL_ENCRYPTION_ACTIVE_KEY_ID`, and zeroes derived key buffers (`Buffer.fill(0)`) in `finally` blocks.
- **At-Rest Persistence (`src/game/serverPersistence.ts`):** `AtomicRealmPersistence` writes `schemaVersion: 3` encrypted envelopes when a key ring is configured, seamlessly migrating legacy `v1`/`v2` saves on read and re-encrypting rotated key IDs.
- **Encrypted DSAR Export (`src/server/routes/privacyRoutes.ts`):** `GET /api/online/account/export?encrypted=true` wraps the commander's full account export inside a versioned AES-256-GCM envelope bound to the commander ID via AAD.

## 2. Authentication, Webhooks & Integrity Primitives

- **Session Cookies & Passkeys (`src/game/serverAuth.ts`):** HMAC-SHA256 signed `HttpOnly` cookies (`voxel_session`) verified with `crypto.timingSafeEqual`.
- **VIP Billing Webhooks (`src/server/routes/vipRoutes.ts`):** Raw-body HMAC-SHA256 signature verification (`x-voxel-signature`) combined with a strict 5-minute timestamp replay window (`x-voxel-timestamp`) and idempotent event deduplication.
- **Tamper-Evident Audit Hash Chain (`src/game/serverHardening.ts`):** Every security audit entry links `prevHash` -> `SHA-256` `entryHash` from `AUDIT_CHAIN_GENESIS_HASH`, paired with automatic PII/token redaction (`redactSensitiveText` / `redactStructuredLogObject`).
- **Atomic Disk Integrity (`src/game/serverPersistence.ts`):** SHA-256 digest validation with `.bak` failover on atomic rename writes.
- **Fast Non-Cryptographic State Digests:** 32-bit FNV-1a for client-side EULA receipt fingerprints and deterministic checksums.
