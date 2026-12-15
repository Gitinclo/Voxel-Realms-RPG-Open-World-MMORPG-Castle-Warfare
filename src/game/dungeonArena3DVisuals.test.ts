/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { createDungeonArena3DVisualsRig } from './dungeonArena3DVisuals';
import { CANONICAL_BIOME_DUNGEONS, PVP_ARENA_LANDMARK } from './dungeonArenaSystem';

test('Dungeon & PvP Arena 3D visuals rig constructs composite grounded landmarks and disposes cleanly', () => {
  const rig = createDungeonArena3DVisualsRig({
    groundHeightAt: (x, z) => (x + z) * 0.01,
  });

  assert.equal(rig.portalGroups.size, CANONICAL_BIOME_DUNGEONS.length);
  assert.equal(rig.interactables.length, CANONICAL_BIOME_DUNGEONS.length + 1);

  for (const dungeon of CANONICAL_BIOME_DUNGEONS) {
    const portal = rig.portalGroups.get(dungeon.id);
    assert.ok(portal, `Missing 3D portal for ${dungeon.id}`);
    assert.equal(portal.name, `DungeonPortal_${dungeon.id}`);
    assert.ok(portal.children.length >= 7, 'Composite dungeon portal must have >= 7 parts');
    assert.ok(Math.abs(portal.position.y - (dungeon.x + dungeon.z) * 0.01) < 1e-6);
  }

  assert.equal(rig.arenaGroup.name, `PvpArenaRing_${PVP_ARENA_LANDMARK.id}`);
  assert.ok(rig.arenaGroup.children.length >= 10, 'Composite PvP Arena must have >= 10 parts');

  // Verify zero-throw update tick and clean disposal
  rig.update(0.016, 1.25);
  rig.update(0.032, 2.5);
  rig.dispose();
  assert.equal(rig.rootGroup.children.length, 0);
  assert.equal(rig.interactables.length, 0);
});
