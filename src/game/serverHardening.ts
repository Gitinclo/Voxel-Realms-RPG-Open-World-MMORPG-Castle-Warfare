/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const OPERATIONAL_LIMITS = {
  MAX_WS_PEERS: 250,
  MAX_WS_PEERS_PER_IP: 20,
  MAX_WS_FRAME_BYTES: 32 * 1024, // 32 KiB per incoming WebSocket frame
  MAX_WS_RX_BUFFER_BYTES: 64 * 1024, // 64 KiB per-socket incomplete frame buffer
  WS_SLOW_CONSUMER_HIGH_WATER_BYTES: 256 * 1024, // 256 KiB outbound backpressure cutoff
  WS_MESSAGES_PER_WINDOW: 30,
  WS_RATE_WINDOW_MS: 1_000,
  API_WRITES_PER_MINUTE: 120,
  AUTH_FAIL_MAX_ATTEMPTS: 5,
  AUTH_LOCKOUT_MS: 60_000,
  MAX_PERSISTED_COMMANDERS: 5_000,
  MAX_SUPPORT_TICKETS: 500,
  MAX_AUDIT_LOG_ENTRIES: 200,
  GRACEFUL_SHUTDOWN_DEADLINE_MS: 5_000,
} as const;

export interface RateLimitCheckResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

/**
 * Memory-bounded sliding-window rate limiter for HTTP routes and WebSocket floods.
 */
export class SlidingWindowRateLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly maxKeys: number;
  private readonly buckets = new Map<string, number[]>();

  constructor(params: { maxRequests: number; windowMs: number; maxKeys?: number }) {
    this.maxRequests = Math.max(1, params.maxRequests);
    this.windowMs = Math.max(100, params.windowMs);
    this.maxKeys = Math.max(100, params.maxKeys ?? 10_000);
  }

  public check(key: string, nowMs: number = Date.now()): RateLimitCheckResult {
    const cutoff = nowMs - this.windowMs;
    const existing = this.buckets.get(key) || [];
    const active = existing.filter((ts) => ts > cutoff);

    if (active.length >= this.maxRequests) {
      const oldestActive = active[0] ?? nowMs;
      const retryAfterMs = Math.max(1_000, oldestActive + this.windowMs - nowMs);
      this.buckets.set(key, active);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSec: Math.ceil(retryAfterMs / 1_000),
      };
    }

    active.push(nowMs);
    // Re-insert for LRU eviction order when bounded maxKeys is reached
    if (this.buckets.has(key)) {
      this.buckets.delete(key);
    } else if (this.buckets.size >= this.maxKeys) {
      const oldestKey = this.buckets.keys().next().value;
      if (oldestKey !== undefined) {
        this.buckets.delete(oldestKey);
      }
    }
    this.buckets.set(key, active);

    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - active.length),
      retryAfterSec: 0,
    };
  }

  public sweepExpired(nowMs: number = Date.now()): number {
    const cutoff = nowMs - this.windowMs;
    let removed = 0;
    for (const [key, timestamps] of this.buckets.entries()) {
      const active = timestamps.filter((ts) => ts > cutoff);
      if (active.length === 0) {
        this.buckets.delete(key);
        removed += 1;
      } else {
        this.buckets.set(key, active);
      }
    }
    return removed;
  }

  public size(): number {
    return this.buckets.size;
  }
}

interface LoginLockoutState {
  failures: number;
  firstFailureMs: number;
  lockedUntilMs: number;
}

/**
 * Brute-force lockout guard for operator passkey authentication (/api/auth/admin-login).
 */
export class BruteForceLockoutGuard {
  private readonly maxAttempts: number;
  private readonly lockoutMs: number;
  private readonly attempts = new Map<string, LoginLockoutState>();
  private totalLockoutsTriggered = 0;

  constructor(params?: { maxAttempts?: number; lockoutMs?: number }) {
    this.maxAttempts = Math.max(
      2,
      params?.maxAttempts ?? OPERATIONAL_LIMITS.AUTH_FAIL_MAX_ATTEMPTS
    );
    this.lockoutMs = Math.max(5_000, params?.lockoutMs ?? OPERATIONAL_LIMITS.AUTH_LOCKOUT_MS);
  }

