/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_STARTER_APPEARANCE,
  INITIAL_STARTER_HEROES,
  INITIAL_STARTER_RESOURCES,
  INITIAL_STARTER_TROOPS,
} from '../game/initialData';
import {
  deserializePrimaryRealmSave,
  serializePrimaryRealmSave,
  shouldApplyRemoteSave,
} from './usePersistentRealmSave';

test('serializePrimaryRealmSave & deserializePrimaryRealmSave round-trip BigInts accurately', () => {
  const wire = serializePrimaryRealmSave({
    castleLevel: 12,
    cultivationRealmIndex: 3,
    allianceTag: 'APEX',
    playerExp: 12_345_678n,
    clanCoins: 9_876n,
    resources: {
      ...INITIAL_STARTER_RESOURCES,
      wood: 1_234_567_890_123n,
      diamond: 99_999n,
    },
    troops: {
      ...INITIAL_STARTER_TROOPS,
      shieldbearer: 5_000_000_000n,
    },
    playerAppearance: {
      ...INITIAL_STARTER_APPEARANCE,
      name: 'Commander Alpha',
      clanTag: 'APEX',
    },
    heroes: INITIAL_STARTER_HEROES,
    savedAtIso: '2026-12-27T00:00:00.000Z',
  });

  const hydrated = deserializePrimaryRealmSave(wire);
  assert.ok(hydrated);
  assert.equal(hydrated.castleLevel, 12);
  assert.equal(hydrated.cultivationRealmIndex, 3);
  assert.equal(hydrated.allianceTag, 'APEX');
  assert.equal(hydrated.playerExp, 12_345_678n);
  assert.equal(hydrated.clanCoins, 9_876n);
  assert.equal(hydrated.resources.wood, 1_234_567_890_123n);
  assert.equal(hydrated.resources.diamond, 99_999n);
  assert.equal(hydrated.troops.shieldbearer, 5_000_000_000n);
  assert.equal(hydrated.heroes[0]?.power, INITIAL_STARTER_HEROES[0].power);
});

test('deserializePrimaryRealmSave rejects malformed payloads and shouldApplyRemoteSave never regresses', () => {
  assert.equal(deserializePrimaryRealmSave('not-json'), null);
  assert.equal(deserializePrimaryRealmSave('{"castleLevel": 5}'), null);

  assert.equal(shouldApplyRemoteSave({ localCastleLevel: 0, remoteCastleLevel: 1 }), true);
  assert.equal(shouldApplyRemoteSave({ localCastleLevel: 5, remoteCastleLevel: 3 }), false);
  assert.equal(shouldApplyRemoteSave({ localCastleLevel: 5, remoteCastleLevel: 5 }), false);
});
