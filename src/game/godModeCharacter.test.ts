/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GOD_FLIGHT_SPEC,
  GOD_IMMUNITY_DOMAINS,
  GOD_IMMUNITY_DOMAIN_SPECS,
  GOD_OMNI_ATTRIBUTES,
  GOD_OMNI_PILLAR_IDS,
  GOD_OMNI_PILLAR_SPECS,
  GOD_TELEPORT_SPEC,
  applyGodImmunityToIncomingEffect,
  buildMaxedGodCharacterBundle,
  computeNextGodFlightKinematics,
  evaluateGodCharacterImmunity,
  evaluateGodFlightPermission,
  evaluateGodOmniAttribute,
  evaluateGodTeleportPermission,
  executeGodTeleportJump,
  getGodOmniAttributesByPillar,
} from './godModeCharacter';
import { PRIMARY_ADMIN_EMAIL } from './adminModeration';
import {
  CULTIVATION_MANUALS,
  CULTIVATION_PATH_LIST,
  CULTIVATION_REALMS,
  MYSTICAL_POWER_SKILLS,
} from './cultivationMath';
import { MAX_CASTLE_LEVEL, MAX_CASTLE_TROOP_CAPACITY } from './math';
import { evaluateVipSubscription } from './vipSubscription';

test('evaluateGodCharacterImmunity grants all 12 immunity domains and 100 Omni-Attributes across 5 Divine Pillars exclusively to creatergame31@gmail.com', () => {
  const rootImmunity = evaluateGodCharacterImmunity(PRIMARY_ADMIN_EMAIL, true);
  assert.equal(rootImmunity.isRootGodAccount, true);
  assert.equal(rootImmunity.immuneToAllThings, true);
  assert.equal(rootImmunity.incomingDamageMultiplier, 0);
  assert.equal(rootImmunity.tribulationDamageMultiplier, 0);
  assert.equal(rootImmunity.activeImmunities.length, 12);
  assert.equal(GOD_IMMUNITY_DOMAIN_SPECS.length, 12);
  assert.equal(rootImmunity.activeOmniAttributesCount, 100);
  assert.equal(rootImmunity.activeOmniPillarsCount, 5);
  assert.equal(rootImmunity.omniAttributes.length, 100);
  assert.equal(GOD_OMNI_ATTRIBUTES.length, 100);
  assert.equal(GOD_OMNI_PILLAR_SPECS.length, 5);

  // Verify each of the 5 Divine Pillars has exactly 20 unique Omni-Attributes
  const uniqueIds = new Set(GOD_OMNI_ATTRIBUTES.map((a) => a.id));
  const uniqueNames = new Set(GOD_OMNI_ATTRIBUTES.map((a) => a.name));
  assert.equal(uniqueIds.size, 100);
  assert.equal(uniqueNames.size, 100);

  for (const pillarId of GOD_OMNI_PILLAR_IDS) {
    const pillarAttrs = getGodOmniAttributesByPillar(pillarId);
    assert.equal(pillarAttrs.length, 20, `Expected 20 Omni-Attributes in pillar ${pillarId}`);
  }

  // Spot-check canonical attributes across all 5 pillars via evaluateGodOmniAttribute
  for (const sampleName of [
    'Omnipotent',
    'Omnific',
    'Omniconquering',
    'Omniscient',
    'Omniprohetic',
    'Omniscrutinizing',
    'Omnipresent',
    'Omnitemporal',
    'Omniabiding',
    'Omnibenevolent',
    'Omnijust',
    'Omnimoral',
    'Omnivolent',
    'Omnimalevolent',
    'Omnidestructive',
    'Omnidivine',
  ]) {
    const activeCheck = evaluateGodOmniAttribute(PRIMARY_ADMIN_EMAIL, sampleName, true);
    assert.equal(activeCheck.found, true, `Expected ${sampleName} in GOD_OMNI_ATTRIBUTES`);
    assert.equal(activeCheck.active, true, `Expected ${sampleName} active for root owner`);

    const outsiderCheck = evaluateGodOmniAttribute('player@voxelrealms.example', sampleName, true);
    assert.equal(outsiderCheck.found, true);
    assert.equal(outsiderCheck.active, false);
  }

  // Case-insensitive and whitespace-trimmed match for primary owner
  const normalizedRoot = evaluateGodCharacterImmunity('  CREATERGAME31@GMAIL.COM ', true);
  assert.equal(normalizedRoot.immuneToAllThings, true);
  assert.equal(normalizedRoot.activeOmniAttributesCount, 100);

  // Disabled godmode pauses active immunity and omni-attributes cleanly
  const pausedRoot = evaluateGodCharacterImmunity(PRIMARY_ADMIN_EMAIL, false);
  assert.equal(pausedRoot.isRootGodAccount, true);
  assert.equal(pausedRoot.immuneToAllThings, false);
  assert.equal(pausedRoot.activeOmniAttributesCount, 0);
  assert.equal(pausedRoot.incomingDamageMultiplier, 1);

  // Fail-closed for all other emails
  for (const outsider of ['player@voxelrealms.example', 'admin@gmail.com', '', null, undefined]) {
    const res = evaluateGodCharacterImmunity(outsider, true);
    assert.equal(res.isRootGodAccount, false);
    assert.equal(res.immuneToAllThings, false);
    assert.equal(res.activeImmunities.length, 0);
    assert.equal(res.activeOmniAttributesCount, 0);
    assert.equal(res.omniAttributes.length, 0);
    assert.equal(res.incomingDamageMultiplier, 1);
  }
});

