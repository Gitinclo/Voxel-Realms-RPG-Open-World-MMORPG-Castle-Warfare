/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ALCHEMY_REALMS,
  ALL_CULTIVATION_PATH_LIST,
  ARRAY_REALMS,
  BLOODLINE_REALMS,
  BODY_REALMS,
  BREAKTHROUGH_TRIAL_SPECS,
  CORE_SUB_REALMS,
  CULTIVATION_MANUALS,
  CULTIVATION_PATH_LIST,
  CULTIVATION_PATHS_REALMS,
  CULTIVATION_PILLS,
  CULTIVATION_REALMS,
  DAO_VALIDATION_DOCTRINES,
  HYBRID_RESONANCE_SKILLS,
  INITIAL_DISCIPLES,
  INITIAL_KARMA_STATE,
  KARMA_REALMS,
  LAW_REALMS,
  LIMIT_BREAK_SUB_REALMS,
  LUOSHU_LAYERS,
  MACRO_TIER_META,
  MIND_REALMS,
  PUPPET_REALMS,
  QI_REALMS,
  SOUL_REALMS,
  SPECIALTY_PATH_LIST,
  TALISMAN_REALMS,
  TOTAL_SUB_REALMS,
  WEAPON_REALMS,
  calculateCatchUpAuraMultiplier,
  calculateCultivationMultiplier,
  calculateDualAxisCombatExchange,
  calculateEquippedManualsSummary,
  calculateFoundationRecastCost,
  calculateFourPathSynergy,
  calculateManualEffects,
  calculateManualUpgradeCost,
  calculateMasterDiscipleEconomy,
  calculateMindCultivationBonuses,
  calculatePassiveQiRate,
  calculateQiRequired,
  calculateRealmSuppression,
  calculateRenormalizedLocalStats,
  calculateTribulationStrikeDefense,
  createInitialMortalCultivationState,
  createTransmissionSkillScroll,
  evaluateBreakthroughAttempt,
  evaluatePvPKillKarma,
  getBreakthroughTrialForRealm,
  getCultivationAuraVisualSpec,
  getFogOfKnowledgeHorizon,
  getLayerNameForPath,
  getRealmsForPath,
  getUnlockedHybridResonanceSkills,
  recastSkippedFoundationLayer,
  resolveRedNameDeathLootDrop,
  rollManualDiscovery,
  tickRedNameStationaryLightning,
} from './cultivationMath';

