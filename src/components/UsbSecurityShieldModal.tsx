/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  CheckCircle2,
  Lock,
  Play,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  X,
} from 'lucide-react';
import {
  CommanderChargeSafeState,
  HardwareIsolationProbeResult,
  USB_HARDWARE_DEFENSE_CHECKLIST,
  UsbGuardAlert,
} from '../game/usbJuiceJackGuard';
import type {
  BatteryTelemetryState,
  UsbVerificationDrillResult,
} from '../hooks/useUsbJuiceJackGuard';

type ShieldTab = 'status' | 'verify' | 'checklist';

interface UsbSecurityShieldModalProps {
  chargeSafeState: CommanderChargeSafeState;
  autoLockEnabled: boolean;
  onToggleAutoLock: (next: boolean) => void;
  alerts: UsbGuardAlert[];
  onClearAlerts: () => void;
  serverPolicyHeader: string;
  hardwareProbe: HardwareIsolationProbeResult;
  batteryTelemetry: BatteryTelemetryState;
  isSyncing: boolean;
  lastError: string | null;
  drills: Record<UsbVerificationDrillResult['id'], UsbVerificationDrillResult>;
  onEnableLock: () => Promise<unknown>;
  onUnlock: () => Promise<unknown>;
  onEmergencyRevoke: () => Promise<unknown>;
  onRunBadUsbDrill: () => boolean;
  onRunPowerFlapDrill: () => boolean;
  onRunServerLockDrill: () => Promise<boolean>;
  onRunAllDrills: () => Promise<void>;
  onRefresh: () => void;
  onClose: () => void;
}