  public isLocked(
    key: string,
    nowMs: number = Date.now()
  ): { locked: boolean; retryAfterSec: number } {
    const entry = this.attempts.get(key);
    if (!entry) return { locked: false, retryAfterSec: 0 };
    if (entry.lockedUntilMs > nowMs) {
      return {
        locked: true,
        retryAfterSec: Math.max(1, Math.ceil((entry.lockedUntilMs - nowMs) / 1_000)),
      };
    }
    if (nowMs - entry.firstFailureMs > this.lockoutMs * 2) {
      this.attempts.delete(key);
    }
    return { locked: false, retryAfterSec: 0 };
  }

  public recordFailure(
    key: string,
    nowMs: number = Date.now()
  ): { lockedNow: boolean; failures: number; retryAfterSec: number } {
    const existing = this.attempts.get(key);
    if (!existing || nowMs - existing.firstFailureMs > this.lockoutMs * 2) {
      this.attempts.set(key, {
        failures: 1,
        firstFailureMs: nowMs,
        lockedUntilMs: 0,
      });
      return { lockedNow: false, failures: 1, retryAfterSec: 0 };
    }

    const nextFailures = existing.failures + 1;
    let lockedUntilMs = existing.lockedUntilMs;
    let lockedNow = false;
    if (nextFailures >= this.maxAttempts) {
      lockedUntilMs = nowMs + this.lockoutMs;
      lockedNow = true;
      this.totalLockoutsTriggered += 1;
    }

    this.attempts.set(key, {
      failures: nextFailures,
      firstFailureMs: existing.firstFailureMs,
      lockedUntilMs,
    });

    return {
      lockedNow,
      failures: nextFailures,
      retryAfterSec: lockedNow ? Math.ceil(this.lockoutMs / 1_000) : 0,
    };
  }

  public recordSuccess(key: string): void {
    this.attempts.delete(key);
  }

  public getTotalLockoutsTriggered(): number {
    return this.totalLockoutsTriggered;
  }
}

/**
 * Validates Origin/Referer against Host on state-changing HTTP requests authenticated via cookies
 * to defeat cross-site request forgery (CSRF). Non-browser Bearer/API requests without an Origin
 * header are permitted because cookies are not attached automatically by browsers cross-origin
 * without an Origin header on fetch/XHR/form POSTs.
 */
export function verifySameOriginRequest(params: {
  method: string;
  originHeader?: string;
  refererHeader?: string;
  hostHeader?: string;
  hasSessionCookie: boolean;
  hasBearerAuth: boolean;
  appUrl?: string;
}): { allowed: boolean; reason?: string } {
  const upperMethod = params.method.toUpperCase();
  if (upperMethod === 'GET' || upperMethod === 'HEAD' || upperMethod === 'OPTIONS') {
    return { allowed: true };
  }

  // Non-cookie API callers authenticating via Bearer tokens aren't vulnerable to ambient cookie CSRF
  if (params.hasBearerAuth || !params.hasSessionCookie) {
    return { allowed: true };
  }

  const rawOrigin = params.originHeader || params.refererHeader;
  if (!rawOrigin) {
    // Allow same-process curl/test clients when no browser Origin/Referer is sent; browser fetch/POST always sends Origin
    return { allowed: true };
  }

  let sourceHost: string;
  try {
    sourceHost = new URL(rawOrigin).host.toLowerCase();
  } catch {
    return {
      allowed: false,
      reason: 'Malformed Origin/Referer header on cookie-authenticated write.',
    };
  }

  const allowedHosts = new Set<string>();
  if (params.hostHeader) {
    allowedHosts.add(params.hostHeader.trim().toLowerCase());
  }
  if (params.appUrl) {
    try {
      allowedHosts.add(new URL(params.appUrl).host.toLowerCase());
    } catch {
      // Ignore malformed APP_URL
    }
  }

  if (allowedHosts.size === 0 || allowedHosts.has(sourceHost)) {
    return { allowed: true };
  }

  return {
    allowed: false,
    reason: `Cross-origin CSRF blocked: origin "${sourceHost}" does not match target host "${params.hostHeader || 'unknown'}".`,
  };
}

/**
 * Resolves the real client IP for per-IP rate limiting behind a single trusted reverse proxy
 * (Cloud Run / Nginx / ALB) using X-Forwarded-For, falling back to socket.remoteAddress.
 * Uses the right-most proxy-appended entry when trustProxy is enabled so clients cannot
 * spoof arbitrary left-most X-Forwarded-For values to bypass rate limits.
 */
