/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  USB_HARDWARE_PERMISSIONS_POLICY,
  UsbKeystrokeBurstMonitor,
  UsbPowerFlapMonitor,
  applyChargeSafeAction,
  createDefaultChargeSafeState,
  createSimulatedBadUsbBurstSamples,
  createSimulatedUsbFlapTransitions,
  inspectBrowserUsbIsolation,
} from './usbJuiceJackGuard';

test('UsbKeystrokeBurstMonitor ignores normal WASD gameplay key holds and normal human typing', () => {
  const monitor = new UsbKeystrokeBurstMonitor({ cooldownMs: 0 });
  const base = 10_000;

  // Held-down movement key repeat events must never trigger false positives
  for (let i = 0; i < 20; i += 1) {
    const res = monitor.recordKeystroke({
      key: 'w',
      timestampMs: base + i * 16,
      isTrusted: true,
      repeat: true,
    });
    assert.equal(res.threatDetected, false);
    assert.equal(res.alert, null);
  }

  // Normal human chat typing (~110ms per keystroke)
  const chat = 'hello alliance ready for rally';
  for (let i = 0; i < chat.length; i += 1) {
    const res = monitor.recordKeystroke({
      key: chat[i],
      timestampMs: base + 5_000 + i * 115,
      isTrusted: true,
      repeat: false,
    });
    assert.equal(res.threatDetected, false);
  }
});

test('UsbKeystrokeBurstMonitor detects simulated BadUSB rigged-cable command payload burst', () => {
  const monitor = new UsbKeystrokeBurstMonitor({ cooldownMs: 0 });
  const samples = createSimulatedBadUsbBurstSamples(20_000);
  let detectedKind: string | null = null;
  let shouldLock = false;

  for (const s of samples) {
    const evalRes = monitor.recordKeystroke(s);
    if (evalRes.alert && !detectedKind) {
      detectedKind = evalRes.alert.kind;
      shouldLock = evalRes.shouldAutoLock;
    }
  }

  assert.ok(
    detectedKind === 'command_payload_detected' || detectedKind === 'badusb_keystroke_burst',
    `Expected BadUSB or command payload alert, got ${detectedKind}`
  );
  assert.equal(shouldLock, true);
});

test('UsbKeystrokeBurstMonitor detects rapid untrusted synthetic keyboard bursts', () => {
  const monitor = new UsbKeystrokeBurstMonitor({ cooldownMs: 0 });
  const keys = ['a', 'b', 'c', 'd', 'e', 'f'];
  let detectedKind: string | null = null;

  keys.forEach((key, idx) => {
    const res = monitor.recordKeystroke({
      key,
      timestampMs: 30_000 + idx * 40,
      isTrusted: false,
      repeat: false,
    });
    if (res.alert) {
      detectedKind = res.alert.kind;
    }
  });

  assert.equal(detectedKind, 'synthetic_input_injection');
});

test('UsbPowerFlapMonitor flags rapid VBUS charging-state oscillation while ignoring normal plugs', () => {
  const monitor = new UsbPowerFlapMonitor({ flapWindowMs: 15_000, flapThreshold: 4 });

  // Normal single plug-in + duplicate events should not trigger
  assert.equal(
    monitor.recordTransition({ charging: true, level: 0.5, timestampMs: 1_000 }).flapDetected,
    false
  );
  assert.equal(
    monitor.recordTransition({ charging: true, level: 0.51, timestampMs: 2_000 }).flapDetected,
    false
  );

  // Rapid simulated USB enumeration handshake flapping
  monitor.reset();
  const transitions = createSimulatedUsbFlapTransitions(50_000);
  let detected = false;
  for (const t of transitions) {
    const res = monitor.recordTransition(t);
    if (res.flapDetected && res.alert?.kind === 'usb_handshake_flap') {
      detected = true;
    }
  }
  assert.equal(detected, true);
});

test('inspectBrowserUsbIsolation verifies blocked WebUSB/WebHID/WebSerial/WebBluetooth policy', () => {
  const blockedFeatures = new Set(['usb', 'hid', 'serial', 'bluetooth']);
  const probe = inspectBrowserUsbIsolation({
    documentRef: {
      permissionsPolicy: {
        allowsFeature: (feature: string) => !blockedFeatures.has(feature),
      },
    },
    navigatorRef: {
      usb: {},
      hid: {},
      serial: {},
      bluetooth: {},
    },
  });

  assert.equal(probe.allHardwareBridgesIsolated, true);
  assert.equal(probe.policyHeaderExpected, USB_HARDWARE_PERMISSIONS_POLICY);
});

test('applyChargeSafeAction enforces state transitions and sanitizes control characters', () => {
  const initial = createDefaultChargeSafeState('2026-12-12T00:00:00.000Z');
  assert.equal(initial.locked, false);

  const locked = applyChargeSafeAction({
    current: initial,
    action: 'report_anomaly',
    threatKind: 'badusb_keystroke_burst',
    reason: 'Rigged cable burst\r\nInjected header',
    nowIso: '2026-12-12T00:01:00.000Z',
  });
  assert.equal(locked.locked, true);
  assert.equal(locked.anomalyCount, 1);
  assert.equal(locked.reason, 'Rigged cable burst Injected header');

  const unlocked = applyChargeSafeAction({
    current: locked,
    action: 'unlock',
    nowIso: '2026-12-12T00:02:00.000Z',
  });
  assert.equal(unlocked.locked, false);
  assert.equal(unlocked.reason, null);
  assert.equal(unlocked.anomalyCount, 1);
});
