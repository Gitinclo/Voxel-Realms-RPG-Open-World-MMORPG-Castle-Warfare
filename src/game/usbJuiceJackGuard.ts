/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Multi-layer anti-juice-jacking (compromised public USB charging port / rigged cable)
 * detection and Charge-Safe Lockdown engine for Voxel Realms RPG.
 *
 * Covers:
 * 1. Strict browser Permissions-Policy header contract blocking WebUSB, WebHID, WebSerial,
 *    and WebBluetooth hardware bridges.
 * 2. BadUSB / Rubber Ducky HID keystroke-injection detector (filtering out normal WASD
 *    gameplay key holds so 3D movement never causes false positives).
 * 3. USB power-line handshake oscillation ("charging flap") detector.
 * 4. Server-authoritative Charge-Safe Lockdown state machine.
 */

export const USB_HARDWARE_PERMISSIONS_POLICY =
  'camera=(), microphone=(), geolocation=(), usb=(), hid=(), serial=(), bluetooth=()';

export type UsbThreatKind =
  | 'badusb_keystroke_burst'
  | 'synthetic_input_injection'
  | 'command_payload_detected'
  | 'usb_handshake_flap'
  | 'untrusted_charger_policy'
  | 'manual_lock';

export type UsbThreatSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface UsbKeystrokeSample {
  key: string;
  timestampMs: number;
  isTrusted: boolean;
  repeat?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
}

export interface UsbPowerTransition {
  charging: boolean;
  level: number | null;
  timestampMs: number;
}

export interface UsbGuardAlert {
  id: string;
  kind: UsbThreatKind;
  severity: UsbThreatSeverity;
  summary: string;
  detectedAtMs: number;
  metrics: Record<string, number | string>;
}

export interface UsbGuardEvaluation {
  threatDetected: boolean;
  alert: UsbGuardAlert | null;
  shouldAutoLock: boolean;
  avgIntervalMs: number | null;
  charsPerSecond: number;
}

export interface CommanderChargeSafeState {
  locked: boolean;
  reason: string | null;
  lockedAtIso: string | null;
  lastEventKind: UsbThreatKind | null;
  anomalyCount: number;
  updatedAtIso: string;
}

export type ChargeSafeActionType = 'lock' | 'unlock' | 'emergency_revoke' | 'report_anomaly';

export interface HardwareIsolationProbeResult {
  policyHeaderExpected: string;
  webUsbBlockedOrAbsent: boolean;
  webHidBlockedOrAbsent: boolean;
  webSerialBlockedOrAbsent: boolean;
  webBluetoothBlockedOrAbsent: boolean;
  permissionsPolicyApiSupported: boolean;
  allHardwareBridgesIsolated: boolean;
}

export interface HardwareChecklistItem {
  id: string;
  title: string;
  guidance: string;
  layer: 'Hardware' | 'Device OS' | 'Account';
}

export const USB_HARDWARE_DEFENSE_CHECKLIST: readonly HardwareChecklistItem[] = [
  {
    id: 'wall-adapter',
    title: 'Use a personal AC wall adapter instead of public USB ports',
    guidance:
      'AC power outlets deliver electricity only and carry no data pins, completely removing the USB data attack vector at airports, cafes, and hotels.',
    layer: 'Hardware',
  },
  {
    id: 'usb-data-blocker',
    title: 'Carry a charge-only cable or USB data blocker',
    guidance:
      'If you must plug into a shared USB port, attach a hardware USB data blocker (or charge-only cable) that physically omits the D+/D- and SuperSpeed data lines.',
    layer: 'Hardware',
  },
  {
    id: 'personal-power-bank',
    title: 'Charge from your own portable power bank',
    guidance:
      'Recharge your power bank from public outlets when needed, then power your phone or tablet from your own bank.',
    layer: 'Hardware',
  },
  {
    id: 'reject-trust-prompt',
    title: 'Keep Android/iOS USB mode on Charge Only and reject Trust prompts',
    guidance:
      'Never tap "Trust This Computer", "Allow USB Debugging", or "File Transfer (MTP)" when plugged into a public charging station.',
    layer: 'Device OS',
  },
  {
    id: 'charge-safe-lock',
    title: 'Enable Charge-Safe Lock during public charging sessions',
    guidance:
      'Activating Charge-Safe Lock freezes high-value Voxel Realms RPG economy trades, VIP actions, and account exports on the server until you unlock.',
    layer: 'Account',
  },
] as const;

const MAX_KEYSTROKE_HISTORY = 32;
const MAX_COMMAND_WINDOW = 96;
const MAX_POWER_TRANSITIONS = 16;