export function resolveClientIpFromHeaders(params: {
  forwardedForHeader?: string | string[];
  remoteAddress?: string | null;
  trustProxy?: boolean;
}): string {
  const normalizeIp = (raw: string): string => {
    const trimmed = raw.trim();
    if (trimmed.startsWith('::ffff:')) {
      return trimmed.slice(7);
    }
    return trimmed;
  };

  if (params.trustProxy) {
    const rawHeader = Array.isArray(params.forwardedForHeader)
      ? params.forwardedForHeader.join(',')
      : params.forwardedForHeader;
    if (rawHeader && rawHeader.trim().length > 0) {
      const hops = rawHeader
        .split(',')
        .map((part) => normalizeIp(part))
        .filter((part) => part.length > 0 && part.length <= 64);
      if (hops.length > 0) {
        // With trust proxy = 1, the immediate proxy appends the true client IP at the end
        return hops[hops.length - 1];
      }
    }
  }

  if (params.remoteAddress && params.remoteAddress.trim().length > 0) {
    return normalizeIp(params.remoteAddress);
  }
  return 'unknown';
}

/**
 * Defends RFC 6455 WebSocket upgrades against Cross-Site WebSocket Hijacking (CSWSH) by
 * validating the browser Origin header against Host / APP_URL.
 */
export function verifyWebSocketOrigin(params: {
  originHeader?: string;
  hostHeader?: string;
  appUrl?: string;
}): { allowed: boolean; reason?: string } {
  if (!params.originHeader) {
    // Non-browser raw TCP probes/CLI tools omit Origin; browsers always send Origin on WS upgrade
    return { allowed: true };
  }

  let originHost: string;
  try {
    originHost = new URL(params.originHeader).host.toLowerCase();
  } catch {
    return {
      allowed: false,
      reason: 'Malformed Origin header on WebSocket upgrade.',
    };
  }

  const allowedHosts = new Set<string>();
  if (params.hostHeader) {
    allowedHosts.add(params.hostHeader.trim().toLowerCase());
  }
  if (params.appUrl) {
    try {
      allowedHosts.add(new URL(params.appUrl).host.toLowerCase());
    } catch {
      // Ignore malformed APP_URL
    }
  }

  if (allowedHosts.size > 0 && allowedHosts.has(originHost)) {
    return { allowed: true };
  }

  return {
    allowed: false,
    reason: `Cross-origin WebSocket blocked: origin "${originHost}" does not match target host "${params.hostHeader || 'unknown'}".`,
  };
}

/**
 * Checks raw object JSON trees for prototype pollution keys (__proto__, constructor, prototype).
 */
export function containsUnsafePrototypeKey(input: unknown, depth: number = 0): boolean {
  if (depth > 8 || input === null || typeof input !== 'object') {
    return false;
  }
  if (Array.isArray(input)) {
    for (const item of input) {
      if (containsUnsafePrototypeKey(item, depth + 1)) return true;
    }
    return false;
  }

  for (const key of Object.keys(input as Record<string, unknown>)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      return true;
    }
    if (containsUnsafePrototypeKey((input as Record<string, unknown>)[key], depth + 1)) {
      return true;
    }
  }
  return false;
}

export interface DecodedWsStreamResult {
  messages: string[];
  closeRequested: boolean;
  pingPayload: Buffer | null;
  remainingBuffer: Buffer;
  protocolError: string | null;
}

/**
 * Hardened RFC 6455 stream decoder supporting fragmented TCP reads, frame-size limits (32 KiB),
 * and incomplete-buffer overflow protection (64 KiB).
 */
