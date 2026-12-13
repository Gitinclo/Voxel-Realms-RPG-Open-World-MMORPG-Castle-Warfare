/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChargeSafeActionType,
  CommanderChargeSafeState,
  HardwareIsolationProbeResult,
  USB_HARDWARE_PERMISSIONS_POLICY,
  UsbGuardAlert,
  UsbPowerFlapMonitor,
  UsbKeystrokeBurstMonitor,
  UsbThreatKind,
  applyChargeSafeAction,
  createDefaultChargeSafeState,
  createSimulatedBadUsbBurstSamples,
  createSimulatedUsbFlapTransitions,
  inspectBrowserUsbIsolation,
} from '../game/usbJuiceJackGuard';

interface BatteryManagerLike extends EventTarget {
  charging: boolean;
  level: number;
}

interface NavigatorWithBattery extends Navigator {
  getBattery?: () => Promise<BatteryManagerLike>;
}

export interface BatteryTelemetryState {
  supported: boolean;
  charging: boolean | null;
  levelPct: number | null;
  flipsInLast15s: number;
  lastUpdatedAtMs: number | null;
}

export interface UsbVerificationDrillResult {
  id: 'badusb_burst' | 'power_flap' | 'server_lock';
  label: string;
  status: 'idle' | 'running' | 'passed' | 'failed';
  detail: string;
  metricsLabel: string;
  ranAtIso: string | null;
}

export interface UseUsbJuiceJackGuardOptions {
  hasServerSession: boolean;
  authorizedFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  onNotify?: (message: string) => void;
  onSessionRevoked?: () => void;
}

const INITIAL_DRILLS: Record<UsbVerificationDrillResult['id'], UsbVerificationDrillResult> = {
  badusb_burst: {
    id: 'badusb_burst',
    label: 'Rigged-Cable Keystroke Burst Detection',
    status: 'idle',
    detail:
      'Injects a safe simulated 14ms/key BadUSB command sequence into the live burst monitor.',
    metricsLabel: 'Not run yet',
    ranAtIso: null,
  },
  power_flap: {
    id: 'power_flap',
    label: 'USB Handshake Power-Flap Detection',
    status: 'idle',
    detail:
      'Replays rapid charging connect/disconnect transitions to verify enumeration-probe alerts.',
    metricsLabel: 'Not run yet',
    ranAtIso: null,
  },
  server_lock: {
    id: 'server_lock',
    label: 'Server Charge-Safe Lock Enforcement (HTTP 423)',
    status: 'idle',
    detail:
      'Engages Charge-Safe Lock on the server and verifies high-value economy mutations return HTTP 423.',
    metricsLabel: 'Not run yet',
    ranAtIso: null,
  },
};

