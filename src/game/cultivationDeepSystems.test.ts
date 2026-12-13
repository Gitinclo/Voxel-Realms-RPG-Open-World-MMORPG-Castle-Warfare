/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MERIDIAN_NODES,
  CRAFTING_RECIPES,
  awakenBloodlineTier,
  calculateEquippedCraftingBonuses,
  calculateHeritageBonuses,
  calculateMeridianBonuses,
  createInitialHeritageState,
  evaluateCraftPreview,
  evaluateMindDemonStatus,
  executeCraftRecipe,
  forageCraftingMaterials,
  purifySpiritRoot,
  resolveMindDemonEncounter,
  socketSpiritStoneIntoArtifact,
  temperInnatePhysique,
  toggleEquipForgedArtifact,
  unblockMeridianNode,
} from './cultivationDeepSystems';
import { createInitialMortalCultivationState } from './cultivationMath';
import {
  attemptSectRankPromotion,
  calculateSectAndBondBonuses,
  claimSectVaultMaterials,
  completeSectMission,
  createInitialSectHierarchyState,
  donateToSectVault,
  executeDualCultivationSession,
  selectDualCultivationCompanion,
} from './sectHierarchySystem';
import {
  createHeavenlyTribulationVfxRig,
  createSpiritVeinSanctuaryLandmark,
} from './cultivation3DVisuals';
import type { PlayerCultivationState } from '../types/cultivation';

test('Heritage engine: Spirit Root weather resonance, root purification, physique tempering, and bloodline awakening', () => {
  const base = createInitialMortalCultivationState();
  const seeded = {
    ...base,
    spiritStones: 50_000n,
    heritage: createInitialHeritageState('lightning', 78),
  };

  const stormBonus = calculateHeritageBonuses(seeded.heritage!, 'storm');
  const clearBonus = calculateHeritageBonuses(seeded.heritage!, 'clear');
  assert.equal(stormBonus.weatherMatched, true);
  assert.equal(clearBonus.weatherMatched, false);
  assert.ok(stormBonus.qiAbsorptionMult > clearBonus.qiAbsorptionMult);

  const purified = purifySpiritRoot(seeded, 'lightning');
  assert.equal(purified.success, true);
  assert.equal(purified.updatedState.heritage?.rootPurityPct, 82);

  const tempered = temperInnatePhysique(purified.updatedState, 'vajra_titan_body');
  assert.equal(tempered.success, true);
  assert.equal(tempered.updatedState.heritage?.physiqueId, 'vajra_titan_body');

  const awakened = awakenBloodlineTier(tempered.updatedState, 'azure_dragon');
  assert.equal(awakened.success, true);
  assert.equal(awakened.updatedState.heritage?.bloodlineId, 'azure_dragon');
  const afterBonuses = calculateHeritageBonuses(awakened.updatedState.heritage!, 'storm');
  assert.ok(afterBonuses.bodyDefenseBonusPct > stormBonus.bodyDefenseBonusPct);
  assert.ok(afterBonuses.combatPowerBonusPct > 0);
});

test('Meridian & Mind Demon systems: sequential 20-node unblocking, Grand Cycle bonus, and Shadow Doppelganger banishment', () => {
  const base = createInitialMortalCultivationState();
  let state: PlayerCultivationState = {
    ...base,
    spiritStones: 200_000n,
    paths: {
      ...base.paths,
      qi: { ...base.paths.qi, realmIndex: 8 },
      body: { ...base.paths.body, realmIndex: 7 },
      mind: { ...base.paths.mind, realmIndex: 1 },
      soul: { ...base.paths.soul, realmIndex: 3 },
    },
  };

  assert.equal(MERIDIAN_NODES.length, 20);
  // Out-of-order node unlock must fail until prerequisite is unblocked
  const blockedSkip = unblockMeridianNode(state, MERIDIAN_NODES[5].id);
  assert.equal(blockedSkip.success, false);

  for (let i = 1; i < MERIDIAN_NODES.length; i += 1) {
    const res = unblockMeridianNode(state, MERIDIAN_NODES[i].id);
    assert.equal(
      res.success,
      true,
      `Failed unblocking node ${MERIDIAN_NODES[i].id}: ${res.message}`
    );
    state = res.updatedState;
  }

  const meridianSummary = calculateMeridianBonuses(state.meridians);
  assert.equal(meridianSummary.unblockedCount, 20);
  assert.equal(meridianSummary.grandCycleCompleted, true);
  assert.ok(meridianSummary.totalQiRateBonusPct > 100);

  const demonStatus = evaluateMindDemonStatus(state);
  assert.equal(demonStatus.activeEncounterRequired, true);
  assert.ok(demonStatus.riskPct >= 45);

  const fightRes = resolveMindDemonEncounter(state, 'stillness');
  assert.equal(fightRes.result.victory, true);
  assert.ok((fightRes.updatedState.meridians?.mindDemonsBanished ?? 0) >= 1);
  assert.ok((fightRes.updatedState.meridians?.daoHeartClarityBuffPct ?? 0) >= 18);
});