describe('Cultivation System - Mortal, Immortal & Dao (3 x 20 x 15) Multi-Path Progression', () => {
  it('defines 5 core paths and 7 specialty/craft/law paths, each with 60 Major Realms (20 Mortal, 20 Immortal, 20 Dao)', () => {
    assert.deepEqual(CULTIVATION_PATH_LIST, ['qi', 'body', 'soul', 'mind', 'weapon']);
    assert.deepEqual(SPECIALTY_PATH_LIST, [
      'bloodline',
      'array',
      'karma',
      'alchemy',
      'talisman',
      'puppet',
      'law',
    ]);
    assert.equal(ALL_CULTIVATION_PATH_LIST.length, 12);

    assert.equal(QI_REALMS.length, 60);
    assert.equal(BODY_REALMS.length, 60);
    assert.equal(SOUL_REALMS.length, 60);
    assert.equal(MIND_REALMS.length, 60);
    assert.equal(WEAPON_REALMS.length, 60);
    assert.equal(BLOODLINE_REALMS.length, 60);
    assert.equal(ARRAY_REALMS.length, 60);
    assert.equal(KARMA_REALMS.length, 60);
    assert.equal(ALCHEMY_REALMS.length, 60);
    assert.equal(TALISMAN_REALMS.length, 60);
    assert.equal(PUPPET_REALMS.length, 60);
    assert.equal(LAW_REALMS.length, 60);
    assert.equal(CULTIVATION_REALMS.length, 60);

    const mortalRealms = CULTIVATION_REALMS.filter((r) => r.era === 'mortal');
    const immortalRealms = CULTIVATION_REALMS.filter((r) => r.era === 'immortal');
    const daoRealms = CULTIVATION_REALMS.filter((r) => r.era === 'dao');

    assert.equal(mortalRealms.length, 20);
    assert.equal(immortalRealms.length, 20);
    assert.equal(daoRealms.length, 20);

    assert.equal(mortalRealms[0].realmCode, 'M01');
    assert.equal(mortalRealms[0].name, 'Qi Sensing');
    assert.equal(mortalRealms[10].realmCode, 'M11');
    assert.equal(mortalRealms[10].name, 'Golden Core');
    assert.equal(mortalRealms[19].realmCode, 'M20');
    assert.equal(mortalRealms[19].name, 'Mahayana Peak');

    assert.equal(immortalRealms[0].realmCode, 'I01');
    assert.equal(immortalRealms[0].name, 'Loose Immortal');
    assert.equal(immortalRealms[19].realmCode, 'I20');
    assert.equal(immortalRealms[19].name, 'Hunyuan Golden Immortal');

    assert.equal(daoRealms[0].realmCode, 'D01');
    assert.equal(daoRealms[0].name, 'Heavenly Dao Saint');
    assert.equal(daoRealms[19].realmCode, 'D20');
    assert.equal(daoRealms[19].name, 'Limitless Grandmist Supreme');
  });

  it('enforces every single realm across all 12 paths has 15 sub-realms (9 Core + 6 Limit-Break) and unique layer names', () => {
    assert.equal(TOTAL_SUB_REALMS, 15);
    assert.equal(CORE_SUB_REALMS, 9);
    assert.equal(LIMIT_BREAK_SUB_REALMS, 6);
    assert.equal(LUOSHU_LAYERS.length, 15);
    assert.equal(LUOSHU_LAYERS.filter((l) => !l.isLimitBreak).length, 9);
    assert.equal(LUOSHU_LAYERS.filter((l) => l.isLimitBreak).length, 6);

    for (const path of ALL_CULTIVATION_PATH_LIST) {
      const realms = getRealmsForPath(path);
      assert.equal(realms.length, 60, `Path ${path} must have 60 Major Realms`);
      realms.forEach((realm, idx) => {
        assert.equal(realm.totalLayers, 15, `${path} - ${realm.name} must have 15 sub-realms`);
        assert.equal(realm.coreLayers, 9);
        assert.equal(realm.limitBreakLayers, 6);
        assert.equal(realm.index, idx);
        assert.equal(realm.macroTier, Math.floor(idx / 20));
        assert.equal(realm.majorRealmNumber, (idx % 20) + 1);
      });

      const layerNames = new Set<string>();
      for (let layer = 1; layer <= 15; layer += 1) {
        layerNames.add(getLayerNameForPath(path, layer));
      }
      assert.equal(layerNames.size, 15, `Path ${path} must have 15 distinct sub-realm names`);
    }

    for (const path of CULTIVATION_PATH_LIST) {
      assert.equal(CULTIVATION_PATHS_REALMS[path].length, 60);
    }
  });

  it('starts new players in Mortal Realm M01, Layer 1/15 across all 5 core paths', () => {
    const initial = createInitialMortalCultivationState();
    assert.equal(initial.currentRealmIndex, 0);
    assert.equal(initial.currentLayer, 1);
    assert.equal(CULTIVATION_REALMS[initial.currentRealmIndex].era, 'mortal');
    assert.equal(CULTIVATION_REALMS[initial.currentRealmIndex].realmCode, 'M01');

    for (const path of CULTIVATION_PATH_LIST) {
      assert.equal(initial.paths[path].realmIndex, 0);
      assert.equal(initial.paths[path].layer, 1);
      assert.equal(initial.paths[path].daoFoundationMult, 1);
      assert.ok(initial.equippedManuals[path], `Starter manual must be equipped for ${path}`);
    }
  });

  it('renormalizes local stats per Macro-Tier (Mortal Qi -> Immortal Essence -> Dao Source) to prevent number bloat', () => {
    const m01L1 = calculateRenormalizedLocalStats(0, 1, 1.0);
    const m20L15 = calculateRenormalizedLocalStats(19, 15, 1.0);
    const i01L1 = calculateRenormalizedLocalStats(20, 1, 1.0);
    const d01L1 = calculateRenormalizedLocalStats(40, 1, 1.0);
    const d20L15Boosted = calculateRenormalizedLocalStats(59, 15, 1.3);

    assert.equal(m01L1.baseLocalStat, 100);
    assert.equal(m01L1.energyUnit, MACRO_TIER_META.mortal.energyUnit);
    assert.equal(i01L1.baseLocalStat, 100);
    assert.equal(i01L1.energyUnit, MACRO_TIER_META.immortal.energyUnit);
    assert.equal(d01L1.baseLocalStat, 100);
    assert.equal(d01L1.energyUnit, MACRO_TIER_META.dao.energyUnit);

    assert.ok(
      m20L15.baseLocalStat > 40_000 && m20L15.baseLocalStat < 50_000,
      `Expected M20 L15 renormalized stat ~44,320, got ${m20L15.baseLocalStat}`
    );
    assert.equal(m20L15.isLimitBreakLayer, true);
    assert.ok(d20L15Boosted.effectiveLocalStat > m20L15.baseLocalStat);
  });

  it('supports 9+6 Luoshu breakthrough: Layer 9 unlocks Major Ascension OR Optional L10-L15 Limit-Break (+5% Dao Foundation)', () => {
    const reqL9 = calculateQiRequired(0, 9, 'qi');

    // Mode 1: Push Limit-Breaking Layer 10 (+5% permanent Dao Foundation)
    const limitBreakRes = evaluateBreakthroughAttempt({
      realmIndex: 0,
      layer: 9,
      currentQi: reqL9,
      requiredQi: reqL9,
      pillBonusPct: 40,
      path: 'qi',
      mode: 'next_layer',
    });
    assert.equal(limitBreakRes.success, true);
    assert.equal(limitBreakRes.newRealmIndex, 0);
    assert.equal(limitBreakRes.newLayer, 10);
    assert.equal(limitBreakRes.daoFoundationGainPct, 5);

    // Mode 2: Ascend directly to next Major Realm M02 L1 after Layer 9 (graded + tracks 6 skipped extreme layers)
    const majorLeapRes = evaluateBreakthroughAttempt({
      realmIndex: 0,
      layer: 9,
      currentQi: reqL9,
      requiredQi: reqL9,
      pillBonusPct: 50,
      path: 'qi',
      mode: 'ascend_major',
    });
    assert.equal(majorLeapRes.success, true);
    assert.equal(majorLeapRes.newRealmIndex, 1);
    assert.equal(majorLeapRes.newLayer, 1);
    assert.equal(majorLeapRes.breakthroughGrade, 'heaven');
    assert.equal(majorLeapRes.daoFoundationGainPct, 5);
    assert.equal(majorLeapRes.skippedExtremeDelta, 6);

    // Macro-Tier Ascension Gate: M20 (index 19) -> I01 (index 20) triggers Ascension Tribulation
    const reqM20 = calculateQiRequired(19, 15, 'qi');
    const ascensionGateRes = evaluateBreakthroughAttempt({
      realmIndex: 19,
      layer: 15,
      currentQi: reqM20,
      requiredQi: reqM20,
      path: 'qi',
      mode: 'ascend_major',
    });
    assert.equal(ascensionGateRes.isAscensionGate, true);
    assert.equal(ascensionGateRes.needsTribulation, true);
    assert.ok(ascensionGateRes.tribulationDamage > 0n);
  });

  it('calculates strictly increasing energy requirements across layers 1..15 and across Major Realms for all 5 core paths', () => {
    for (const path of CULTIVATION_PATH_LIST) {
      const layer1Energy = calculateQiRequired(0, 1, path);
      const layer9Energy = calculateQiRequired(0, 9, path);
      const layer15Energy = calculateQiRequired(0, 15, path);
      const nextRealmEnergy = calculateQiRequired(1, 1, path);

      assert.ok(layer9Energy > layer1Energy, `${path}: L9 > L1`);
      assert.ok(layer15Energy > layer9Energy, `${path}: L15 > L9`);
      assert.ok(nextRealmEnergy > layer1Energy, `${path}: M02 L1 > M01 L1`);
    }
  });

  it('scales multiplicative power smoothly across Mortal, Immortal, and Dao Realms', () => {
    const mortalMult = calculateCultivationMultiplier(0, 1, 'qi');
    const goldenCoreMult = calculateCultivationMultiplier(10, 9, 'qi');
    const immortalMult = calculateCultivationMultiplier(25, 1, 'body');
    const daoPeakMult = calculateCultivationMultiplier(59, 15, 'soul', 2.0);

    assert.ok(mortalMult >= 1.0);
    assert.ok(goldenCoreMult > mortalMult);
    assert.ok(immortalMult > goldenCoreMult);
    assert.ok(daoPeakMult > immortalMult);
  });

  it('Mind Cultivation grants breakthrough bonus, speed multiplier, and reaches 100% inner demon immunity at Dao peak', () => {
    const mortalMind = calculateMindCultivationBonuses(0, 1);
    const immortalMind = calculateMindCultivationBonuses(25, 9);
    const daoPeakMind = calculateMindCultivationBonuses(59, 15);

    assert.ok(immortalMind.breakthroughBonusPct > mortalMind.breakthroughBonusPct);
    assert.ok(immortalMind.cultivationSpeedMult > mortalMind.cultivationSpeedMult);
    assert.equal(daoPeakMind.innerDemonImmunityPct, 100);
  });

  it('Multi-Path Resonance and Passive Cross-Training Catch-Up Aura scale across 5 core paths + specialty paths', () => {
    const mortalStart = calculateFourPathSynergy({
      qi: { realmIndex: 1, layer: 1, currentEnergy: 0n },
      body: { realmIndex: 0, layer: 1, currentEnergy: 0n },
      soul: { realmIndex: 0, layer: 1, currentEnergy: 0n },
      mind: { realmIndex: 0, layer: 1, currentEnergy: 0n },
      weapon: { realmIndex: 0, layer: 1, currentEnergy: 0n },
    });

    const syncedImmortal = calculateFourPathSynergy(
      {
        qi: { realmIndex: 25, layer: 9, currentEnergy: 0n },
        body: { realmIndex: 25, layer: 9, currentEnergy: 0n },
        soul: { realmIndex: 25, layer: 9, currentEnergy: 0n },
        mind: { realmIndex: 25, layer: 9, currentEnergy: 0n },
        weapon: { realmIndex: 25, layer: 9, currentEnergy: 0n },
      },
      {
        bloodline: { realmIndex: 20, layer: 5, currentEnergy: 0n },
        array: { realmIndex: 20, layer: 5, currentEnergy: 0n },
      }
    );

    assert.equal(mortalStart.minRealmIndex, 0);
    assert.equal(syncedImmortal.minRealmIndex, 25);
    assert.equal(syncedImmortal.syncedPathCount, 5);
    assert.ok(syncedImmortal.resonanceBonusMult > mortalStart.resonanceBonusMult);
    assert.ok(syncedImmortal.weaponPenetrationBonusPct > mortalStart.weaponPenetrationBonusPct);
    assert.ok(syncedImmortal.specialtySynergyBonusPct > 0);

    // Passive Cross-Training Catch-Up Aura
    assert.equal(calculateCatchUpAuraMultiplier(10, 10), 1.0);
    assert.equal(calculateCatchUpAuraMultiplier(8, 10), 2.0);
    assert.equal(calculateCatchUpAuraMultiplier(5, 10), 3.0);
    assert.equal(calculateCatchUpAuraMultiplier(0, 10), 4.0);
  });

  it('weather, Mind Cultivation, and Catch-Up Aura enhance passive energy collection', () => {
    const clearRate = calculatePassiveQiRate(0, 'clear', false, 'qi', 0, 1);
    const stormRate = calculatePassiveQiRate(0, 'storm', false, 'qi', 0, 1);
    const mindBoostedRate = calculatePassiveQiRate(0, 'storm', false, 'qi', 10, 9);
    const catchUpRate = calculatePassiveQiRate(0, 'storm', false, 'body', 10, 9, 0, 4.0);

    assert.ok(stormRate > clearRate, 'Storm weather must boost thunder Qi absorption');
    assert.ok(mindBoostedRate > stormRate, 'Mind Cultivation must amplify passive speed');
    assert.ok(catchUpRate > mindBoostedRate, '4x Catch-Up Aura must accelerate lagging paths');
  });

  it('tribulation strike defense checks withstand celestial lightning', () => {
    const weakDefense = calculateTribulationStrikeDefense(100_000_000n, 1_000_000n);
    assert.equal(weakDefense.survived, false);

    const strongDefense = calculateTribulationStrikeDefense(100_000_000n, 50_000_000n);
    assert.equal(strongDefense.survived, true);
  });

  it('alchemy pills cover Qi, Body, Soul, Mind, Weapon, and Universal paths', () => {
    assert.ok(CULTIVATION_PILLS.length >= 9);
    for (const path of CULTIVATION_PATH_LIST) {
      assert.ok(
        CULTIVATION_PILLS.some((p) => p.targetPath === path),
        `Dedicated pill must exist for ${path}`
      );
    }
  });

  it('Cultivation Manuals span all 5 core paths (15 manuals total) and scale with mastery upgrades', () => {
    assert.equal(CULTIVATION_MANUALS.length, 15);
    for (const path of CULTIVATION_PATH_LIST) {
      const pathManuals = CULTIVATION_MANUALS.filter((m) => m.path === path);
      assert.equal(pathManuals.length, 3, `Path ${path} should have 3 ancient manuals`);
    }

    const lv1Effects = calculateManualEffects('manual_qi_six_paths', 1);
    const lv5Effects = calculateManualEffects('manual_qi_six_paths', 5);
    const lv10Effects = calculateManualEffects('manual_qi_six_paths', 10);

    assert.ok(lv5Effects.passiveRateBoostPct > lv1Effects.passiveRateBoostPct);
    assert.ok(lv10Effects.passiveRateBoostPct > lv5Effects.passiveRateBoostPct);
    assert.ok(lv5Effects.breakthroughBoostPct > lv1Effects.breakthroughBoostPct);
    assert.ok(lv10Effects.breakthroughBoostPct > lv5Effects.breakthroughBoostPct);

    const manualDef = CULTIVATION_MANUALS.find((m) => m.id === 'manual_qi_six_paths')!;
    const costLv1 = calculateManualUpgradeCost(manualDef, 1);
    const costLv5 = calculateManualUpgradeCost(manualDef, 5);
    const costMax = calculateManualUpgradeCost(manualDef, 10);

    assert.equal(costLv1.isMaxLevel, false);
    assert.ok(costLv5.fragments > costLv1.fragments);
    assert.ok(costLv5.diamonds > costLv1.diamonds);
    assert.equal(costMax.isMaxLevel, true);
  });

  it('equipped Cultivation Manuals boost passive gathering rates and summarize across all 5 slots', () => {
    const owned = {
      manual_qi_jade_pure: { manualId: 'manual_qi_jade_pure', level: 3 },
      manual_body_vajra_marrow: { manualId: 'manual_body_vajra_marrow', level: 2 },
      manual_soul_astral_visualization: { manualId: 'manual_soul_astral_visualization', level: 4 },
      manual_mind_longevity_seclusion: { manualId: 'manual_mind_longevity_seclusion', level: 5 },
      manual_weapon_iron_edge: { manualId: 'manual_weapon_iron_edge', level: 3 },
    };
    const equipped = {
      qi: 'manual_qi_jade_pure',
      body: 'manual_body_vajra_marrow',
      soul: 'manual_soul_astral_visualization',
      mind: 'manual_mind_longevity_seclusion',
      weapon: 'manual_weapon_iron_edge',
    };

    const summary = calculateEquippedManualsSummary(equipped, owned);
    assert.ok(summary.byPath.qi.passiveRateBoostPct > 35);
    assert.ok(summary.byPath.weapon.passiveRateBoostPct > 35);
    assert.ok(summary.totalPassiveBonusPct > 240);
    assert.ok(summary.totalBreakthroughBonusPct > 35);

    const basePassive = calculatePassiveQiRate(3, 'clear', false, 'qi', 0, 1, 0);
    const manualBoostedPassive = calculatePassiveQiRate(
      3,
      'clear',
      false,
      'qi',
      0,
      1,
      summary.byPath.qi.passiveRateBoostPct
    );
    assert.ok(manualBoostedPassive > basePassive, 'Equipped manual must boost passive energy/s');
  });

  it('rollManualDiscovery finds new manuals or converts duplicate insights into Scripture Fragments', () => {
    const owned = {
      manual_qi_jade_pure: { manualId: 'manual_qi_jade_pure', level: 1 },
    };
    const duplicateRoll = rollManualDiscovery(owned, 0);
    assert.equal(duplicateRoll.isNewDiscovery, false);
    assert.equal(duplicateRoll.fragmentsGained, 45);

    const newDiscoveryRoll = rollManualDiscovery(owned, 1);
    assert.equal(newDiscoveryRoll.isNewDiscovery, true);
    assert.equal(newDiscoveryRoll.manual.id, 'manual_qi_six_paths');
    assert.equal(newDiscoveryRoll.fragmentsGained, 20);
  });

  it('Dual-Axis Realm Suppression & Hyperbolic Combat enforce 1000^ΔT cross-plane and 1.25^ΔM intra-plane multipliers', () => {
    const equalClash = calculateRealmSuppression(10, 10);
    assert.equal(equalClash.damageMultiplier, 1);
    assert.equal(equalClash.macroTierDifference, 0);

    // Intra-tier: M05 (index 4) vs M01 (index 0) => 1.25^4 = 2.44141
    const intraTier = calculateRealmSuppression(4, 0);
    assert.equal(intraTier.macroTierDifference, 0);
    assert.equal(intraTier.realmDifference, 4);
    assert.ok(Math.abs(intraTier.damageMultiplier - Math.pow(1.25, 4)) < 0.001);

    // Cross-plane: Immortal I01 (20) vs Mortal M01 (0) => 1,000x
    const immortalVsMortal = calculateRealmSuppression(20, 0);
    assert.equal(immortalVsMortal.macroTierDifference, 1);
    assert.equal(immortalVsMortal.damageMultiplier, 1000);

    // Cross-plane: Dao D01 (40) vs Mortal M01 (0) => 1,000,000x
    const daoVsMortal = calculateRealmSuppression(40, 0);
    assert.equal(daoVsMortal.macroTierDifference, 2);
    assert.equal(daoVsMortal.damageMultiplier, 1_000_000);

    // Hyperbolic Combat Exchange with tier bypass
    const standardExchange = calculateDualAxisCombatExchange({
      attackerRealmIndex: 20,
      attackerLayer: 1,
      defenderRealmIndex: 0,
      defenderLayer: 1,
    });
    const bypassedExchange = calculateDualAxisCombatExchange({
      attackerRealmIndex: 20,
      attackerLayer: 1,
      defenderRealmIndex: 0,
      defenderLayer: 1,
      bypassTierDelta: true,
    });
    assert.equal(standardExchange.macroMultiplier, 1000);
    assert.equal(bypassedExchange.macroMultiplier, 1);
    assert.ok(standardExchange.finalDamage > bypassedExchange.finalDamage * 500);
  });

  it('Karma System: killing a Green-Name low-level player turns Karma negative (Red Name), sets Bounty, strikes stationary with lightning, and drops equipped loot', () => {
    const killRes = evaluatePvPKillKarma({
      currentKarma: INITIAL_KARMA_STATE,
      attackerRealmIndex: 10, // M11 Golden Core
      victimRealmIndex: 0, // M01 Qi Sensing
      victimKarmaValue: 100,
      victimName: 'Disciple Zhang',
    });

    assert.ok(killRes.updatedKarma.karmaValue < 0, 'Karma must turn negative');
    assert.equal(killRes.updatedKarma.alignment, 'red_fiend');
    assert.equal(killRes.updatedKarma.isLocationRevealed, true);
    assert.ok(killRes.updatedKarma.bountySpiritStones > 0n);

    const step1 = tickRedNameStationaryLightning({
      karma: killRes.updatedKarma,
      isMoving: false,
      deltaSec: 4,
    });
    assert.equal(step1.struckByInstantKillLightning, false);
    assert.equal(step1.updatedKarma.stationarySeconds, 4);

    const movedStep = tickRedNameStationaryLightning({
      karma: step1.updatedKarma,
      isMoving: true,
      deltaSec: 2,
    });
    assert.equal(movedStep.updatedKarma.stationarySeconds, 0);

    const strikeStep = tickRedNameStationaryLightning({
      karma: killRes.updatedKarma,
      isMoving: false,
      deltaSec: 8,
    });
    assert.equal(strikeStep.struckByInstantKillLightning, true);

    const dropRes = resolveRedNameDeathLootDrop({
      karma: strikeStep.updatedKarma,
      equippedManuals: {
        qi: 'manual_qi_jade_pure',
        body: 'manual_body_vajra_marrow',
        soul: null,
        mind: null,
        weapon: null,
      },
      inventoryPills: { pill_qi_condensation: 2 },
    });
    assert.equal(dropRes.updatedEquippedManuals.qi, null);
    assert.ok(dropRes.droppedItemName.includes('Jade Pure'));
  });

  it('Master & Disciple Hierarchy: calculates proximity speed buff, Master tax funneling, and Heaven Earth Sleeve Skill Scroll transmission', () => {
    const economy = calculateMasterDiscipleEconomy({
      masterRealmIndex: 11, // M12 Nascent Soul Master
      disciples: INITIAL_DISCIPLES,
      masterTaxRatePct: 20,
    });

    assert.equal(economy.nearDisciplesCount, 3);
    assert.ok(economy.proximitySpeedBuffPct >= 76);
    assert.ok(economy.totalMasterTaxSpiritStonesPerSec > 0n);
    assert.ok(economy.totalMasterTaxQiPerSec > 0n);

    const scrollRes = createTransmissionSkillScroll({
      skillId: 'skill_heaven_earth_sleeve',
      masterName: 'Han Jue',
      currentQi: 1_000_000n,
      currentDiamonds: 5_000n,
      learnedSkills: ['skill_heaven_earth_sleeve'],
    });
    assert.equal(scrollRes.success, true);
    assert.ok(scrollRes.scroll);
    assert.equal(scrollRes.scroll?.skillName, 'Mystical Power: Heaven Earth Sleeve');
  });

  it('Visualizing Power (The Aura): maps all 60 realms cleanly from Mortal M01 to Dao D20 Divine Halos', () => {
    const mortalQiAura = getCultivationAuraVisualSpec(0, 3);
    assert.equal(mortalQiAura.cueType, 'none');
    assert.equal(mortalQiAura.suppressOverheadLevelTag, true);

    const foundationAura = getCultivationAuraVisualSpec(7, 3);
    assert.equal(foundationAura.cueType, 'faint_white_glow');

    const goldenCoreAura = getCultivationAuraVisualSpec(10, 3);
    assert.equal(goldenCoreAura.cueType, 'spinning_golden_core');
    assert.equal(goldenCoreAura.hasTranslucentChestCore, true);

    const nascentAura = getCultivationAuraVisualSpec(11, 3);
    assert.equal(nascentAura.cueType, 'floating_nascent_baby');
    assert.equal(nascentAura.hasFloatingBabyAvatar, true);

    const daoCreator3 = getCultivationAuraVisualSpec(55, 3);
    const daoCreator9 = getCultivationAuraVisualSpec(59, 9);
    assert.equal(daoCreator3.cueType, 'divine_halos');
    assert.equal(daoCreator3.haloCount, 3);
    assert.equal(daoCreator9.haloCount, 9);
    assert.equal(daoCreator9.hdrPeakLuminanceNits, 4000);
  });

  it('rotates 4 Breakthrough Trials, supports Anti-Bricking Foundation Recasting, Hybrid Skills, Fog of Knowledge, and Quasi-Sage Doctrines', () => {
    // 4 rotating trials across consecutive realms
    assert.equal(BREAKTHROUGH_TRIAL_SPECS.length, 4);
    const trialTypes = new Set([0, 1, 2, 3].map((idx) => getBreakthroughTrialForRealm(idx).type));
    assert.equal(trialTypes.size, 4);

    // Anti-Bricking Foundation Recasting
    const initial = createInitialMortalCultivationState();
    initial.paths.qi.skippedExtremeLayers = 3;
    initial.spiritStones = 10_000n;
    const cost = calculateFoundationRecastCost(initial.paths.qi.realmIndex);
    const recastRes = recastSkippedFoundationLayer(initial, 'qi');
    assert.equal(recastRes.success, true);
    assert.equal(recastRes.spiritStoneCost, cost);
    assert.equal(recastRes.updatedState.paths.qi.skippedExtremeLayers, 2);
    assert.equal(recastRes.updatedState.paths.qi.daoFoundationMult, 1.05);
    assert.equal(recastRes.updatedState.spiritStones, 10_000n - cost);

    // Hybrid Multi-Path Resonance Skills
    assert.equal(HYBRID_RESONANCE_SKILLS.length, 5);
    const mortalSkills = getUnlockedHybridResonanceSkills(initial.paths);
    assert.equal(mortalSkills.filter((s) => s.unlocked).length, 3); // 3 two-path combos at M01
    const syncedM03 = getUnlockedHybridResonanceSkills({
      qi: { realmIndex: 2, layer: 1, currentEnergy: 0n },
      body: { realmIndex: 2, layer: 1, currentEnergy: 0n },
      soul: { realmIndex: 2, layer: 1, currentEnergy: 0n },
      mind: { realmIndex: 2, layer: 1, currentEnergy: 0n },
      weapon: { realmIndex: 2, layer: 1, currentEnergy: 0n },
    });
    assert.equal(syncedM03.filter((s) => s.unlocked).length, 5); // All 5 incl. Same-Realm Invincible

    // Fog of Knowledge Progressive Disclosure horizons
    assert.equal(getFogOfKnowledgeHorizon(0).maxVisibleRealmIndex, 6);
    assert.equal(getFogOfKnowledgeHorizon(0).immortalRevealed, false);
    assert.equal(getFogOfKnowledgeHorizon(8).maxVisibleRealmIndex, 13);
    assert.equal(getFogOfKnowledgeHorizon(13).maxVisibleRealmIndex, 19);
    assert.equal(getFogOfKnowledgeHorizon(18).immortalRevealed, true);
    assert.equal(getFogOfKnowledgeHorizon(18).daoRevealed, false);
    assert.equal(getFogOfKnowledgeHorizon(20).daoRevealed, true);

    // Quasi-Sage 3-Path Validation Doctrines
    assert.deepEqual(Object.keys(DAO_VALIDATION_DOCTRINES).sort(), [
      'force',
      'inner_world',
      'three_corpses',
    ]);
    assert.equal(DAO_VALIDATION_DOCTRINES.force.unlockRealmIndex, 36);
  });
});