export function useUsbJuiceJackGuard(options: UseUsbJuiceJackGuardOptions) {
  const { hasServerSession, authorizedFetch, onNotify, onSessionRevoked } = options;

  const keystrokeMonitorRef = useRef<UsbKeystrokeBurstMonitor>(
    new UsbKeystrokeBurstMonitor({ cooldownMs: 1_500 })
  );
  const powerFlapMonitorRef = useRef<UsbPowerFlapMonitor>(
    new UsbPowerFlapMonitor({ flapWindowMs: 15_000, flapThreshold: 4 })
  );

  const [chargeSafeState, setChargeSafeState] = useState<CommanderChargeSafeState>(() =>
    createDefaultChargeSafeState()
  );
  const [autoLockEnabled, setAutoLockEnabled] = useState<boolean>(true);
  const [alerts, setAlerts] = useState<UsbGuardAlert[]>([]);
  const [serverPolicyHeader, setServerPolicyHeader] = useState<string>(
    USB_HARDWARE_PERMISSIONS_POLICY
  );
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const [hardwareProbe, setHardwareProbe] = useState<HardwareIsolationProbeResult>(() =>
    inspectBrowserUsbIsolation()
  );
  const [batteryTelemetry, setBatteryTelemetry] = useState<BatteryTelemetryState>({
    supported: false,
    charging: null,
    levelPct: null,
    flipsInLast15s: 0,
    lastUpdatedAtMs: null,
  });
  const [drills, setDrills] =
    useState<Record<UsbVerificationDrillResult['id'], UsbVerificationDrillResult>>(INITIAL_DRILLS);

  const autoLockRef = useRef(autoLockEnabled);
  autoLockRef.current = autoLockEnabled;

  const pushAlert = useCallback((alert: UsbGuardAlert) => {
    setAlerts((prev) => [alert, ...prev].slice(0, 12));
  }, []);

  const syncGuardStateFromServer = useCallback(async () => {
    if (!hasServerSession) return;
    setIsSyncing(true);
    setLastError(null);
    try {
      const response = await authorizedFetch('/api/online/security/usb-guard', {
        method: 'GET',
      });
      if (!response.ok) return;
      const data = (await response.json()) as {
        ok?: boolean;
        chargeSafeState?: CommanderChargeSafeState;
        permissionsPolicy?: string;
      };
      if (data.ok && data.chargeSafeState) {
        setChargeSafeState(data.chargeSafeState);
      }
      if (data.permissionsPolicy) {
        setServerPolicyHeader(data.permissionsPolicy);
      }
      const headerPolicy = response.headers.get('Permissions-Policy');
      if (headerPolicy) {
        setServerPolicyHeader(headerPolicy);
      }
    } catch {
      // Offline or local-only mode retains client state cleanly
    } finally {
      setIsSyncing(false);
    }
  }, [authorizedFetch, hasServerSession]);

  const dispatchGuardAction = useCallback(
    async (params: {
      action: ChargeSafeActionType;
      threatKind?: UsbThreatKind;
      reason?: string;
    }): Promise<{ ok: boolean; state: CommanderChargeSafeState; sessionRevoked: boolean }> => {
      setIsSyncing(true);
      setLastError(null);

      let nextState = applyChargeSafeAction({
        current: chargeSafeState,
        action: params.action,
        threatKind: params.threatKind,
        reason: params.reason,
      });
      let sessionRevoked = false;

      if (hasServerSession) {
        try {
          const response = await authorizedFetch('/api/online/security/usb-guard', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: params.action,
              threatKind: params.threatKind,
              reason: params.reason,
            }),
          });
          const data = (await response.json().catch(() => ({}))) as {
            ok?: boolean;
            chargeSafeState?: CommanderChargeSafeState;
            sessionRevoked?: boolean;
            error?: string;
          };
          if (response.ok && data.ok && data.chargeSafeState) {
            nextState = data.chargeSafeState;
            sessionRevoked = Boolean(data.sessionRevoked);
          } else if (!response.ok) {
            setLastError(data.error || `Server USB guard returned HTTP ${response.status}.`);
          }
        } catch (err) {
          setLastError(
            err instanceof Error ? err.message : 'Unable to reach server; applied local lock.'
          );
        }
      } else if (params.action === 'emergency_revoke') {
        sessionRevoked = true;
      }

      setChargeSafeState(nextState);
      setIsSyncing(false);

      if (params.action === 'emergency_revoke') {
        try {
          if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText('').catch(() => {});
          }
        } catch {
          // Clipboard clearing is best-effort only
        }
        onSessionRevoked?.();
      }

      return { ok: true, state: nextState, sessionRevoked };
    },
    [authorizedFetch, chargeSafeState, hasServerSession, onSessionRevoked]
  );

  // Sync initial server lock state & browser hardware isolation probe
  useEffect(() => {
    setHardwareProbe(inspectBrowserUsbIsolation());
    void syncGuardStateFromServer();
  }, [syncGuardStateFromServer]);

  // Passive global keydown monitor for BadUSB / rigged-cable HID burst attacks
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      const evaluation = keystrokeMonitorRef.current.recordKeystroke({
        key: event.key,
        timestampMs: event.timeStamp || Date.now(),
        isTrusted: event.isTrusted,
        repeat: event.repeat,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        altKey: event.altKey,
        shiftKey: event.shiftKey,
      });

      if (evaluation.alert) {
        pushAlert(evaluation.alert);
        onNotify?.(`USB Shield Alert: ${evaluation.alert.summary}`);
        if (evaluation.shouldAutoLock && autoLockRef.current) {
          void dispatchGuardAction({
            action: 'report_anomaly',
            threatKind: evaluation.alert.kind,
            reason: evaluation.alert.summary,
          });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [dispatchGuardAction, onNotify, pushAlert]);

  // Passive Battery Status API monitor (honestly reports unsupported browsers)
  useEffect(() => {
    if (typeof navigator === 'undefined') return undefined;
    const nav = navigator as NavigatorWithBattery;
    if (typeof nav.getBattery !== 'function') {
      setBatteryTelemetry((prev) => ({ ...prev, supported: false }));
      return undefined;
    }

    let cancelled = false;
    let batteryRef: BatteryManagerLike | null = null;

    const updateFromBattery = (battery: BatteryManagerLike) => {
      if (cancelled) return;
      const nowMs = Date.now();
      const flapResult = powerFlapMonitorRef.current.recordTransition({
        charging: battery.charging,
        level: battery.level,
        timestampMs: nowMs,
      });
      setBatteryTelemetry({
        supported: true,
        charging: battery.charging,
        levelPct: Math.round(battery.level * 100),
        flipsInLast15s: flapResult.flipsInWindow,
        lastUpdatedAtMs: nowMs,
      });

      if (flapResult.alert) {
        pushAlert(flapResult.alert);
        onNotify?.(`USB Shield Alert: ${flapResult.alert.summary}`);
        if (autoLockRef.current) {
          void dispatchGuardAction({
            action: 'report_anomaly',
            threatKind: 'usb_handshake_flap',
            reason: flapResult.alert.summary,
          });
        }
      }
    };

    const handleChargingChange = () => {
      if (batteryRef) updateFromBattery(batteryRef);
    };
    const handleLevelChange = () => {
      if (!batteryRef || cancelled) return;
      setBatteryTelemetry((prev) => ({
        ...prev,
        supported: true,
        charging: batteryRef?.charging ?? prev.charging,
        levelPct: batteryRef ? Math.round(batteryRef.level * 100) : prev.levelPct,
        lastUpdatedAtMs: Date.now(),
      }));
    };

    nav
      .getBattery()
      .then((battery) => {
        if (cancelled) return;
        batteryRef = battery;
        updateFromBattery(battery);
        battery.addEventListener('chargingchange', handleChargingChange);
        battery.addEventListener('levelchange', handleLevelChange);
      })
      .catch(() => {
        if (!cancelled) {
          setBatteryTelemetry((prev) => ({ ...prev, supported: false }));
        }
      });

    return () => {
      cancelled = true;
      if (batteryRef) {
        batteryRef.removeEventListener('chargingchange', handleChargingChange);
        batteryRef.removeEventListener('levelchange', handleLevelChange);
      }
    };
  }, [dispatchGuardAction, onNotify, pushAlert]);

  const enableChargeSafeLock = useCallback(
    async (reason?: string) => {
      const res = await dispatchGuardAction({
        action: 'lock',
        threatKind: 'manual_lock',
        reason: reason || 'Charge-Safe Lockdown enabled by commander during charging.',
      });
      onNotify?.('Charge-Safe Lock enabled: sensitive economy & account actions are frozen.');
      return res;
    },
    [dispatchGuardAction, onNotify]
  );

  const unlockChargeSafeLock = useCallback(async () => {
    const res = await dispatchGuardAction({
      action: 'unlock',
      threatKind: 'manual_lock',
      reason: 'Commander verified safe power source and unlocked session.',
    });
    onNotify?.('Charge-Safe Lock cleared: normal account operations resumed.');
    return res;
  }, [dispatchGuardAction, onNotify]);

  const triggerEmergencyRevoke = useCallback(async () => {
    const res = await dispatchGuardAction({
      action: 'emergency_revoke',
      threatKind: 'untrusted_charger_policy',
      reason: 'Emergency revocation triggered from USB & Charge-Safe Shield.',
    });
    onNotify?.('Emergency Lock complete: server session revoked and local session cleared.');
    return res;
  }, [dispatchGuardAction, onNotify]);

  // Live Verification Drill 1: Simulated BadUSB HID burst through real monitor
  const runBadUsbBurstDrill = useCallback(() => {
    const drillMonitor = new UsbKeystrokeBurstMonitor({ cooldownMs: 0 });
    const samples = createSimulatedBadUsbBurstSamples(Date.now());
    let detectedAlert: UsbGuardAlert | null = null;
    let peakRate = 0;

    for (const sample of samples) {
      const evalRes = drillMonitor.recordKeystroke(sample);
      if (evalRes.charsPerSecond > peakRate) {
        peakRate = evalRes.charsPerSecond;
      }
      if (evalRes.alert && !detectedAlert) {
        detectedAlert = evalRes.alert;
      }
    }

    const passed = Boolean(detectedAlert && detectedAlert.severity === 'critical');
    const nowIso = new Date().toISOString();
    if (detectedAlert) {
      pushAlert({
        ...detectedAlert,
        summary: `[Drill Verified] ${detectedAlert.summary}`,
      });
    }

    setDrills((prev) => ({
      ...prev,
      badusb_burst: {
        ...prev.badusb_burst,
        status: passed ? 'passed' : 'failed',
        detail: passed
          ? `Caught "${detectedAlert?.kind}" on simulated 14ms/key rigged-cable sequence and signaled auto-lock.`
          : 'Simulated burst was not flagged as expected.',
        metricsLabel: `${peakRate.toFixed(1)} keys/sec · ${samples.length} simulated keys`,
        ranAtIso: nowIso,
      },
    }));

    return passed;
  }, [pushAlert]);

  // Live Verification Drill 2: Simulated USB handshake power-flapping through real monitor
  const runPowerFlapDrill = useCallback(() => {
    const drillFlap = new UsbPowerFlapMonitor({ flapWindowMs: 15_000, flapThreshold: 4 });
    const transitions = createSimulatedUsbFlapTransitions(Date.now());
    let alert: UsbGuardAlert | null = null;
    let maxFlips = 0;

    for (const t of transitions) {
      const res = drillFlap.recordTransition(t);
      if (res.flipsInWindow > maxFlips) maxFlips = res.flipsInWindow;
      if (res.alert && !alert) alert = res.alert;
    }

    const passed = Boolean(alert && alert.kind === 'usb_handshake_flap');
    const nowIso = new Date().toISOString();
    if (alert) {
      pushAlert({
        ...alert,
        summary: `[Drill Verified] ${alert.summary}`,
      });
    }

    setDrills((prev) => ({
      ...prev,
      power_flap: {
        ...prev.power_flap,
        status: passed ? 'passed' : 'failed',
        detail: passed
          ? `Flagged ${maxFlips} rapid VBUS charging transitions in 3.6s as USB enumeration probing.`
          : 'Simulated charging-state oscillation did not trigger alert.',
        metricsLabel: `${maxFlips} flips / 3.6s window`,
        ranAtIso: nowIso,
      },
    }));

    return passed;
  }, [pushAlert]);

  // Live Verification Drill 3: Real HTTP 423 server-lock enforcement probe
  const runServerLockEnforcementDrill = useCallback(async () => {
    const nowIso = new Date().toISOString();
    setDrills((prev) => ({
      ...prev,
      server_lock: {
        ...prev.server_lock,
        status: 'running',
        detail:
          'Engaging Charge-Safe Lock and verifying server rejects a protected economy probe...',
      },
    }));

    const wasAlreadyLocked = chargeSafeState.locked;

    try {
      // Ensure an authenticated session exists (guest session bootstrap if needed)
      let sessionReady = hasServerSession;
      if (!sessionReady) {
        const guestRes = await fetch('/api/auth/player-session', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ displayName: 'USB Shield Verifier' }),
          signal:
            typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
              ? AbortSignal.timeout(15_000)
              : undefined,
        });
        sessionReady = guestRes.ok;
      }

      if (!sessionReady) {
        setDrills((prev) => ({
          ...prev,
          server_lock: {
            ...prev.server_lock,
            status: 'failed',
            detail: 'Could not establish a server session to verify HTTP 423 enforcement.',
            metricsLabel: 'Offline / no server session',
            ranAtIso: nowIso,
          },
        }));
        return false;
      }

      const lockRes = await authorizedFetch('/api/online/security/usb-guard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'lock',
          threatKind: 'manual_lock',
          reason: 'Live in-app verification drill for HTTP 423 server lock enforcement.',
        }),
      });
      const policyFromRes = lockRes.headers.get('Permissions-Policy');
      if (policyFromRes) {
        setServerPolicyHeader(policyFromRes);
      }

      // Probe a protected economy mutation while locked; must be blocked with HTTP 423
      const probeRes = await authorizedFetch('/api/online/economy/transact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey: `usb-drill-${Date.now()}`,
          resource: 'wood',
          direction: 'debit',
          amountWire: '1',
          reason: 'MARKET_TRADE',
        }),
      });
      const probeBody = (await probeRes.json().catch(() => ({}))) as { code?: string };

      // Restore previous unlock state if the user was not locked before the drill
      if (!wasAlreadyLocked) {
        const restoreRes = await authorizedFetch('/api/online/security/usb-guard', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'unlock',
            reason: 'Restored unlocked state after passing live verification drill.',
          }),
        });
        const restoreData = (await restoreRes.json().catch(() => ({}))) as {
          chargeSafeState?: CommanderChargeSafeState;
        };
        if (restoreData.chargeSafeState) {
          setChargeSafeState(restoreData.chargeSafeState);
        }
      }

      const passed = probeRes.status === 423 && probeBody.code === 'CHARGE_SAFE_LOCKED';
      setDrills((prev) => ({
        ...prev,
        server_lock: {
          ...prev.server_lock,
          status: passed ? 'passed' : 'failed',
          detail: passed
            ? 'Server blocked the protected economy probe with HTTP 423 (CHARGE_SAFE_LOCKED) and restored prior lock state.'
            : `Unexpected server response: HTTP ${probeRes.status} (${probeBody.code ?? 'no code'}).`,
          metricsLabel: `HTTP ${probeRes.status} · ${probeBody.code ?? 'NONE'}`,
          ranAtIso: new Date().toISOString(),
        },
      }));
      return passed;
    } catch (err) {
      setDrills((prev) => ({
        ...prev,
        server_lock: {
          ...prev.server_lock,
          status: 'failed',
          detail:
            err instanceof Error
              ? `Verification probe could not reach backend: ${err.message}`
              : 'Verification probe failed.',
          metricsLabel: 'Network error',
          ranAtIso: new Date().toISOString(),
        },
      }));
      return false;
    }
  }, [authorizedFetch, chargeSafeState.locked, hasServerSession]);

  const runAllDrills = useCallback(async () => {
    runBadUsbBurstDrill();
    runPowerFlapDrill();
    await runServerLockEnforcementDrill();
  }, [runBadUsbBurstDrill, runPowerFlapDrill, runServerLockEnforcementDrill]);

  return {
    chargeSafeState,
    autoLockEnabled,
    setAutoLockEnabled,
    alerts,
    clearAlerts: () => setAlerts([]),
    serverPolicyHeader,
    hardwareProbe,
    batteryTelemetry,
    isSyncing,
    lastError,
    drills,
    enableChargeSafeLock,
    unlockChargeSafeLock,
    triggerEmergencyRevoke,
    runBadUsbBurstDrill,
    runPowerFlapDrill,
    runServerLockEnforcementDrill,
    runAllDrills,
    refreshStatus: () => {
      setHardwareProbe(inspectBrowserUsbIsolation());
      void syncGuardStateFromServer();
    },
  };
}