export const UsbSecurityShieldModal: React.FC<UsbSecurityShieldModalProps> = ({
  chargeSafeState,
  autoLockEnabled,
  onToggleAutoLock,
  alerts,
  onClearAlerts,
  serverPolicyHeader,
  hardwareProbe,
  batteryTelemetry,
  isSyncing,
  lastError,
  drills,
  onEnableLock,
  onUnlock,
  onEmergencyRevoke,
  onRunBadUsbDrill,
  onRunPowerFlapDrill,
  onRunServerLockDrill,
  onRunAllDrills,
  onRefresh,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<ShieldTab>('status');
  const [confirmRevoke, setConfirmRevoke] = useState<boolean>(false);

  const isLocked = chargeSafeState.locked;
  const drillList = [drills.badusb_burst, drills.power_flap, drills.server_lock];
  const passedDrillCount = drillList.filter((d) => d.status === 'passed').length;

  const hardwareRows = [
    {
      name: 'WebUSB Device Bridge',
      token: 'usb=()',
      isolated: hardwareProbe.webUsbBlockedOrAbsent,
    },
    {
      name: 'WebHID Keyboard / Peripheral Bridge',
      token: 'hid=()',
      isolated: hardwareProbe.webHidBlockedOrAbsent,
    },
    {
      name: 'WebSerial Port Access',
      token: 'serial=()',
      isolated: hardwareProbe.webSerialBlockedOrAbsent,
    },
    {
      name: 'WebBluetooth Interface',
      token: 'bluetooth=()',
      isolated: hardwareProbe.webBluetoothBlockedOrAbsent,
    },
  ];

  return (
    <div
      data-testid="usb-security-shield-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="usb-shield-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-slate-950/95 border border-white/10 shadow-2xl text-slate-100 overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-white/10">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              {isLocked ? (
                <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
              ) : (
                <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
              )}
              <h2
                id="usb-shield-heading"
                className="text-lg font-semibold tracking-tight text-white"
              >
                USB &amp; Charge-Safe Defense Shield
              </h2>
            </div>
            <p className="mt-1 text-sm text-slate-400">
              Protects your Voxel Realms RPG session from compromised public USB chargers, rigged
              keystroke-injection cables, and unauthorized account actions.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isSyncing}
              className="min-h-[40px] px-3 py-2 rounded-lg border border-white/10 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close USB Security Shield"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-white/10 bg-slate-900 hover:bg-slate-800 text-slate-300 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Segmented Tab Controls */}
        <div className="px-6 pt-4 pb-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-white/10">
            <button
              type="button"
              data-testid="usb-tab-status"
              onClick={() => setActiveTab('status')}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'status'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Shield Status
            </button>
            <button
              type="button"
              data-testid="usb-tab-verify"
              onClick={() => setActiveTab('verify')}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'verify'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Live Verification ({passedDrillCount}/3)
            </button>
            <button
              type="button"
              data-testid="usb-tab-checklist"
              onClick={() => setActiveTab('checklist')}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'checklist'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Hardware Prevention
            </button>
          </div>

          <div className="text-xs text-slate-400 flex items-center gap-2 font-mono tabular-nums">
            <span className={isLocked ? 'text-amber-300 font-semibold' : 'text-emerald-300'}>
              {isLocked ? 'Charge-Safe Locked' : 'Protection Active'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{chargeSafeState.anomalyCount} recorded anomalies</span>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {lastError && (
            <div
              role="alert"
              className="px-4 py-3 rounded-xl bg-rose-950/60 border border-rose-500/30 text-sm text-rose-200"
            >
              {lastError}
            </div>
          )}

          {activeTab === 'status' && (
            <>
              {/* Primary Action Row: Charge-Safe Lockdown */}
              <section className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-white">
                      Server-Enforced Charge-Safe Lockdown
                    </h3>
                    <p className="text-sm text-slate-400 max-w-xl">
                      {isLocked
                        ? `High-value economy trades, castle upgrades, troop purchases, VIP actions, and account exports are currently frozen on the server.${chargeSafeState.reason ? ` Reason: ${chargeSafeState.reason}` : ''}`
                        : 'When plugging into a public charger or shared workstation, enable Charge-Safe Lock to freeze economy, VIP, and account export actions on the server.'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    {isLocked ? (
                      <button
                        type="button"
                        data-testid="usb-unlock-btn"
                        onClick={() => void onUnlock()}
                        disabled={isSyncing}
                        className="min-h-[44px] px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-50"
                      >
                        <Unlock className="w-4 h-4" />
                        <span>Unlock Session</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-testid="usb-lock-btn"
                        onClick={() => void onEnableLock()}
                        disabled={isSyncing}
                        className="min-h-[44px] px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-50"
                      >
                        <Lock className="w-4 h-4" />
                        <span>Enable Charge-Safe Lock</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Auto-Lock & Emergency Revoke Controls */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-slate-900/70 border border-white/10 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-sm font-medium text-white">
                        Automatic Lock on Rigged-Cable Detection
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Automatically engages Charge-Safe Lock if superhuman keystroke injection or
                        rapid USB charging-state flapping is detected. Normal WASD gameplay holds
                        are ignored.
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="usb-autolock-toggle"
                      onClick={() => onToggleAutoLock(!autoLockEnabled)}
                      className={`self-start min-h-[40px] px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        autoLockEnabled
                          ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200 hover:bg-emerald-900/60'
                          : 'bg-slate-800 border-white/10 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {autoLockEnabled ? 'Auto-Lock Enabled' : 'Auto-Lock Disabled'}
                    </button>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-900/70 border border-white/10 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-sm font-medium text-white">
                        Emergency Session Revocation
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        If a public kiosk prompted you to trust a device or behaved suspiciously,
                        revoke your server session cookie immediately and lock the account.
                      </p>
                    </div>

                    {!confirmRevoke ? (
                      <button
                        type="button"
                        data-testid="usb-revoke-arm-btn"
                        onClick={() => setConfirmRevoke(true)}
                        className="self-start min-h-[40px] px-3.5 py-2 rounded-lg border border-rose-500/40 bg-rose-950/50 hover:bg-rose-900/60 text-rose-200 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Revoke Session Now
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          data-testid="usb-revoke-confirm-btn"
                          onClick={() => {
                            setConfirmRevoke(false);
                            void onEmergencyRevoke();
                          }}
                          disabled={isSyncing}
                          className="min-h-[40px] px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Confirm Revoke
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRevoke(false)}
                          className="min-h-[40px] px-3 py-2 rounded-lg border border-white/10 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </section>

              {/* Browser Hardware Isolation & Power Telemetry */}
              <section className="space-y-3 pt-2 border-t border-white/10">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-white">
                    Browser Hardware-Bridge Isolation
                  </h3>
                  <span className="text-xs font-mono text-slate-400">
                    Policy: {serverPolicyHeader}
                  </span>
                </div>

                <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-slate-900/50">
                  {hardwareRows.map((row) => (
                    <div
                      key={row.token}
                      className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="text-slate-200 font-medium">{row.name}</div>
                        <div className="text-xs font-mono text-slate-500">{row.token}</div>
                      </div>
                      <span
                        className={`text-xs font-medium whitespace-nowrap ${
                          row.isolated ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {row.isolated ? 'Blocked by policy' : 'Header enforced'}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                    <div className="min-w-0">
                      <div className="text-slate-200 font-medium">
                        Battery &amp; Charging Handshake Monitor
                      </div>
                      <div className="text-xs text-slate-400">
                        {batteryTelemetry.supported
                          ? `${batteryTelemetry.charging ? 'Plugged in (charging)' : 'Running on battery'} · ${batteryTelemetry.levelPct ?? '--'}% · ${batteryTelemetry.flipsInLast15s} flips in 15s`
                          : 'This browser restricts battery telemetry for privacy (keystroke & server guards remain active).'}
                      </div>
                    </div>
                    <span className="text-xs font-mono text-slate-300 tabular-nums whitespace-nowrap">
                      {batteryTelemetry.supported ? 'Live' : 'Restricted by browser'}
                    </span>
                  </div>
                </div>
              </section>

              {/* Recent Guard Events */}
              <section className="space-y-3 pt-2 border-t border-white/10">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">Recent Guard Activity</h3>
                  {alerts.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearAlerts}
                      className="text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                    >
                      Clear Log
                    </button>
                  )}
                </div>

                {alerts.length === 0 ? (
                  <p className="text-sm text-slate-400 py-3">
                    No rigged-cable keystroke bursts or USB handshake anomalies detected in this
                    session.
                  </p>
                ) : (
                  <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-slate-900/50">
                    {alerts.map((alert) => (
                      <div key={alert.id} className="px-4 py-3 space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono text-amber-300 uppercase">
                            {alert.severity} · {alert.kind}
                          </span>
                          <span className="font-mono text-slate-500 tabular-nums">
                            {new Date(alert.detectedAtMs).toLocaleTimeString()}
                          </span>
                        </div>
                        <p className="text-sm text-slate-200">{alert.summary}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}

          {activeTab === 'verify' && (
            <section className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Live In-App Defense Verification Suite
                  </h3>
                  <p className="mt-1 text-sm text-slate-400">
                    Safely simulate juice-jacking symptoms inside Voxel Realms RPG to prove that
                    detection and server-side Charge-Safe Lock enforcement work end-to-end.
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="usb-run-all-drills-btn"
                  onClick={() => void onRunAllDrills()}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Play className="w-4 h-4" />
                  <span>Run All Checks</span>
                </button>
              </div>

              <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-slate-900/50">
                {drillList.map((drill) => {
                  const handleRun = () => {
                    if (drill.id === 'badusb_burst') {
                      onRunBadUsbDrill();
                    } else if (drill.id === 'power_flap') {
                      onRunPowerFlapDrill();
                    } else {
                      void onRunServerLockDrill();
                    }
                  };
                  const statusLabel =
                    drill.status === 'passed'
                      ? 'Verified Pass'
                      : drill.status === 'failed'
                        ? 'Check Failed'
                        : drill.status === 'running'
                          ? 'Running...'
                          : 'Ready';
                  const statusColor =
                    drill.status === 'passed'
                      ? 'text-emerald-300'
                      : drill.status === 'failed'
                        ? 'text-rose-300'
                        : drill.status === 'running'
                          ? 'text-amber-300'
                          : 'text-slate-400';

                  return (
                    <div
                      key={drill.id}
                      data-testid={`usb-drill-${drill.id}`}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          {drill.status === 'passed' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          ) : (
                            <Shield className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span className="text-sm font-semibold text-white">{drill.label}</span>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">{drill.detail}</p>
                        <div className="text-xs font-mono text-slate-400 tabular-nums flex items-center gap-2">
                          <span className={statusColor}>{statusLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{drill.metricsLabel}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        data-testid={`usb-run-${drill.id}-btn`}
                        onClick={handleRun}
                        disabled={drill.status === 'running'}
                        className="min-h-[40px] px-3.5 py-2 rounded-lg border border-white/10 bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                      >
                        Run Check
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {activeTab === 'checklist' && (
            <section className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Physical &amp; Device-Level Juice-Jacking Prevention
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  Web and game software can isolate browser hardware APIs and lock your account, but
                  physical cable and operating-system hygiene closes the hardware layer completely.
                </p>
              </div>

              <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-slate-900/50">
                {USB_HARDWARE_DEFENSE_CHECKLIST.map((item, idx) => (
                  <div key={item.id} className="p-4 space-y-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <h4 className="text-sm font-semibold text-white">
                        0{idx + 1}. {item.title}
                      </h4>
                      <span className="text-xs text-slate-400 whitespace-nowrap">{item.layer}</span>
                    </div>
                    <p className="text-sm text-slate-400 leading-relaxed">{item.guidance}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