export function decodeWsFramesHardened(
  buffer: Buffer,
  maxFrameBytes: number = OPERATIONAL_LIMITS.MAX_WS_FRAME_BYTES,
  maxBufferBytes: number = OPERATIONAL_LIMITS.MAX_WS_RX_BUFFER_BYTES
): DecodedWsStreamResult {
  const messages: string[] = [];
  let closeRequested = false;
  let pingPayload: Buffer | null = null;
  let offset = 0;

  if (buffer.length > maxBufferBytes) {
    return {
      messages: [],
      closeRequested: true,
      pingPayload: null,
      remainingBuffer: Buffer.alloc(0),
      protocolError: `WebSocket receive buffer exceeded ${maxBufferBytes} bytes.`,
    };
  }

  while (offset + 2 <= buffer.length) {
    const byte0 = buffer[offset];
    const byte1 = buffer[offset + 1];
    const opcode = byte0 & 0x0f;
    const isMasked = (byte1 & 0x80) !== 0;
    let payloadLen = byte1 & 0x7f;
    let headerLen = 2;

    if (payloadLen === 126) {
      if (offset + 4 > buffer.length) break;
      payloadLen = buffer.readUInt16BE(offset + 2);
      headerLen = 4;
    } else if (payloadLen === 127) {
      if (offset + 10 > buffer.length) break;
      const bigLen = buffer.readBigUInt64BE(offset + 2);
      if (bigLen > BigInt(maxFrameBytes)) {
        return {
          messages,
          closeRequested: true,
          pingPayload,
          remainingBuffer: Buffer.alloc(0),
          protocolError: `WebSocket frame payload (${bigLen.toString()} bytes) exceeds ${maxFrameBytes} byte limit.`,
        };
      }
      payloadLen = Number(bigLen);
      headerLen = 10;
    }

    if (payloadLen > maxFrameBytes) {
      return {
        messages,
        closeRequested: true,
        pingPayload,
        remainingBuffer: Buffer.alloc(0),
        protocolError: `WebSocket frame payload (${payloadLen} bytes) exceeds ${maxFrameBytes} byte limit.`,
      };
    }

    const maskLen = isMasked ? 4 : 0;
    if (offset + headerLen + maskLen + payloadLen > buffer.length) {
      break;
    }

    const payloadStart = offset + headerLen + maskLen;
    const rawPayload = Buffer.from(buffer.subarray(payloadStart, payloadStart + payloadLen));

    if (isMasked) {
      const maskKey = buffer.subarray(offset + headerLen, offset + headerLen + 4);
      for (let i = 0; i < rawPayload.length; i++) {
        rawPayload[i] ^= maskKey[i & 3];
      }
    }

    if (opcode === 0x08) {
      closeRequested = true;
    } else if (opcode === 0x09) {
      pingPayload = rawPayload;
    } else if (opcode === 0x01) {
      messages.push(rawPayload.toString('utf8'));
    }

    offset = payloadStart + payloadLen;
  }

  return {
    messages,
    closeRequested,
    pingPayload,
    remainingBuffer:
      offset < buffer.length ? Buffer.from(buffer.subarray(offset)) : Buffer.alloc(0),
    protocolError: null,
  };
}

/**
 * Rolling latency / tick-jitter metrics tracker for 20Hz simulation and HTTP APIs.
 */
export class TickLatencyTracker {
  private readonly samplesMs: number[] = [];
  private readonly capacity: number;
  private maxObservedMs = 0;
  private overrunCount = 0;
  private totalTicks = 0;
  private readonly budgetMs: number;

  constructor(params?: { capacity?: number; budgetMs?: number }) {
    this.capacity = Math.max(10, params?.capacity ?? 200);
    this.budgetMs = Math.max(1, params?.budgetMs ?? 50);
  }

  public record(durationMs: number): void {
    this.totalTicks += 1;
    if (durationMs > this.maxObservedMs) {
      this.maxObservedMs = durationMs;
    }
    if (durationMs > this.budgetMs) {
      this.overrunCount += 1;
    }
    this.samplesMs.push(durationMs);
    if (this.samplesMs.length > this.capacity) {
      this.samplesMs.shift();
    }
  }

  public getSummary(): {
    totalTicks: number;
    budgetMs: number;
    overrunCount: number;
    recentOverrunCount: number;
    p50Ms: number;
    p95Ms: number;
    maxMs: number;
  } {
    if (this.samplesMs.length === 0) {
      return {
        totalTicks: this.totalTicks,
        budgetMs: this.budgetMs,
        overrunCount: this.overrunCount,
        recentOverrunCount: 0,
        p50Ms: 0,
        p95Ms: 0,
        maxMs: Math.round(this.maxObservedMs * 100) / 100,
      };
    }

    const sorted = [...this.samplesMs].sort((a, b) => a - b);
    const recentOverrunCount = this.samplesMs.filter((ms) => ms > this.budgetMs).length;
    const p50 = sorted[Math.floor(sorted.length * 0.5)] ?? 0;
    const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] ?? 0;
    return {
      totalTicks: this.totalTicks,
      budgetMs: this.budgetMs,
      overrunCount: this.overrunCount,
      recentOverrunCount,
      p50Ms: Math.round(p50 * 100) / 100,
      p95Ms: Math.round(p95 * 100) / 100,
      maxMs: Math.round(this.maxObservedMs * 100) / 100,
    };
  }
}

/**
 * Evicts oldest non-pinned entries when the commander map exceeds MAX_PERSISTED_COMMANDERS.
 */
