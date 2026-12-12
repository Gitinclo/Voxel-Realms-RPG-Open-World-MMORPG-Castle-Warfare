/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { EnvelopeKeyRing, decryptJsonEnvelope, encryptJsonEnvelope } from './cryptoEnvelope';

/**
 * Resolves VOXEL_DATA_DIR safely so accidental emails or random secret strings
 * misconfigured as VOXEL_DATA_DIR never create unwanted folders inside the repo root.
 */
export function resolveSafeDataDir(
  rawDataDir: string | undefined,
  rootDir: string
): { dataDir: string; fallbackReason: string | null } {
  const defaultDir = path.join(rootDir, 'data');
  const trimmed = (rawDataDir || '').trim();
  if (!trimmed) {
    return { dataDir: defaultDir, fallbackReason: null };
  }
  const bareEmailPattern = /^[^/\\]+@[^/\\]+$/;
  if (bareEmailPattern.test(trimmed)) {
    return {
      dataDir: defaultDir,
      fallbackReason:
        'VOXEL_DATA_DIR resembles a bare email address rather than a directory path; falling back to default ./data directory.',
    };
  }
  if (!path.isAbsolute(trimmed) && !/^[a-zA-Z0-9._/\\-]+$/.test(trimmed)) {
    return {
      dataDir: defaultDir,
      fallbackReason:
        'VOXEL_DATA_DIR contains unsafe non-path characters for a relative directory; falling back to default ./data directory.',
    };
  }
  return { dataDir: path.resolve(trimmed), fallbackReason: null };
}

export interface SignedSaveEnvelope<T> {
  schemaVersion: 2;
  savedAtIso: string;
  checksumSha256: string;
  state: T;
}

export interface EncryptedSaveEnvelope {
  schemaVersion: 3;
  savedAtIso: string;
  algorithm: 'AES-256-GCM-HKDF-SHA256';
  aadContext: string;
  envelope: string;
}

export interface PersistenceHealthMetrics {
  primaryPath: string;
  backupPath: string;
  totalWrites: number;
  failedWrites: number;
  recoveredFromBackup: boolean;
  recoveryReason: string | null;
  lastWriteDurationMs: number;
  lastFlushAtIso: string | null;
  lastError: string | null;
  writable: boolean;
  encryptionAtRestEnabled: boolean;
  activeEncryptionKeyId: number | null;
}

export function computeCanonicalJsonSha256(payload: unknown): string {
  const canonicalJson = JSON.stringify(payload);
  return crypto.createHash('sha256').update(canonicalJson, 'utf8').digest('hex');
}

function isSignedSaveEnvelope<T>(raw: unknown): raw is SignedSaveEnvelope<T> {
  if (!raw || typeof raw !== 'object') return false;
  const candidate = raw as Partial<SignedSaveEnvelope<T>>;
  return (
    candidate.schemaVersion === 2 &&
    typeof candidate.savedAtIso === 'string' &&
    typeof candidate.checksumSha256 === 'string' &&
    candidate.state !== undefined
  );
}

function isEncryptedSaveEnvelope(raw: unknown): raw is EncryptedSaveEnvelope {
  if (!raw || typeof raw !== 'object') return false;
  const candidate = raw as Partial<EncryptedSaveEnvelope>;
  return (
    candidate.schemaVersion === 3 &&
    candidate.algorithm === 'AES-256-GCM-HKDF-SHA256' &&
    typeof candidate.savedAtIso === 'string' &&
    typeof candidate.aadContext === 'string' &&
    typeof candidate.envelope === 'string'
  );
}

