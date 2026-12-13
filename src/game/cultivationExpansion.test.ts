/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALCHEMY_REALMS,
  ALL_CULTIVATION_PATH_LIST,
  ALL_PATHS_META,
  CRAFT_LAW_PATH_LIST,
  ECOLOGICAL_REALM_ZONES,
  LAW_REALMS,
  PATH_LAYER_NAMES,
  PUPPET_REALMS,
  QI_REALMS,
  SECRET_REALMS,
  TALISMAN_REALMS,
  advanceLifespanByYears,
  banishHeartDemonInLane,
  buildCultivationDataPackExport,
  computeTrialOutcome,
  consumeLongevityElixir,
  createDaoDebateTrial,
  createFengShuiTrial,
  createHeartDemonTrial,
  createInitialLifespanState,
  createInitialMortalCultivationState,
  createMeridianPuzzle,
  evaluateBreakthroughAttempt,
  evaluateLifespanStatus,
  evaluateSecretRealmExpedition,
  evaluateZonePressure,
  formatLayerTitle,
  formatPathTitle,
  formatRealmTitle,
  getLuoshuLayerMeta,
  getPathsForFilterGroup,
  getRealmsForPath,
  performDaoPurification,
  pulseFengShuiFurnace,
  rotateMeridianTile,
  scoreDaoDebateTrial,
  scoreFengShuiTrial,
  scoreHeartDemonTrial,
  scoreMeridianPuzzle,
  serializeCultivationDataPackJson,
  submitDaoDebateChoice,
} from './cultivationMath';

test('12-Path Architecture: all 12 paths have 60 Major Realms (20M + 20I + 20D) x 15 Sub-Realms', () => {
  assert.equal(ALL_CULTIVATION_PATH_LIST.length, 12);
  assert.equal(CRAFT_LAW_PATH_LIST.length, 4);
  assert.equal(ALCHEMY_REALMS.length, 60);
  assert.equal(TALISMAN_REALMS.length, 60);
  assert.equal(PUPPET_REALMS.length, 60);
  assert.equal(LAW_REALMS.length, 60);

  for (const path of ALL_CULTIVATION_PATH_LIST) {
    const realms = getRealmsForPath(path);
    assert.equal(realms.length, 60, `Expected 60 realms for ${path}`);
    assert.equal(PATH_LAYER_NAMES[path].length, 15, `Expected 15 layer names for ${path}`);
    assert.equal(realms.filter((r) => r.era === 'mortal').length, 20);
    assert.equal(realms.filter((r) => r.era === 'immortal').length, 20);
    assert.equal(realms.filter((r) => r.era === 'dao').length, 20);
    assert.ok(realms[0].chineseName.length > 0);
    assert.ok((realms[0].cleanEnglishName ?? '').length > 0);
  }
});

test('Dual Nomenclature Presets & Path Filter Groups work cleanly', () => {
  const m01 = QI_REALMS[0];
  const d20 = QI_REALMS[59];

  const biM01 = formatRealmTitle(m01, 'bilingual');
  assert.equal(biM01.primary, 'Qi Sensing');
  assert.equal(biM01.secondary, '感气境');

  const enM01 = formatRealmTitle(m01, 'english');
  assert.equal(enM01.primary, 'Qi Perception');
  assert.equal(enM01.secondary, null);

  const enD20 = formatRealmTitle(d20, 'english');
  assert.equal(enD20.primary, 'Dao Supreme');
  assert.equal(enD20.secondary, null);

  const layer1 = getLuoshuLayerMeta(1);
  assert.ok(formatLayerTitle(layer1, 'Initial Flow', 'bilingual').includes('初入一层'));
  assert.ok(!formatLayerTitle(layer1, 'Initial Flow', 'english').includes('初入一层'));

  assert.ok(formatPathTitle(ALL_PATHS_META.alchemy, 'bilingual').includes('丹道修'));
  assert.equal(formatPathTitle(ALL_PATHS_META.alchemy, 'english'), 'Alchemy & Pill Dao');

  assert.equal(getPathsForFilterGroup('classic_4').length, 4);
  assert.equal(getPathsForFilterGroup('core_specialty').length, 8);
  assert.equal(getPathsForFilterGroup('craft_law').length, 4);
  assert.equal(getPathsForFilterGroup('all').length, 12);
});