test('applyGodImmunityToIncomingEffect nullifies every domain for creatergame31@gmail.com and passes through for others', () => {
  for (const domain of GOD_IMMUNITY_DOMAINS) {
    const blocked = applyGodImmunityToIncomingEffect(PRIMARY_ADMIN_EMAIL, {
      domain,
      magnitude: 999_999_999_999n,
      sourceLabel: 'Void Leviathan Apocalypse',
    });
    assert.equal(blocked.blocked, true);
    assert.equal(blocked.effectiveMagnitude, 0n);
    assert.equal(blocked.statusApplied, false);
    assert.equal(blocked.immunityDomain, domain);

    const outsider = applyGodImmunityToIncomingEffect('chronos.titan@voxelrealms.example', {
      domain,
      magnitude: 50_000n,
      sourceLabel: 'Void Leviathan Apocalypse',
    });
    assert.equal(outsider.blocked, false);
    assert.equal(outsider.effectiveMagnitude, 50_000n);
    assert.equal(outsider.statusApplied, true);
  }
});

test('buildMaxedGodCharacterBundle creates a fully maxed-out Lv.100 / Realm 22 L9 / 1,000T / VIP 3 / 100 Omni-Attribute Sovereign bundle', () => {
  const bundle = buildMaxedGodCharacterBundle();

  assert.equal(bundle.accountEmail, 'creatergame31@gmail.com');
  assert.equal(bundle.castleLevel, MAX_CASTLE_LEVEL);
  assert.equal(bundle.castleLevel, 100);
  assert.equal(bundle.immunity.immuneToAllThings, true);
  assert.equal(bundle.immunity.activeOmniAttributesCount, 100);
  assert.equal(bundle.immunity.activeOmniPillarsCount, 5);
  assert.equal(bundle.appearance.armorTier, 20);
  assert.equal(bundle.appearance.adminSpeciesSwitchApproved, true);

  // Troops sum strictly to MAX_CASTLE_TROOP_CAPACITY (1,000T T20 forces)
  const totalTroops =
    (bundle.troops.shieldbearer_t20 ?? 0n) +
    (bundle.troops.shooter_t20 ?? 0n) +
    (bundle.troops.bomber_t20 ?? 0n);
  assert.equal(totalTroops, MAX_CASTLE_TROOP_CAPACITY);
  assert.equal(totalTroops, 1_000_000_000_000_000n);

  // Treasury maxed across all 6 core supplies
  assert.equal(bundle.resources.diamond, 999_999_999_999_999n);
  assert.equal(bundle.resources.wood, 999_999_999_999_999n);

  // Cultivation maxed across all 5 core paths + 3 specialty paths, Realm 59 (D20), Layer 15, 15 Manuals, 4 Skills, 12 Daos
  const maxRealmIdx = CULTIVATION_REALMS.length - 1;
  assert.equal(maxRealmIdx, 59);
  assert.equal(bundle.cultivation.currentRealmIndex, maxRealmIdx);
  assert.equal(bundle.cultivation.currentLayer, 15);
  for (const path of CULTIVATION_PATH_LIST) {
    assert.equal(bundle.cultivation.paths[path].realmIndex, maxRealmIdx);
    assert.equal(bundle.cultivation.paths[path].layer, 15);
  }
  assert.equal(bundle.cultivation.specialtyPaths?.bloodline?.realmIndex, maxRealmIdx);
  assert.equal(bundle.cultivation.specialtyPaths?.array?.realmIndex, maxRealmIdx);
  assert.equal(bundle.cultivation.specialtyPaths?.karma?.realmIndex, maxRealmIdx);
  assert.equal(Object.keys(bundle.cultivation.ownedManuals).length, CULTIVATION_MANUALS.length);
  for (const manual of CULTIVATION_MANUALS) {
    assert.equal(bundle.cultivation.ownedManuals[manual.id].level, manual.maxLevel);
  }
  assert.equal(bundle.cultivation.learnedMysticalSkills?.length, MYSTICAL_POWER_SKILLS.length);
  assert.equal(bundle.cultivation.masteredGreatDaos, 12);
  assert.equal(bundle.cultivation.rootPurityPct, 100);
  assert.equal(bundle.cultivation.selectedRoot, 'chaos');
  assert.equal(bundle.cultivation.karma?.alignment, 'gold_justice');
  assert.equal(bundle.cultivation.karma?.karmaValue, 100_000);

  // VIP 3 + Loyalty Lv. 15 verified via evaluateVipSubscription
  const vipEval = evaluateVipSubscription(bundle.vipState, '2026-11-17');
  assert.equal(vipEval.tierConfig.id, 'celestial_sovereign');
  assert.equal(vipEval.tierConfig.rank, 3);
  assert.equal(vipEval.isActiveSubscriber, true);
  assert.equal(vipEval.vipLoyaltyLevel, 15);

  // Heroes all maxed at Lv.999, 5-star Divine
  assert.ok(bundle.heroes.length > 0);
  for (const hero of bundle.heroes) {
    assert.equal(hero.level, 999);
    assert.equal(hero.star, 5);
    assert.equal(hero.rarity, 'divine');
  }
});