function readAndVerifyFile<T>(
  filePath: string,
  validateState: (state: unknown) => state is T,
  encryptionKeyRing: EnvelopeKeyRing | null
):
  | { ok: true; state: T; legacyUnverified: boolean; needsReEncrypt: boolean }
  | { ok: false; reason: string } {
  try {
    if (!fs.existsSync(filePath)) {
      return { ok: false, reason: `File does not exist: ${path.basename(filePath)}` };
    }
    const rawText = fs.readFileSync(filePath, 'utf8');
    if (!rawText.trim()) {
      return { ok: false, reason: `File is empty: ${path.basename(filePath)}` };
    }
    const parsed = JSON.parse(rawText) as unknown;

    if (isEncryptedSaveEnvelope(parsed)) {
      if (!encryptionKeyRing) {
        return {
          ok: false,
          reason: `Encrypted v3 snapshot in ${path.basename(filePath)} requires VOXEL_ENCRYPTION_KEY_RING.`,
        };
      }
      const decrypted = decryptJsonEnvelope<T>({
        envelope: parsed.envelope,
        keyRing: encryptionKeyRing,
        purpose: 'realm-save',
        aadContext: parsed.aadContext,
      });
      if (!validateState(decrypted.payload)) {
        return {
          ok: false,
          reason: `Decrypted v3 schema validation failed in ${path.basename(filePath)}`,
        };
      }
      return {
        ok: true,
        state: decrypted.payload,
        legacyUnverified: false,
        needsReEncrypt: decrypted.keyId !== encryptionKeyRing.activeKeyId,
      };
    }

    if (isSignedSaveEnvelope<T>(parsed)) {
      const expectedHash = computeCanonicalJsonSha256(parsed.state);
      const a = Buffer.from(parsed.checksumSha256, 'utf8');
      const b = Buffer.from(expectedHash, 'utf8');
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return {
          ok: false,
          reason: `SHA-256 checksum mismatch in ${path.basename(filePath)}`,
        };
      }
      if (!validateState(parsed.state)) {
        return {
          ok: false,
          reason: `Schema validation failed in ${path.basename(filePath)}`,
        };
      }
      return {
        ok: true,
        state: parsed.state,
        legacyUnverified: false,
        needsReEncrypt: Boolean(encryptionKeyRing),
      };
    }

    // Legacy v1 raw snapshot migration support
    if (validateState(parsed)) {
      return {
        ok: true,
        state: parsed,
        legacyUnverified: true,
        needsReEncrypt: Boolean(encryptionKeyRing),
      };
    }

    return {
      ok: false,
      reason: `Unrecognized or corrupt state schema in ${path.basename(filePath)}`,
    };
  } catch (err) {
    return {
      ok: false,
      reason: `Parse/read failure on ${path.basename(filePath)}: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

export class AtomicRealmPersistence<T> {
  private readonly dataDir: string;
  private readonly fileName: string;
  private readonly primaryPath: string;
  private readonly backupPath: string;
  private readonly validateState: (state: unknown) => state is T;
  private readonly encryptionKeyRing: EnvelopeKeyRing | null;
  private writeCounter = 0;
  private primaryKnownValid = false;
  private pendingAsyncPayload: { serialized: string; nowIso: string } | null = null;
  private activeAsyncFlush: Promise<void> | null = null;

  private metrics: PersistenceHealthMetrics;

  constructor(params: {
    dataDir: string;
    fileName?: string;
    validateState: (state: unknown) => state is T;
    encryptionKeyRing?: EnvelopeKeyRing | null;
  }) {
    this.dataDir = path.resolve(params.dataDir);
    this.fileName = params.fileName || 'online_realm_state.json';
    this.primaryPath = path.join(this.dataDir, this.fileName);
    this.backupPath = path.join(this.dataDir, `${this.fileName}.bak`);
    this.validateState = params.validateState;
    this.encryptionKeyRing = params.encryptionKeyRing ?? null;
    this.metrics = {
      primaryPath: this.primaryPath,
      backupPath: this.backupPath,
      totalWrites: 0,
      failedWrites: 0,
      recoveredFromBackup: false,
      recoveryReason: null,
      lastWriteDurationMs: 0,
      lastFlushAtIso: null,
      lastError: null,
      writable: true,
      encryptionAtRestEnabled: Boolean(this.encryptionKeyRing),
      activeEncryptionKeyId: this.encryptionKeyRing?.activeKeyId ?? null,
    };
  }

  public getHealthMetrics(): PersistenceHealthMetrics {
    return { ...this.metrics };
  }

  public loadWithBackupRecovery(createInitialState: () => T): T {
    try {
      if (!fs.existsSync(this.dataDir)) {
        fs.mkdirSync(this.dataDir, { recursive: true });
      }
    } catch (err) {
      this.metrics.writable = false;
      this.metrics.lastError = `Cannot create data dir: ${err instanceof Error ? err.message : String(err)}`;
    }

    const primaryAttempt = readAndVerifyFile(
      this.primaryPath,
      this.validateState,
      this.encryptionKeyRing
    );
    if (primaryAttempt.ok) {
      this.primaryKnownValid = true;
      if (primaryAttempt.legacyUnverified || primaryAttempt.needsReEncrypt) {
        // Upgrade legacy v1/v2 snapshot or rotated keyId into active envelope + backup immediately
        this.saveAtomic(primaryAttempt.state);
      }
      return primaryAttempt.state;
    }

    // Primary missing or corrupted — try verified rolling backup
    const backupAttempt = readAndVerifyFile(
      this.backupPath,
      this.validateState,
      this.encryptionKeyRing
    );
    if (backupAttempt.ok) {
      this.metrics.recoveredFromBackup = true;
      this.metrics.recoveryReason = primaryAttempt.reason;
      // Restore primary atomically from verified backup
      this.saveAtomic(backupAttempt.state);
      return backupAttempt.state;
    }

    // If primary existed on disk and was corrupted with no valid backup, quarantine corrupt artifact for forensics
    if (fs.existsSync(this.primaryPath)) {
      this.metrics.recoveryReason = `${primaryAttempt.reason}; ${backupAttempt.reason}`;
      try {
        const quarantinePath = `${this.primaryPath}.corrupt-${Date.now()}`;
        fs.renameSync(this.primaryPath, quarantinePath);
      } catch {
        // Ignore quarantine failure on read-only FS
      }
    }

    const fresh = createInitialState();
    this.saveAtomic(fresh);
    return fresh;
  }

  private serializeEnvelope(state: T, nowIso: string): string {
    if (this.encryptionKeyRing) {
      const aadContext = `${this.fileName}:v3`;
      const envelope: EncryptedSaveEnvelope = {
        schemaVersion: 3,
        savedAtIso: nowIso,
        algorithm: 'AES-256-GCM-HKDF-SHA256',
        aadContext,
        envelope: encryptJsonEnvelope({
          payload: state,
          keyRing: this.encryptionKeyRing,
          purpose: 'realm-save',
          aadContext,
        }),
      };
      return JSON.stringify(envelope);
    }

    const envelope: SignedSaveEnvelope<T> = {
      schemaVersion: 2,
      savedAtIso: nowIso,
      checksumSha256: computeCanonicalJsonSha256(state),
      state,
    };
    return JSON.stringify(envelope);
  }

  /**
   * Non-blocking coalescing atomic persistence for hot HTTP/WS request paths.
   * Captures an atomic JSON snapshot in memory immediately, then writes/fsyncs/renames
   * off the main tick thread so 20Hz simulation ticks never stall on synchronous fsync.
   */
  public scheduleAsyncSave(state: T, nowIso: string = new Date().toISOString()): void {
    try {
      const serialized = this.serializeEnvelope(state, nowIso);
      this.pendingAsyncPayload = { serialized, nowIso };
      if (!this.activeAsyncFlush) {
        this.activeAsyncFlush = this.drainAsyncQueue().finally(() => {
          this.activeAsyncFlush = null;
          if (this.pendingAsyncPayload) {
            this.activeAsyncFlush = this.drainAsyncQueue().finally(() => {
              this.activeAsyncFlush = null;
            });
          }
        });
      }
    } catch (err) {
      this.metrics.failedWrites += 1;
      this.metrics.lastError = err instanceof Error ? err.message : String(err);
    }
  }

  public async flushPendingAsyncSaves(): Promise<void> {
    while (this.activeAsyncFlush) {
      await this.activeAsyncFlush;
    }
  }

  private async drainAsyncQueue(): Promise<void> {
    // Yield a microtask so burst mutations in the same tick coalesce into one write
    await Promise.resolve();
    while (this.pendingAsyncPayload) {
      const payload = this.pendingAsyncPayload;
      this.pendingAsyncPayload = null;
      await this.writeSerializedAsync(payload.serialized, payload.nowIso);
    }
  }

  private async writeSerializedAsync(serialized: string, nowIso: string): Promise<boolean> {
    const startNs = process.hrtime.bigint();
    this.writeCounter += 1;
    const tempPath = `${this.primaryPath}.tmp-${process.pid}-${this.writeCounter}`;

    try {
      await fs.promises.mkdir(this.dataDir, { recursive: true });

      const handle = await fs.promises.open(tempPath, 'w', 0o600);
      try {
        await handle.writeFile(serialized, 'utf8');
        await handle.sync();
      } finally {
        await handle.close();
      }

      if (this.primaryKnownValid) {
        try {
          await fs.promises.copyFile(this.primaryPath, this.backupPath);
        } catch {
          // Primary may have been externally removed; ignore backup copy failure
        }
      } else if (fs.existsSync(this.primaryPath)) {
        const currentCheck = readAndVerifyFile(
          this.primaryPath,
          this.validateState,
          this.encryptionKeyRing
        );
        if (currentCheck.ok) {
          await fs.promises.copyFile(this.primaryPath, this.backupPath);
        }
      }

      await fs.promises.rename(tempPath, this.primaryPath);

      this.primaryKnownValid = true;
      this.metrics.totalWrites += 1;
      this.metrics.writable = true;
      this.metrics.lastError = null;
      this.metrics.lastFlushAtIso = nowIso;
      this.metrics.lastWriteDurationMs =
        Math.round(Number(process.hrtime.bigint() - startNs) / 10_000) / 100;
      return true;
    } catch (err) {
      this.metrics.failedWrites += 1;
      this.metrics.writable = false;
      this.metrics.lastError = err instanceof Error ? err.message : String(err);
      this.metrics.lastWriteDurationMs =
        Math.round(Number(process.hrtime.bigint() - startNs) / 10_000) / 100;
      try {
        await fs.promises.unlink(tempPath);
      } catch {
        // Ignore temp cleanup failure
      }
      return false;
    }
  }

  public saveAtomic(state: T, nowIso: string = new Date().toISOString()): boolean {
    const startNs = process.hrtime.bigint();
    this.writeCounter += 1;
    const tempPath = `${this.primaryPath}.tmp-${process.pid}-${this.writeCounter}`;

    try {
      if (!fs.existsSync(this.dataDir)) {
        fs.mkdirSync(this.dataDir, { recursive: true });
      }

      const serialized = this.serializeEnvelope(state, nowIso);

      // 1. Write full payload to isolated temp file and fsync descriptor before rename
      const fd = fs.openSync(tempPath, 'w', 0o600);
      try {
        fs.writeFileSync(fd, serialized, 'utf8');
        fs.fsyncSync(fd);
      } finally {
        fs.closeSync(fd);
      }

      // 2. Promote current primary to .bak ONLY if primary is currently valid
      if (fs.existsSync(this.primaryPath)) {
        if (this.primaryKnownValid) {
          fs.copyFileSync(this.primaryPath, this.backupPath);
        } else {
          const currentCheck = readAndVerifyFile(
            this.primaryPath,
            this.validateState,
            this.encryptionKeyRing
          );
          if (currentCheck.ok) {
            fs.copyFileSync(this.primaryPath, this.backupPath);
          }
        }
      }

      // 3. Atomic POSIX rename over primary target
      fs.renameSync(tempPath, this.primaryPath);

      this.primaryKnownValid = true;
      this.metrics.totalWrites += 1;
      this.metrics.writable = true;
      this.metrics.lastError = null;
      this.metrics.lastFlushAtIso = nowIso;
      this.metrics.lastWriteDurationMs =
        Math.round(Number(process.hrtime.bigint() - startNs) / 10_000) / 100;
      return true;
    } catch (err) {
      this.metrics.failedWrites += 1;
      this.metrics.writable = false;
      this.metrics.lastError = err instanceof Error ? err.message : String(err);
      this.metrics.lastWriteDurationMs =
        Math.round(Number(process.hrtime.bigint() - startNs) / 10_000) / 100;
      try {
        if (fs.existsSync(tempPath)) {
          fs.unlinkSync(tempPath);
        }
      } catch {
        // Ignore temp cleanup failure
      }
      return false;
    }
  }
}