export function pruneCommanderMap<T extends { updatedAtIso: string }>(
  commanders: Record<string, T>,
  maxEntries: number = OPERATIONAL_LIMITS.MAX_PERSISTED_COMMANDERS,
  pinnedId: string = 'player-commander-01'
): number {
  const keys = Object.keys(commanders);
  if (keys.length <= maxEntries) return 0;

  const sortedByAge = keys
    .filter((k) => k !== pinnedId)
    .sort((a, b) => {
      const ta = Date.parse(commanders[a]?.updatedAtIso || '') || 0;
      const tb = Date.parse(commanders[b]?.updatedAtIso || '') || 0;
      return ta - tb;
    });

  let evicted = 0;
  const excess = keys.length - maxEntries;
  for (let i = 0; i < excess && i < sortedByAge.length; i++) {
    delete commanders[sortedByAge[i]];
    evicted += 1;
  }
  return evicted;
}

// ============================================================================
// OUTBOUND URL / SSRF PRIVATE-NETWORK GUARD
// ============================================================================

export interface OutboundUrlValidationResult {
  allowed: boolean;
  normalizedUrl: string | null;
  reason?: string;
}

function isPrivateOrReservedIpv4(hostname: string): boolean {
  const parts = hostname.split('.');
  if (parts.length !== 4) return false;
  const nums = parts.map((p) => (/^\d{1,3}$/.test(p) ? Number(p) : -1));
  if (nums.some((n) => n < 0 || n > 255)) return false;

  const [a, b] = nums;
  if (a === 0) return true; // 0.0.0.0/8 ("this network")
  if (a === 10) return true; // 10.0.0.0/8 RFC1918
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 RFC1918
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 RFC1918
  if (a === 192 && b === 0 && nums[2] === 2) return true; // TEST-NET-1
  if (a >= 224) return true; // Multicast & reserved (224.0.0.0/4+)
  return false;
}

function isPrivateOrReservedIpv6(rawHost: string): boolean {
  const host = rawHost.replace(/^\[|\]$/g, '').toLowerCase();
  if (!host.includes(':')) return false;
  if (host === '::' || host === '::1' || host === '0:0:0:0:0:0:0:1') return true;
  if (host.startsWith('fc') || host.startsWith('fd')) return true; // ULA fc00::/7
  if (/^fe[89ab]/.test(host)) return true; // Link-local fe80::/10
  if (host.startsWith('ff')) return true; // Multicast ff00::/8
  // IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1)
  const v4Mapped = host.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (v4Mapped && isPrivateOrReservedIpv4(v4Mapped[1])) return true;
  if (host.startsWith('::ffff:')) return true;
  return false;
}

/**
 * Validates outbound server-initiated URLs against SSRF, private-network,
 * loopback, link-local metadata, credential-embedding, and unsafe scheme attacks.
 */
export function validateOutboundUrl(
  rawUrl: string,
  options?: {
    allowHttp?: boolean;
    allowedHostSuffixes?: string[];
  }
): OutboundUrlValidationResult {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return { allowed: false, normalizedUrl: null, reason: 'URL cannot be empty.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { allowed: false, normalizedUrl: null, reason: 'Malformed URL.' };
  }

  const allowedProtocols = options?.allowHttp ? new Set(['https:', 'http:']) : new Set(['https:']);
  if (!allowedProtocols.has(parsed.protocol)) {
    return {
      allowed: false,
      normalizedUrl: null,
      reason: `Disallowed protocol "${parsed.protocol}"; expected ${[...allowedProtocols].join(' or ')}.`,
    };
  }

  if (parsed.username || parsed.password) {
    return {
      allowed: false,
      normalizedUrl: null,
      reason: 'Embedded URL credentials are forbidden.',
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal' ||
    host === 'metadata' ||
    /^\d+$/.test(host) || // Decimal integer IP obfuscation (e.g. 2130706433)
    /^0x[0-9a-f]+$/i.test(host) || // Hex IP obfuscation
    isPrivateOrReservedIpv4(host) ||
    isPrivateOrReservedIpv6(host)
  ) {
    return {
      allowed: false,
      normalizedUrl: null,
      reason: `Blocked loopback, private, metadata, or obfuscated host "${host}".`,
    };
  }

  if (options?.allowedHostSuffixes && options.allowedHostSuffixes.length > 0) {
    const matched = options.allowedHostSuffixes.some((suffix) => {
      const clean = suffix.toLowerCase().replace(/^\./, '');
      return host === clean || host.endsWith(`.${clean}`);
    });
    if (!matched) {
      return {
        allowed: false,
        normalizedUrl: null,
        reason: `Host "${host}" is not in the configured allowlist.`,
      };
    }
  }

  return { allowed: true, normalizedUrl: parsed.toString() };
}

// ============================================================================
// AUTOMATIC SENSITIVE-DATA & PII LOG REDACTION
// ============================================================================

const SENSITIVE_KEY_PATTERN =
  /(pass(word|key)?|secret|token|authorization|cookie|api[-_]?key|private[-_]?key|signature|email)/i;

export function redactSensitiveText(input: string): string {
  if (!input) return input;
  return input
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]{8,}/gi, '$1[REDACTED_TOKEN]')
    .replace(/((?:vr_session|voxel_session)=)[^;\s]+/gi, '$1[REDACTED_COOKIE]')
    .replace(/([A-Za-z0-9._%+-]{1,2})[A-Za-z0-9._%+-]*@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/g, '$1***@$2')
    .replace(
      /\b(sk-[A-Za-z0-9]{12,}|AIza[0-9A-Za-z_-]{20,}|ghp_[0-9A-Za-z]{20,})\b/g,
      '[REDACTED_SECRET]'
    );
}