test('evaluateGodFlightPermission and computeNextGodFlightKinematics grant 2.5x Sovereign Divine Flight exclusively to creatergame31@gmail.com', () => {
  const rootFlight = evaluateGodFlightPermission(PRIMARY_ADMIN_EMAIL, true);
  assert.equal(rootFlight.allowed, true);
  assert.equal(rootFlight.isRootGodAccount, true);
  assert.equal(rootFlight.flightSpeedMultiplier, 2.5);
  assert.equal(rootFlight.maxAltitude, 45.0);
  assert.equal(rootFlight.defaultCruiseAltitude, 8.5);
  assert.deepEqual(rootFlight.linkedOmniAttributeIds, GOD_FLIGHT_SPEC.linkedOmniAttributeIds);

  // Fail-closed for non-root or when Godmode is disabled
  const outsiderFlight = evaluateGodFlightPermission('player@voxelrealms.example', true);
  assert.equal(outsiderFlight.allowed, false);
  assert.equal(outsiderFlight.flightSpeedMultiplier, 1.0);
  assert.equal(outsiderFlight.maxAltitude, 0);

  const disabledGodmodeFlight = evaluateGodFlightPermission(PRIMARY_ADMIN_EMAIL, false);
  assert.equal(disabledGodmodeFlight.allowed, false);
  assert.equal(disabledGodmodeFlight.isRootGodAccount, true);

  // Airborne kinematics for creatergame31@gmail.com: 2.5x horizontal speed + Citadel wall bypass
  const airborneStep = computeNextGodFlightKinematics({
    currentX: 0,
    currentY: 8.5,
    currentZ: 10,
    moveInputX: 0,
    moveInputZ: -1,
    verticalInput: 1,
    cameraOrbitAngle: 0,
    dt: 0.1,
    isFlying: true,
    targetAltitude: 8.5,
    permission: rootFlight,
  });
  assert.equal(airborneStep.isAirborne, true);
  assert.equal(airborneStep.bypassesCitadelWalls, true);
  assert.equal(airborneStep.effectiveSpeedMultiplier, 2.5);
  assert.ok(airborneStep.nextY > 8.5, 'Expected ascending verticalInput to increase altitude');
  assert.ok(Math.abs(airborneStep.nextZ - (10 - 14 * 2.5 * 0.1)) < 1e-6);

  // Outsider attempting to fly remains grounded at 1.0x speed without Citadel wall bypass
  const outsiderStep = computeNextGodFlightKinematics({
    currentX: 0,
    currentY: 0,
    currentZ: 10,
    moveInputX: 0,
    moveInputZ: -1,
    verticalInput: 1,
    cameraOrbitAngle: 0,
    dt: 0.1,
    isFlying: true,
    targetAltitude: 20,
    permission: outsiderFlight,
  });
  assert.equal(outsiderStep.isAirborne, false);
  assert.equal(outsiderStep.bypassesCitadelWalls, false);
  assert.equal(outsiderStep.effectiveSpeedMultiplier, 1.0);
  assert.equal(outsiderStep.nextY, 0);
});

