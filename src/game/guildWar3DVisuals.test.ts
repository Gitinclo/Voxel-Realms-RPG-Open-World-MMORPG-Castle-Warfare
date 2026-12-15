/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCombatAndTacticalVfxRig,
  createSpiritBeaconFieldRig,
  resolveAllianceHexColor,
  resolveTacticalPingHexColor,
} from './guildWar3DVisuals';
import { createInitialGuildWarState } from './guildWarSystem';

test('createSpiritBeaconFieldRig builds 4 composite multi-part beacons and syncs alliance colors cleanly', () => {
  const state = createInitialGuildWarState('2026-12-14T12:00:00.000Z');
  const rig = createSpiritBeaconFieldRig(state.beacons);
  assert.equal(rig.group.children.length, 4);

  // Each beacon is a composite multi-part group (7 meshes)
  for (const child of rig.group.children) {
    assert.ok(child.name.startsWith('SpiritBeacon_'));
    assert.ok(child.children.length >= 7);
  }

  // Flip ownership and sync without allocating new children
  state.beacons[0].ownerAllianceTag = 'SOL';
  rig.sync(state.beacons, 2.5, 0.016);
  assert.equal(rig.group.children.length, 4);

  rig.dispose();
  assert.equal(rig.group.children.length, 0);
});

test('createCombatAndTacticalVfxRig triggers pooled slash/shockwave VFX, target lock, and pings cleanly', () => {
  const rig = createCombatAndTacticalVfxRig();
  rig.triggerSkillVfx({
    kind: 'power',
    x: 4,
    y: 0,
    z: -6,
    facingYaw: 0.5,
    colorHex: 0xf59e0b,
  });
  rig.setTargetLock({ x: 10, z: -12, radius: 1.8, colorHex: 0xef4444 });
  rig.syncTacticalPings(
    [
      {
        id: 'p1',
        sector: 'B2',
        kind: 'BOSS',
        x: 12,
        z: -14,
        commanderId: 'c1',
        commanderName: 'Aria',
        allianceTag: 'SOL',
        note: 'Focus boss',
        createdAtIso: '2026-12-14T12:00:00.000Z',
      },
    ],
    1.2
  );

  // Advance simulation past ring lifetime
  for (let i = 0; i < 40; i += 1) {
    rig.update(0.025, 1.2 + i * 0.025);
  }

  assert.equal(resolveAllianceHexColor('SOL'), 0xf59e0b);
  assert.equal(resolveTacticalPingHexColor('BOSS'), 0xa855f7);

  rig.dispose();
  assert.equal(rig.group.children.length, 0);
});
