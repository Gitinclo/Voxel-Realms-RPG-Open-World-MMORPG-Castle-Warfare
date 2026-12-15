/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CANONICAL_BIOME_DUNGEONS,
  PVP_ARENA_LANDMARK,
  applyAllianceDiplomacyTreaty,
  buildSeasonalTournamentSnapshot,
  classifyArenaDivision,
  computeFixedPointEloDelta,
  createInitialDungeonArenaState,
  getDungeonById,
  resolveBiomeDungeonRaid,
  resolvePvpArenaDuel,
  sortArenaLadder,
} from './dungeonArenaSystem';
import { createInitialGuildWarState } from './guildWarSystem';

test('Canonical Biome Dungeons and PvP Arena landmark are bounded and distinct', () => {
  assert.equal(CANONICAL_BIOME_DUNGEONS.length, 3);
  const ids = new Set(CANONICAL_BIOME_DUNGEONS.map((d) => d.id));
  assert.equal(ids.size, 3);
  assert.equal(PVP_ARENA_LANDMARK.id, 'arena-sovereign-coliseum');
  assert.ok(getDungeonById('dungeon-frostfang-vault') !== null);
  assert.equal(getDungeonById('missing-dungeon'), null);
});

test('resolveBiomeDungeonRaid scales deterministically with co-op party synergy and weather', () => {
  const dungeon = CANONICAL_BIOME_DUNGEONS[0]; // Frostfang Vault (snow favored)
  const soloRun = resolveBiomeDungeonRaid({
    raidId: 'raid-solo-1',
    dungeon,
    partySize: 1,
    weather: 'clear',
    castleLevel: 12,
    heroAttackBonusPct: 40,
    shieldbearersCommitted: 3000n,
    shootersCommitted: 3000n,
    bombersCommitted: 3000n,
    commanderId: 'cmdr-1',
    commanderName: 'Lyra',
    allianceTag: 'SOL',
    nowIso: '2026-12-14T10:00:00.000Z',
  });
  const coopRun = resolveBiomeDungeonRaid({
    raidId: 'raid-coop-4',
    dungeon,
    partySize: 4,
    weather: 'snow',
    castleLevel: 12,
    heroAttackBonusPct: 40,
    shieldbearersCommitted: 3000n,
    shootersCommitted: 3000n,
    bombersCommitted: 3000n,
    commanderId: 'cmdr-1',
    commanderName: 'Lyra',
    allianceTag: 'SOL',
    nowIso: '2026-12-14T10:00:00.000Z',
  });

  assert.equal(coopRun.partySynergyBps, 13_500);
  assert.ok(BigInt(coopRun.attackerPowerWire) > BigInt(soloRun.attackerPowerWire));
  assert.equal(coopRun.victory, true);
  assert.equal(coopRun.phasesCleared, dungeon.phases.length);
  assert.ok(BigInt(coopRun.lootDiamondsWire) > BigInt(soloRun.lootDiamondsWire));
});

test('computeFixedPointEloDelta and resolvePvpArenaDuel update Elo, streaks, and divisions', () => {
  const upsetWin = computeFixedPointEloDelta({
    playerElo: 1200,
    opponentElo: 1600,
    victory: true,
    mode: 'duel_1v1',
  });
  const expectedWin = computeFixedPointEloDelta({
    playerElo: 1600,
    opponentElo: 1200,
    victory: true,
    mode: 'duel_1v1',
  });
  assert.ok(upsetWin > expectedWin);
  assert.equal(classifyArenaDivision(2250), 'Sovereign');
  assert.equal(classifyArenaDivision(1200), 'Silver');

  const { match, updatedEntry } = resolvePvpArenaDuel({
    matchId: 'duel-1',
    mode: 'skirmish_3v3',
    opponentTier: 'vanguard',
    commanderId: 'cmdr-arena',
    commanderName: 'Aria',
    allianceTag: 'SOL',
    castleLevel: 18,
    heroAttackBonusPct: 80,
    troopsCommitted: 15_000n,
    nowIso: '2026-12-14T10:05:00.000Z',
  });

  assert.equal(match.victory, true);
  assert.ok(match.eloDelta > 0);
  assert.equal(updatedEntry.wins, 1);
  assert.equal(updatedEntry.winStreak, 1);
  assert.ok(BigInt(match.rewardDiamondsWire) > 0n);

  const state = createInitialDungeonArenaState('2026-12-14T10:00:00.000Z');
  state.arenaLadder[updatedEntry.commanderId] = updatedEntry;
  const sorted = sortArenaLadder(state.arenaLadder);
  assert.ok(sorted[0].elo >= sorted[1].elo);
});

test('applyAllianceDiplomacyTreaty enforces self-treaty rejection, cooldown, and bracket generation', () => {
  const arenaState = createInitialDungeonArenaState('2026-12-14T10:00:00.000Z');
  const guildWar = createInitialGuildWarState('2026-12-14T10:00:00.000Z');
  const nowMs = Date.parse('2026-12-14T10:10:00.000Z');

  const selfTreaty = applyAllianceDiplomacyTreaty({
    state: arenaState,
    treatyId: 't-self',
    actorAllianceTag: 'SOL',
    targetAllianceTag: 'sol',
    kind: 'NON_AGGRESSION',
    commanderId: 'c1',
    commanderName: 'Lyra',
    nowMs,
  });
  assert.equal(selfTreaty.ok, false);
  if (!selfTreaty.ok) assert.equal(selfTreaty.status, 400);

  const warDecl = applyAllianceDiplomacyTreaty({
    state: arenaState,
    treatyId: 't-war-1',
    actorAllianceTag: 'SOL',
    targetAllianceTag: 'VALOR',
    kind: 'WAR_DECLARATION',
    commanderId: 'c1',
    commanderName: 'Lyra',
    nowMs,
  });
  assert.equal(warDecl.ok, true);
  if (warDecl.ok) {
    assert.equal(warDecl.treaty.warScoreModifierBps, 2000);
  }

  const cooldownHit = applyAllianceDiplomacyTreaty({
    state: arenaState,
    treatyId: 't-war-2',
    actorAllianceTag: 'SOL',
    targetAllianceTag: 'DAO',
    kind: 'CEASEFIRE',
    commanderId: 'c1',
    commanderName: 'Lyra',
    nowMs: nowMs + 2000,
  });
  assert.equal(cooldownHit.ok, false);
  if (!cooldownHit.ok) assert.equal(cooldownHit.status, 429);

  const tournament = buildSeasonalTournamentSnapshot({
    standings: guildWar.standings,
    arenaState,
  });
  assert.equal(tournament.matchups.length, 3);
  assert.ok(tournament.activeTreaties.some((t) => t.id === 't-war-1'));
});