const BADUSB_PAYLOAD_PATTERNS: readonly { label: string; regex: RegExp }[] = [
  { label: 'powershell', regex: /powershell(?:\.exe)?\b/i },
  { label: 'cmd_exec', regex: /cmd\.exe\s*\/[ck]/i },
  { label: 'shell_pipe', regex: /(?:curl|wget)\s+https?:\/\//i },
  { label: 'bash_exec', regex: /\b(?:ba)?sh\s+-c\b/i },
  { label: 'adb_bridge', regex: /\badb\s+(?:shell|install|push|tcpip)\b/i },
  { label: 'js_uri', regex: /javascript:/i },
  { label: 'lolbin_exec', regex: /\b(?:mshta|certutil|rundll32)\b/i },
];

function sanitizeReasonText(raw: string | null | undefined, fallback: string): string {
  const cleaned = String(raw ?? '')
    .replace(/[\r\n\t\x00-\x1f\x7f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);
  return cleaned || fallback;
}

function normalizePrintableKey(key: string): string {
  if (key.length === 1) return key;
  if (key === 'Space' || key === 'Spacebar') return ' ';
  return '';
}

function computeIntervals(timestamps: readonly number[]): number[] {
  const intervals: number[] = [];
  for (let i = 1; i < timestamps.length; i += 1) {
    const delta = timestamps[i] - timestamps[i - 1];
    if (delta >= 0) {
      intervals.push(delta);
    }
  }
  return intervals;
}

function computeStdDev(values: readonly number[], mean: number): number {
  if (values.length < 2) return 0;
  let varianceSum = 0;
  for (const value of values) {
    const diff = value - mean;
    varianceSum += diff * diff;
  }
  return Math.sqrt(varianceSum / values.length);
}

/**
 * Tracks live keystroke cadence and payload patterns to flag BadUSB / rigged-cable
 * HID keyboard injection while ignoring normal gameplay key holds (e.g. WASD movement).
 */
export class UsbKeystrokeBurstMonitor {
  private samples: UsbKeystrokeSample[] = [];
  private rollingText = '';
  private alertSeq = 0;
  private lastAlertAtMs = -Infinity;
  private readonly cooldownMs: number;

  constructor(options?: { cooldownMs?: number }) {
    this.cooldownMs = options?.cooldownMs ?? 1_500;
  }

  public reset(): void {
    this.samples = [];
    this.rollingText = '';
    this.lastAlertAtMs = -Infinity;
  }

  public getSampleCount(): number {
    return this.samples.length;
  }

  public recordKeystroke(sample: UsbKeystrokeSample): UsbGuardEvaluation {
    // Ignore OS key-repeat holds (such as holding W/A/S/D while walking in 3D space)
    if (sample.repeat) {
      return {
        threatDetected: false,
        alert: null,
        shouldAutoLock: false,
        avgIntervalMs: null,
        charsPerSecond: 0,
      };
    }

    const ts = Number.isFinite(sample.timestampMs) ? sample.timestampMs : Date.now();
    const normalized: UsbKeystrokeSample = {
      key: String(sample.key ?? '').slice(0, 24),
      timestampMs: ts,
      isTrusted: Boolean(sample.isTrusted),
      repeat: false,
      ctrlKey: Boolean(sample.ctrlKey),
      metaKey: Boolean(sample.metaKey),
      altKey: Boolean(sample.altKey),
      shiftKey: Boolean(sample.shiftKey),
    };

    // Reset stale rolling window after 3 seconds of idle time
    const lastSample = this.samples[this.samples.length - 1];
    if (lastSample && ts - lastSample.timestampMs > 3_000) {
      this.samples = [];
      this.rollingText = '';
    }

    this.samples.push(normalized);
    if (this.samples.length > MAX_KEYSTROKE_HISTORY) {
      this.samples.shift();
    }

    const ch = normalizePrintableKey(normalized.key);
    if (ch) {
      this.rollingText = (this.rollingText + ch).slice(-MAX_COMMAND_WINDOW);
    }

    const recentWindow = this.samples.slice(-14);
    const intervals = computeIntervals(recentWindow.map((s) => s.timestampMs));
    const avgIntervalMs =
      intervals.length > 0 ? intervals.reduce((sum, v) => sum + v, 0) / intervals.length : null;
    const charsPerSecond =
      avgIntervalMs !== null && avgIntervalMs > 0
        ? Math.round((1_000 / avgIntervalMs) * 10) / 10
        : 0;

    // 1. Check command-injection signature during rapid burst typing (<= 70ms/key)
    if (recentWindow.length >= 8 && avgIntervalMs !== null && avgIntervalMs <= 70) {
      for (const pattern of BADUSB_PAYLOAD_PATTERNS) {
        if (pattern.regex.test(this.rollingText)) {
          return this.emitAlert(
            'command_payload_detected',
            'critical',
            `Blocked rapid rigged-cable command payload (${pattern.label}) at ${charsPerSecond} keys/sec.`,
            ts,
            {
              signature: pattern.label,
              avgIntervalMs: Math.round(avgIntervalMs * 10) / 10,
              charsPerSecond,
            },
            avgIntervalMs,
            charsPerSecond
          );
        }
      }
    }

    // 2. Check consecutive untrusted synthetic events burst (injected script/extension/bridge)
    const recentSix = this.samples.slice(-6);
    if (
      recentSix.length === 6 &&
      recentSix.every((s) => !s.isTrusted) &&
      recentSix[5].timestampMs - recentSix[0].timestampMs <= 500
    ) {
      return this.emitAlert(
        'synthetic_input_injection',
        'high',
        'Detected rapid untrusted synthetic keyboard injection burst.',
        ts,
        {
          syntheticBurstKeys: 6,
          spanMs: Math.round(recentSix[5].timestampMs - recentSix[0].timestampMs),
          charsPerSecond,
        },
        avgIntervalMs,
        charsPerSecond
      );
    }

    // 3. Check superhuman HID typing velocity (BadUSB / Rubber Ducky typically emits 5-25ms/key)
    if (recentWindow.length >= 10 && avgIntervalMs !== null) {
      const distinctKeys = new Set(recentWindow.map((s) => s.key.toLowerCase())).size;
      const stdDevMs = computeStdDev(intervals, avgIntervalMs);
      const totalSpanMs =
        recentWindow[recentWindow.length - 1].timestampMs - recentWindow[0].timestampMs;

      const isSuperhumanCadence =
        distinctKeys >= 5 &&
        ((avgIntervalMs <= 28 && stdDevMs <= 20) ||
          (recentWindow.length >= 14 && totalSpanMs <= 340));

      if (isSuperhumanCadence) {
        return this.emitAlert(
          'badusb_keystroke_burst',
          'critical',
          `Detected automated HID keystroke burst (${charsPerSecond} keys/sec across ${distinctKeys} distinct keys).`,
          ts,
          {
            avgIntervalMs: Math.round(avgIntervalMs * 10) / 10,
            stdDevMs: Math.round(stdDevMs * 10) / 10,
            distinctKeys,
            charsPerSecond,
          },
          avgIntervalMs,
          charsPerSecond
        );
      }
    }

    return {
      threatDetected: false,
      alert: null,
      shouldAutoLock: false,
      avgIntervalMs: avgIntervalMs !== null ? Math.round(avgIntervalMs * 10) / 10 : null,
      charsPerSecond,
    };
  }

  private emitAlert(
    kind: UsbThreatKind,
    severity: UsbThreatSeverity,
    summary: string,
    timestampMs: number,
    metrics: Record<string, number | string>,
    avgIntervalMs: number | null,
    charsPerSecond: number
  ): UsbGuardEvaluation {
    if (timestampMs - this.lastAlertAtMs < this.cooldownMs) {
      return {
        threatDetected: true,
        alert: null,
        shouldAutoLock: true,
        avgIntervalMs: avgIntervalMs !== null ? Math.round(avgIntervalMs * 10) / 10 : null,
        charsPerSecond,
      };
    }

    this.lastAlertAtMs = timestampMs;
    this.alertSeq += 1;
    const alert: UsbGuardAlert = {
      id: `usb_alert_${this.alertSeq}_${Math.floor(timestampMs)}`,
      kind,
      severity,
      summary,
      detectedAtMs: timestampMs,
      metrics,
    };

    return {
      threatDetected: true,
      alert,
      shouldAutoLock: severity === 'high' || severity === 'critical',
      avgIntervalMs: avgIntervalMs !== null ? Math.round(avgIntervalMs * 10) / 10 : null,
      charsPerSecond,
    };
  }
}

/**
 * Monitors rapid charging-state oscillation ("flapping") which frequently occurs when
 * a compromised USB charging kiosk repeatedly resets VBUS / data lines to enumerate
 * MTP, ADB, or accessory protocols.
 */
export class UsbPowerFlapMonitor {
  private transitions: UsbPowerTransition[] = [];
  private alertSeq = 0;
  private readonly flapWindowMs: number;
  private readonly flapThreshold: number;

  constructor(options?: { flapWindowMs?: number; flapThreshold?: number }) {
    this.flapWindowMs = options?.flapWindowMs ?? 15_000;
    this.flapThreshold = options?.flapThreshold ?? 4;
  }

  public reset(): void {
    this.transitions = [];
  }

  public getTransitions(): readonly UsbPowerTransition[] {
    return this.transitions;
  }

  public recordTransition(transition: UsbPowerTransition): {
    flapDetected: boolean;
    flipsInWindow: number;
    alert: UsbGuardAlert | null;
  } {
    const ts = Number.isFinite(transition.timestampMs) ? transition.timestampMs : Date.now();
    const prev = this.transitions[this.transitions.length - 1];

    // Ignore duplicate identical charging state reports
    if (prev && prev.charging === transition.charging) {
      return {
        flapDetected: false,
        flipsInWindow: this.countFlipsInWindow(ts),
        alert: null,
      };
    }

    this.transitions.push({
      charging: Boolean(transition.charging),
      level:
        typeof transition.level === 'number' && Number.isFinite(transition.level)
          ? Math.max(0, Math.min(1, transition.level))
          : null,
      timestampMs: ts,
    });
    if (this.transitions.length > MAX_POWER_TRANSITIONS) {
      this.transitions.shift();
    }

    const flipsInWindow = this.countFlipsInWindow(ts);
    if (flipsInWindow >= this.flapThreshold) {
      this.alertSeq += 1;
      return {
        flapDetected: true,
        flipsInWindow,
        alert: {
          id: `usb_flap_${this.alertSeq}_${Math.floor(ts)}`,
          kind: 'usb_handshake_flap',
          severity: 'high',
          summary: `Detected ${flipsInWindow} rapid charging state flips within ${Math.round(this.flapWindowMs / 1000)}s (possible USB data-enumeration probing).`,
          detectedAtMs: ts,
          metrics: {
            flipsInWindow,
            windowSec: Math.round(this.flapWindowMs / 1000),
          },
        },
      };
    }

    return {
      flapDetected: false,
      flipsInWindow,
      alert: null,
    };
  }

  private countFlipsInWindow(nowMs: number): number {
    const cutoff = nowMs - this.flapWindowMs;
    const recent = this.transitions.filter((t) => t.timestampMs >= cutoff);
    return Math.max(0, recent.length - 1);
  }
}

/**
 * Generates deterministic simulated rigged-cable HID keystrokes for automated tests
 * and safe live in-app verification drills.
 */
export function createSimulatedBadUsbBurstSamples(
  baseTimestampMs = Date.now()
): UsbKeystrokeSample[] {
  const payload = 'powershell -ep bypass';
  return Array.from(payload).map((ch, idx) => ({
    key: ch,
    timestampMs: baseTimestampMs + idx * 14,
    isTrusted: true,
    repeat: false,
  }));
}

/**
 * Generates deterministic rapid charging-state transitions simulating a USB kiosk
 * repeatedly cycling VBUS to probe data endpoints.
 */
export function createSimulatedUsbFlapTransitions(
  baseTimestampMs = Date.now()
): UsbPowerTransition[] {
  return [
    { charging: true, level: 0.62, timestampMs: baseTimestampMs },
    { charging: false, level: 0.62, timestampMs: baseTimestampMs + 900 },
    { charging: true, level: 0.62, timestampMs: baseTimestampMs + 1_800 },
    { charging: false, level: 0.62, timestampMs: baseTimestampMs + 2_700 },
    { charging: true, level: 0.62, timestampMs: baseTimestampMs + 3_600 },
  ];
}

/**
 * Passively inspects browser Permissions-Policy / hardware API exposure without
 * ever calling `.requestDevice()` or prompting the user for USB permissions.
 */
export function inspectBrowserUsbIsolation(env?: {
  documentRef?: {
    permissionsPolicy?: { allowsFeature?: (feature: string) => boolean };
    featurePolicy?: { allowsFeature?: (feature: string) => boolean };
  };
  navigatorRef?: {
    usb?: unknown;
    hid?: unknown;
    serial?: unknown;
    bluetooth?: unknown;
  };
}): HardwareIsolationProbeResult {
  const doc =
    env?.documentRef ??
    (typeof document !== 'undefined'
      ? (document as unknown as {
          permissionsPolicy?: { allowsFeature?: (feature: string) => boolean };
          featurePolicy?: { allowsFeature?: (feature: string) => boolean };
        })
      : undefined);
  const nav =
    env?.navigatorRef ??
    (typeof navigator !== 'undefined'
      ? (navigator as unknown as {
          usb?: unknown;
          hid?: unknown;
          serial?: unknown;
          bluetooth?: unknown;
        })
      : undefined);

  const policyApi = doc?.permissionsPolicy ?? doc?.featurePolicy;
  const permissionsPolicyApiSupported = Boolean(
    policyApi && typeof policyApi.allowsFeature === 'function'
  );

  const isFeatureBlockedOrAbsent = (feature: string, navProp: unknown): boolean => {
    if (permissionsPolicyApiSupported && policyApi?.allowsFeature) {
      try {
        if (!policyApi.allowsFeature(feature)) {
          return true;
        }
      } catch {
        // Fallback to API presence check if browser does not recognize the feature token
      }
    }
    return navProp === undefined;
  };

  const webUsbBlockedOrAbsent = isFeatureBlockedOrAbsent('usb', nav?.usb);
  const webHidBlockedOrAbsent = isFeatureBlockedOrAbsent('hid', nav?.hid);
  const webSerialBlockedOrAbsent = isFeatureBlockedOrAbsent('serial', nav?.serial);
  const webBluetoothBlockedOrAbsent = isFeatureBlockedOrAbsent('bluetooth', nav?.bluetooth);

  return {
    policyHeaderExpected: USB_HARDWARE_PERMISSIONS_POLICY,
    webUsbBlockedOrAbsent,
    webHidBlockedOrAbsent,
    webSerialBlockedOrAbsent,
    webBluetoothBlockedOrAbsent,
    permissionsPolicyApiSupported,
    allHardwareBridgesIsolated:
      webUsbBlockedOrAbsent &&
      webHidBlockedOrAbsent &&
      webSerialBlockedOrAbsent &&
      webBluetoothBlockedOrAbsent,
  };
}

export function createDefaultChargeSafeState(
  nowIso = new Date().toISOString()
): CommanderChargeSafeState {
  return {
    locked: false,
    reason: null,
    lockedAtIso: null,
    lastEventKind: null,
    anomalyCount: 0,
    updatedAtIso: nowIso,
  };
}

const VALID_THREAT_KINDS = new Set<UsbThreatKind>([
  'badusb_keystroke_burst',
  'synthetic_input_injection',
  'command_payload_detected',
  'usb_handshake_flap',
  'untrusted_charger_policy',
  'manual_lock',
]);

export function normalizeUsbThreatKind(raw: unknown): UsbThreatKind {
  if (typeof raw === 'string' && VALID_THREAT_KINDS.has(raw as UsbThreatKind)) {
    return raw as UsbThreatKind;
  }
  return 'manual_lock';
}

export function applyChargeSafeAction(params: {
  current: CommanderChargeSafeState | null | undefined;
  action: ChargeSafeActionType;
  threatKind?: unknown;
  reason?: string | null;
  nowIso?: string;
}): CommanderChargeSafeState {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const base = params.current ?? createDefaultChargeSafeState(nowIso);
  const kind = normalizeUsbThreatKind(params.threatKind);

  if (params.action === 'unlock') {
    return {
      ...base,
      locked: false,
      reason: null,
      lockedAtIso: null,
      updatedAtIso: nowIso,
    };
  }

  if (params.action === 'report_anomaly') {
    const autoLock =
      kind === 'badusb_keystroke_burst' ||
      kind === 'command_payload_detected' ||
      kind === 'synthetic_input_injection' ||
      kind === 'usb_handshake_flap';
    const nextReason = sanitizeReasonText(
      params.reason,
      `Automatic Charge-Safe Lock triggered by ${kind}`
    );
    return {
      locked: autoLock ? true : base.locked,
      reason: autoLock ? nextReason : base.reason,
      lockedAtIso: autoLock ? (base.lockedAtIso ?? nowIso) : base.lockedAtIso,
      lastEventKind: kind,
      anomalyCount: Math.min(10_000, base.anomalyCount + 1),
      updatedAtIso: nowIso,
    };
  }

  // 'lock' or 'emergency_revoke'
  const lockReason = sanitizeReasonText(
    params.reason,
    params.action === 'emergency_revoke'
      ? 'Emergency Charge-Safe session revocation triggered by commander.'
      : 'Charge-Safe Lockdown enabled by commander.'
  );
  return {
    locked: true,
    reason: lockReason,
    lockedAtIso: base.lockedAtIso ?? nowIso,
    lastEventKind: kind,
    anomalyCount: base.anomalyCount + (kind === 'manual_lock' ? 0 : 1),
    updatedAtIso: nowIso,
  };
}