export function redactStructuredLogObject(value: unknown, depth: number = 0): unknown {
  if (depth > 6) return '[MAX_DEPTH]';
  if (typeof value === 'string') return redactSensitiveText(value);
  if (value === null || value === undefined || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((item) => redactStructuredLogObject(item, depth + 1));
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_KEY_PATTERN.test(k)) {
      if (k.toLowerCase().includes('email') && typeof v === 'string') {
        out[k] = redactSensitiveText(v);
      } else {
        out[k] = '[REDACTED]';
      }
    } else {
      out[k] = redactStructuredLogObject(v, depth + 1);
    }
  }
  return out;
}

// ============================================================================
// TAMPER-EVIDENT HASH-CHAINED AUDIT SEAL (PURE FNV/SHA-COMPATIBLE BROWSER+NODE)
// ============================================================================

/**
 * Deterministic 64-char hex digest over canonical audit payload + previous chain hash.
 * Uses pure JS SHA-256 (FIPS 180-4) so it works identically in Node.js and browser bundles
 * without leaking node:crypto into Vite client builds.
 */
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export function sha256HexUtf8(message: string): string {
  const bytes = new TextEncoder().encode(message);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const buf = new Uint8Array(paddedLen);
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 =
        ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^
        ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^
        (w[i - 15] >>> 3);
      const s1 =
        ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^
        ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^
        (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7].map((v) => v.toString(16).padStart(8, '0')).join('');
}

export const AUDIT_CHAIN_GENESIS_HASH = '0'.repeat(64);

export interface HashChainedAuditRecord {
  id: string;
  timestampIso: string;
  eventType: string;
  actorEmail: string;
  actorRole: string;
  outcome: string;
  detail: string;
  prevHash?: string;
  entryHash?: string;
}

export function computeAuditEntryHash(
  entry: Omit<HashChainedAuditRecord, 'entryHash'>,
  prevHash: string = AUDIT_CHAIN_GENESIS_HASH
): string {
  const canonical = JSON.stringify({
    id: entry.id,
    timestampIso: entry.timestampIso,
    eventType: entry.eventType,
    actorEmail: entry.actorEmail,
    actorRole: entry.actorRole,
    outcome: entry.outcome,
    detail: entry.detail,
    prevHash,
  });
  return sha256HexUtf8(canonical);
}

/**
 * Verifies a newest-first audit log array (as stored in `store.securityAuditLog`) for unbroken SHA-256 chain integrity.
 */
export function verifyAuditHashChain(entriesNewestFirst: HashChainedAuditRecord[]): {
  valid: boolean;
  verifiedCount: number;
  brokenIndex: number | null;
} {
  const chronological = [...entriesNewestFirst].reverse();
  let verifiedCount = 0;
  for (let i = 0; i < chronological.length; i++) {
    const item = chronological[i];
    if (!item.entryHash || !item.prevHash) continue;
    const expectedPrev =
      i > 0 && chronological[i - 1].entryHash ? chronological[i - 1].entryHash! : item.prevHash;
    if (item.prevHash !== expectedPrev) {
      return { valid: false, verifiedCount, brokenIndex: i };
    }
    const recomputed = computeAuditEntryHash(item, item.prevHash);
    if (recomputed !== item.entryHash) {
      return { valid: false, verifiedCount, brokenIndex: i };
    }
    verifiedCount += 1;
  }
  return { valid: true, verifiedCount, brokenIndex: null };
}