test('Playable Mini-Trials: Meridian, Feng Shui, Heart-Demon, and Dao Debate state machines & trial bonus', () => {
  // 1. Meridian puzzle rotates and scores cleanly
  const m0 = createMeridianPuzzle(3, 9);
  assert.equal(m0.tiles.length, 16);
  const m1 = rotateMeridianTile(m0, 1);
  assert.equal(m1.movesUsed, 1);
  assert.ok(scoreMeridianPuzzle(m1) >= 0 && scoreMeridianPuzzle(m1) <= 100);

  // 2. Feng Shui alignment locks 3 pulses when matched to target band
  let fs = createFengShuiTrial(4, 9);
  for (let i = 0; i < 3; i += 1) {
    fs = {
      ...fs,
      yin: fs.targetYin,
      yang: fs.targetYang,
      elemental: fs.targetElemental,
    };
    fs = pulseFengShuiFurnace(fs);
  }
  assert.equal(fs.pulsesLocked, 3);
  assert.equal(fs.completed, true);
  assert.ok(scoreFengShuiTrial(fs) >= 90);

  // 3. Heart-Demon wave defense banishes incoming lane threats
  let hd = createHeartDemonTrial(7, 9);
  let safety = 0;
  while (!hd.completed && safety < 20) {
    const active = hd.demons
      .filter((d) => !d.banished && d.distanceSteps > 0)
      .sort((a, b) => a.distanceSteps - b.distanceSteps);
    hd = banishHeartDemonInLane(hd, active[0]?.lane ?? 'center');
    safety += 1;
  }
  assert.equal(hd.completed, true);
  assert.ok(hd.banishedCount >= 3);
  assert.ok(scoreHeartDemonTrial(hd) >= 45);

  // 4. Dao Debate wins all 3 rounds when counter doctrine is chosen
  let db = createDaoDebateTrial(10, 9);
  while (!db.completed) {
    const round = db.rounds[db.currentRoundIndex];
    db = submitDaoDebateChoice(db, round.counterDoctrine);
  }
  assert.equal(db.wins, 3);
  assert.equal(scoreDaoDebateTrial(db), 100);

  const supremeOutcome = computeTrialOutcome('dao_debate_pilgrimage', 100);
  assert.equal(supremeOutcome.masteryRank, 'supreme');
  assert.equal(supremeOutcome.bonusChancePct, 24);
  assert.equal(supremeOutcome.gradeSteps, 2);

  // Trial bonus boosts breakthrough grade in evaluateBreakthroughAttempt
  const bt = evaluateBreakthroughAttempt({
    realmIndex: 0,
    layer: 9,
    currentQi: 100_000n,
    requiredQi: 1_000n,
    trialBonusPct: supremeOutcome.bonusChancePct,
    trialGradeSteps: supremeOutcome.gradeSteps,
    path: 'qi',
    mode: 'ascend_major',
    isGodImmune: true,
  });
  assert.equal(bt.success, true);
  assert.equal(bt.breakthroughGrade, 'supreme');
});

test('Mortal Lifespan, Immortal Five Decays, and Dao Eternal transitions', () => {
  const initial = createInitialLifespanState();
  const mortalEval = evaluateLifespanStatus(0, initial, 0);
  assert.equal(mortalEval.mode, 'mortal_lifespan');
  assert.equal(mortalEval.maxLifespanYears, 120);
  assert.equal(mortalEval.vitalityBottleneckActive, false);

  // Aging past mortal ceiling triggers bottleneck cleanly (non-destructive)
  const aged = advanceLifespanByYears(initial, 0, 120);
  const bottleneckEval = evaluateLifespanStatus(0, aged, 0);
  assert.equal(bottleneckEval.vitalityBottleneckActive, true);
  assert.equal(bottleneckEval.passiveRateMultiplier, 0.35);

  // Consuming Longevity Elixir extends mortal lifespan and clears bottleneck
  const baseState = {
    ...createInitialMortalCultivationState(),
    lifespan: aged,
    spiritStones: 2_000n,
  };
  const elixirRes = consumeLongevityElixir(baseState, 0);
  assert.equal(elixirRes.success, true);
  const afterElixir = evaluateLifespanStatus(0, elixirRes.updatedState.lifespan, 0);
  assert.equal(afterElixir.vitalityBottleneckActive, false);
  assert.ok(afterElixir.maxLifespanYears >= 240);

  // Immortal Realm (I01+) triggers Five Decays cycle every 10,000 years
  const decayed = advanceLifespanByYears(initial, 22, 25_000);
  const immortalEval = evaluateLifespanStatus(22, decayed, 0);
  assert.equal(immortalEval.mode, 'immortal_five_decays');
  assert.equal(immortalEval.decayStacks, 2);

  const purified = performDaoPurification(
    { ...baseState, lifespan: decayed, spiritStones: 5_000n },
    22
  );
  assert.equal(purified.success, true);
  assert.ok((purified.updatedState.lifespan?.immortalDecayStacks ?? 5) < 2);

  // Dao Realm (D01+) is Eternal
  const daoEval = evaluateLifespanStatus(40, decayed, 0);
  assert.equal(daoEval.mode, 'dao_eternal');
  assert.equal(daoEval.passiveRateMultiplier, 1.0);
});

