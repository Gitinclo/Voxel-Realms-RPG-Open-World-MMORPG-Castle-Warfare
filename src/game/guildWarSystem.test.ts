/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BEACON_CAPTURE_COOLDOWN_MS,
  MAX_TACTICAL_PINGS,
  appendTacticalPing,
  applySpiritBeaconCapture,
  createInitialGuildWarState,
  recordGuildWarRallyOutcome,
  resolveGuildWarRallyEncounter,
  sanitizeTacticalNote,
  sortGuildWarStandings,
} from './guildWarSystem';

test('createInitialGuildWarState initializes 4 Spirit Beacons and ranked alliance standings', () => {
  const state = createInitialGuildWarState('2026-12-14T12:00:00.000Z');
  assert.equal(state.beacons.length, 4);
  const ranked = sortGuildWarStandings(state.standings);
  assert.equal(ranked[0].allianceTag, 'DAO');
  assert.equal(ranked[0].beaconsControlled, 2);
});

test('applySpiritBeaconCapture transfers ownership, updates war score, and enforces cooldown', () => {
  const state = createInitialGuildWarState('2026-12-14T12:00:00.000Z');
  const nowMs = Date.parse('2026-12-14T12:05:00.000Z');

  const first = applySpiritBeaconCapture({
    state,
    beaconId: 'beacon-north-spire',
    commanderId: 'cmd-1',
    commanderName: 'Commander Aria',
    allianceTag: 'SOL',
    nowMs,
  });
  assert.equal(first.ok, true);
  if (!first.ok) return;
  assert.equal(first.beacon.ownerAllianceTag, 'SOL');
  assert.equal(state.standings.SOL.beaconsControlled, 2);
  assert.equal(state.standings.DAO.beaconsControlled, 1);
  assert.ok(first.rewardWood > 0n);

  // Immediate retry during 15s cooldown is rejected with 429
  const second = applySpiritBeaconCapture({
    state,
    beaconId: 'beacon-north-spire',
    commanderId: 'cmd-2',
    commanderName: 'Rival',
    allianceTag: 'VALOR',
    nowMs: nowMs + 3_000,
  });
  assert.equal(second.ok, false);
  if (second.ok) return;
  assert.equal(second.status, 429);

  // Retry after cooldown succeeds
  const third = applySpiritBeaconCapture({
    state,
    beaconId: 'beacon-north-spire',
    commanderId: 'cmd-2',
    commanderName: 'Rival',
    allianceTag: 'VALOR',
    nowMs: nowMs + BEACON_CAPTURE_COOLDOWN_MS + 100,
  });
  assert.equal(third.ok, true);
});

test('resolveGuildWarRallyEncounter computes deterministic fixed-point victory, loot, and war standings', () => {
  const state = createInitialGuildWarState('2026-12-14T12:00:00.000Z');
  const rally = resolveGuildWarRallyEncounter({
    rallyId: 'rally-test-1',
    sector: 'B2',
    targetId: 'boss-obsidian-colossus',
    targetName: 'Obsidian Siege Colossus',
    targetLevel: 40,
    isWorldBoss: true,
    isRallyMode: true,
    weather: 'clear',
    castleLevel: 20,
    heroAttackBonusPct: 60,
    heroDefenseBonusPct: 50,
    vipRallyBonusPct: 10,
    shieldbearersCommitted: 5000n,
    shootersCommitted: 5000n,
    bombersCommitted: 5000n,
    leaderCommanderId: 'cmd-1',
    leaderCommanderName: 'Commander Aria',
    allianceTag: 'SOL',
    nowIso: '2026-12-14T12:10:00.000Z',
  });

  assert.equal(rally.victory, true);
  assert.ok(BigInt(rally.lootWoodWire) > 0n);
  assert.ok(BigInt(rally.lootDiamondsWire) > 0n);
  assert.equal(rally.warScoreDelta, 265);

  const prevScore = state.standings.SOL.warScore;
  recordGuildWarRallyOutcome(state, rally);
  assert.equal(state.standings.SOL.warScore, prevScore + 265);
  assert.equal(state.recentRallies.length, 1);
});

test('appendTacticalPing bounds rolling history and sanitizeTacticalNote strips control chars', () => {
  const state = createInitialGuildWarState('2026-12-14T12:00:00.000Z');
  assert.equal(sanitizeTacticalNote('  Focus\n\tNorth\x00Spire!  '), 'Focus North Spire!');

  for (let i = 0; i < MAX_TACTICAL_PINGS + 10; i += 1) {
    appendTacticalPing(state, {
      id: `ping-${i}`,
      sector: 'B2',
      kind: 'ASSAULT',
      x: i,
      z: -i,
      commanderId: 'cmd-1',
      commanderName: 'Aria',
      allianceTag: 'SOL',
      note: `Ping ${i}`,
      createdAtIso: '2026-12-14T12:00:00.000Z',
    });
  }
  assert.equal(state.tacticalPings.length, MAX_TACTICAL_PINGS);
  assert.equal(state.tacticalPings[0].id, `ping-${MAX_TACTICAL_PINGS + 9}`);
});