test('Crafting Pavilion: Alchemy, Talisman inscription, Artifact forging, Spirit Stone socketing, and foraging', () => {
  let state: PlayerCultivationState = {
    ...createInitialMortalCultivationState(),
    spiritStones: 25_000n,
  };

  const pillRecipe = CRAFTING_RECIPES.find((r) => r.outputType === 'pill')!;
  const talismanRecipe = CRAFTING_RECIPES.find((r) => r.outputType === 'talisman')!;
  const artifactRecipe = CRAFTING_RECIPES.find((r) => r.outputType === 'artifact')!;

  const preview = evaluateCraftPreview(state, pillRecipe.id, 90);
  assert.ok(preview.expectedPurityPct >= pillRecipe.basePurityPct);

  const craftedPill = executeCraftRecipe(state, pillRecipe.id, 90);
  assert.equal(craftedPill.success, true);
  state = craftedPill.updatedState;

  const craftedTalisman = executeCraftRecipe(state, talismanRecipe.id, 85);
  assert.equal(craftedTalisman.success, true);
  state = craftedTalisman.updatedState;
  assert.ok((state.crafting?.activeTalismans.length ?? 0) >= 1);

  const craftedArtifact = executeCraftRecipe(state, artifactRecipe.id, 95);
  assert.equal(craftedArtifact.success, true);
  state = craftedArtifact.updatedState;
  const forgedId = state.crafting?.artifacts[0]?.id;
  assert.ok(forgedId);

  const socketed = socketSpiritStoneIntoArtifact(state, forgedId!);
  assert.equal(socketed.success, true);
  assert.equal(socketed.updatedState.crafting?.artifacts[0]?.socketedStones, 1);

  const equippedBonuses = calculateEquippedCraftingBonuses(socketed.updatedState.crafting);
  assert.ok(equippedBonuses.qiRateBonusPct > 0);
  assert.ok(equippedBonuses.combatAttackBonusPct > 0);

  const toggled = toggleEquipForgedArtifact(socketed.updatedState, forgedId!);
  assert.equal(toggled.crafting?.equippedArtifactIds.includes(forgedId!), false);

  const foraged = forageCraftingMaterials(toggled, 2.0);
  assert.ok(foraged.gained.spiritHerbs >= 4);
  assert.ok(
    foraged.updatedState.crafting!.materials.spiritHerbs > toggled.crafting!.materials.spiritHerbs
  );
});

test('Sect Hierarchy & Dual Cultivation: vault donations, missions, promotions, companion bonds & bonus math', () => {
  let sect = createInitialSectHierarchyState();

  const missionRes = completeSectMission(sect, sect.missions[0].id);
  assert.equal(missionRes.success, true);
  sect = missionRes.updatedState;

  const donateRes = donateToSectVault(sect, 400);
  assert.equal(donateRes.success, true);
  sect = donateRes.updatedState;
  assert.ok(sect.contributionPoints >= 250);

  const promoRes = attemptSectRankPromotion(sect, 4);
  assert.equal(promoRes.success, true);
  sect = promoRes.updatedState;
  assert.equal(sect.rankId, 'inner_disciple');

  const claimRes = claimSectVaultMaterials(sect);
  assert.equal(claimRes.success, true);
  sect = claimRes.updatedState;
  assert.ok(claimRes.claimedMaterials.spiritHerbs > 0);

  sect = selectDualCultivationCompanion(sect, 'companion_su_qingxue');
  const dualRes = executeDualCultivationSession(sect, '2026-12-13T00:00:00.000Z');
  assert.equal(dualRes.success, true);
  sect = dualRes.updatedState;

  const bonuses = calculateSectAndBondBonuses(sect);
  assert.ok(bonuses.sectQiBonusPct >= 12);
  assert.ok(bonuses.dualBondQiBonusPct > 0);
  assert.equal(bonuses.totalQiBonusPct, bonuses.sectQiBonusPct + bonuses.dualBondQiBonusPct);
});

test('3D Cultivation Visual Rigs: Spirit Vein Sanctuary 7-part rig and pooled Heavenly Tribulation VFX update & dispose cleanly', () => {
  const landmark = createSpiritVeinSanctuaryLandmark();
  assert.equal(landmark.group.children.length, 10);
  landmark.update(0.016, 1000, 0x38bdf8, false);
  landmark.update(0.016, 2000, 0xa855f7, true);
  landmark.dispose();

  const trib = createHeavenlyTribulationVfxRig();
  const idleStatus = trib.update(0.016, 1000, 0, 0, 18);
  assert.equal(idleStatus.active, false);

  trib.trigger(4, true);
  const activeStatus = trib.update(0.05, 1050, 0, 0, 18);
  assert.equal(activeStatus.active, true);
  assert.ok(activeStatus.skyDarkenFactor > 0);
  assert.ok(activeStatus.flashIntensity > 0);
  trib.dispose();
});