test('Static Ecological Realm Zones & Realm-Suppressed Secret Realms clamp power fairly', () => {
  assert.equal(ECOLOGICAL_REALM_ZONES.length, 6);
  assert.equal(SECRET_REALMS.length, 6);

  // Under-leveled M01 player entering Chaos Dao Expanse receives pressure penalty
  const chaosZone = ECOLOGICAL_REALM_ZONES[5];
  const pressure = evaluateZonePressure(0, chaosZone, 0);
  assert.equal(pressure.status, 'underleveled');
  assert.ok(pressure.effectiveEnergyMult < chaosZone.energyDensityMult);
  assert.ok(pressure.warningText !== null);

  // Secret Realm suppresses I05 visitor down to M08 cap; higher Dao Foundation wins
  const base = createInitialMortalCultivationState();
  const weakFoundation = {
    ...base,
    paths: {
      ...base.paths,
      qi: { realmIndex: 24, layer: 1, currentEnergy: 0n, daoFoundationMult: 1.0 },
    },
  };
  const strongFoundation = {
    ...base,
    paths: {
      ...base.paths,
      qi: { realmIndex: 24, layer: 15, currentEnergy: 0n, daoFoundationMult: 1.8 },
      body: { realmIndex: 24, layer: 15, currentEnergy: 0n, daoFoundationMult: 1.6 },
      soul: { realmIndex: 24, layer: 15, currentEnergy: 0n, daoFoundationMult: 1.6 },
      mind: { realmIndex: 24, layer: 15, currentEnergy: 0n, daoFoundationMult: 1.6 },
      weapon: { realmIndex: 24, layer: 15, currentEnergy: 0n, daoFoundationMult: 1.6 },
    },
  };

  const weakRun = evaluateSecretRealmExpedition(
    weakFoundation,
    'secret_ancient_foundation_ruins',
    'qi'
  );
  const strongRun = evaluateSecretRealmExpedition(
    strongFoundation,
    'secret_ancient_foundation_ruins',
    'qi'
  );
  assert.equal(weakRun.wasSuppressed, true);
  assert.equal(weakRun.effectiveClampedRealmIndex, 7); // Clamped to M08
  assert.equal(strongRun.wasSuppressed, true);
  assert.equal(strongRun.success, true);
  assert.ok(strongRun.effectivePlayerScore > weakRun.effectivePlayerScore);
});

test('Bilingual JSON Cultivation Data Pack Export serializes cleanly without BigInt errors', () => {
  const state = createInitialMortalCultivationState();
  const pack = buildCultivationDataPackExport({
    scope: 'full_snapshot',
    activePath: 'alchemy',
    preset: 'bilingual',
    cultivation: state,
    exportedAt: '2026-12-13T00:00:00.000Z',
  });

  const json = serializeCultivationDataPackJson(pack);
  const parsed = JSON.parse(json) as typeof pack;

  assert.equal(parsed.schemaVersion, 'voxel-realms-cultivation-pack/v2.0');
  assert.equal(parsed.paths.length, 12);
  assert.equal(parsed.paths[0].realms.length, 60);
  assert.equal(parsed.luoshuLayers.length, 15);
  assert.equal(parsed.ecologicalZones.length, 6);
  assert.equal(parsed.secretRealms.length, 6);
  assert.ok(parsed.playerSnapshot);
  assert.equal(parsed.playerSnapshot?.nomenclaturePreset, 'bilingual');
});