test('evaluateGodTeleportPermission and executeGodTeleportJump grant instantaneous Sovereign Divine Teleportation exclusively to creatergame31@gmail.com', () => {
  const rootTeleport = evaluateGodTeleportPermission(PRIMARY_ADMIN_EMAIL, true);
  assert.equal(rootTeleport.allowed, true);
  assert.equal(rootTeleport.isRootGodAccount, true);
  assert.equal(rootTeleport.cooldownMs, 0);
  assert.equal(rootTeleport.forwardBlinkMeters, 12.0);
  assert.equal(GOD_TELEPORT_SPEC.waypoints.length, 8);
  assert.deepEqual(rootTeleport.linkedOmniAttributeIds, GOD_TELEPORT_SPEC.linkedOmniAttributeIds);

  // Fail-closed for non-root or when Godmode is disabled
  const outsiderTeleport = evaluateGodTeleportPermission('player@voxelrealms.example', true);
  assert.equal(outsiderTeleport.allowed, false);
  const pausedRootTeleport = evaluateGodTeleportPermission(PRIMARY_ADMIN_EMAIL, false);
  assert.equal(pausedRootTeleport.allowed, false);

  // Waypoint jump for creatergame31@gmail.com
  const waypointJump = executeGodTeleportJump({
    currentX: 0,
    currentY: 0,
    currentZ: 18,
    mode: 'waypoint',
    waypointId: 'ender_titan_arena',
    permission: rootTeleport,
  });
  assert.equal(waypointJump.teleported, true);
  assert.equal(waypointJump.nextX, 24);
  assert.equal(waypointJump.nextY, 8.5);
  assert.equal(waypointJump.nextZ, -24);
  assert.equal(waypointJump.destinationLabel, '🐉 Apex World Boss Arena (Lv.1000 Titan)');
  assert.ok(waypointJump.distanceMovedMeters > 45);

  // Forward blink jump (+12m along facing angle 0 => +12m on Z)
  const blinkJump = executeGodTeleportJump({
    currentX: 4,
    currentY: 8.5,
    currentZ: 10,
    facingAngleRad: 0,
    mode: 'forward_blink',
    permission: rootTeleport,
  });
  assert.equal(blinkJump.teleported, true);
  assert.equal(blinkJump.nextX, 4);
  assert.equal(blinkJump.nextY, 8.5);
  assert.equal(blinkJump.nextZ, 22);
  assert.equal(blinkJump.distanceMovedMeters, 12);

  // Verify movement beyond the old 36m spawn barrier is completely unrestricted across the open world
  const beyondSpawnStep = computeNextGodFlightKinematics({
    currentX: 0,
    currentY: 0,
    currentZ: 35.5,
    moveInputX: 0,
    moveInputZ: 1,
    verticalInput: 0,
    cameraOrbitAngle: 0,
    dt: 0.25,
    isFlying: false,
    targetAltitude: 0,
    permission: evaluateGodFlightPermission('player@voxelrealms.example', false),
  });
  assert.ok(
    beyondSpawnStep.nextZ > 36,
    `Expected player to walk freely past z=36 spawn area without barrier, got z=${beyondSpawnStep.nextZ}`
  );

  // Custom coordinates jump beyond spawn (500m, -500m) succeeds without 36m barrier
  const openWorldJump = executeGodTeleportJump({
    currentX: 0,
    currentY: 0,
    currentZ: 18,
    mode: 'coordinates',
    targetX: 500,
    targetY: 25,
    targetZ: -500,
    permission: rootTeleport,
  });
  assert.equal(openWorldJump.teleported, true);
  assert.equal(openWorldJump.nextX, 500);
  assert.equal(openWorldJump.nextY, 25);
  assert.equal(openWorldJump.nextZ, -500);

  // Custom coordinates jump beyond 100 km continental bound is clamped to safe continental bounds
  const coordJump = executeGodTeleportJump({
    currentX: 0,
    currentY: 0,
    currentZ: 0,
    mode: 'coordinates',
    targetX: 250_000,
    targetY: 99,
    targetZ: -250_000,
    permission: rootTeleport,
  });
  assert.equal(coordJump.teleported, true);
  assert.equal(coordJump.nextX, GOD_TELEPORT_SPEC.maxWorldBoundXZ);
  assert.equal(coordJump.nextY, GOD_FLIGHT_SPEC.maxAltitude);
  assert.equal(coordJump.nextZ, -GOD_TELEPORT_SPEC.maxWorldBoundXZ);

  // Outsider attempting to teleport fails closed at original coordinates
  const outsiderJump = executeGodTeleportJump({
    currentX: 2,
    currentY: 0,
    currentZ: 14,
    mode: 'waypoint',
    waypointId: 'citadel_spire',
    permission: outsiderTeleport,
  });
  assert.equal(outsiderJump.teleported, false);
  assert.equal(outsiderJump.nextX, 2);
  assert.equal(outsiderJump.nextY, 0);
  assert.equal(outsiderJump.nextZ, 14);
  assert.equal(outsiderJump.distanceMovedMeters, 0);
});
