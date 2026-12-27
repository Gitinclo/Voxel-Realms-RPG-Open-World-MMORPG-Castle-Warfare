/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import {
  CANONICAL_SECRET_REALMS,
  IMMORTAL_ASSEMBLY_LANDMARK,
  type SecretRealmDefinition,
} from './secretRealmsAuctionSystem';

export interface SecretRealms3DVisualsRig {
  rootGroup: THREE.Group;
  obeliskGroups: Map<string, THREE.Group>;
  assemblySpireGroup: THREE.Group;
  interactables: THREE.Object3D[];
  update: (deltaSec: number, elapsedSec: number) => void;
  dispose: () => void;
}

export interface CreateSecretRealms3DRigOptions {
  groundHeightAt?: (x: number, z: number) => number;
}

function buildCompositeSecretRealmObelisk(
  realm: SecretRealmDefinition,
  groundY: number,
  sharedGeometries: THREE.BufferGeometry[],
  ownedMaterials: THREE.Material[]
): {
  group: THREE.Group;
  outerRuneRing: THREE.Mesh;
  innerRuneRing: THREE.Mesh;
  relicCrystal: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.name = `SecretRealmObelisk_${realm.id}`;
  group.position.set(realm.x, groundY, realm.z);
  group.userData = {
    landmarkKind: 'secret_realm_obelisk',
    realmId: realm.id,
    realmName: realm.name,
  };

  const slateMat = new THREE.MeshStandardMaterial({
    color: 0x1d2436,
    roughness: 0.85,
    metalness: 0.18,
  });
  const giltMat = new THREE.MeshStandardMaterial({
    color: 0xd4a359,
    roughness: 0.3,
    metalness: 0.82,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: realm.accentColorHex,
    emissive: realm.accentColorHex,
    emissiveIntensity: 0.78,
    roughness: 0.18,
    metalness: 0.5,
  });
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x050810,
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  ownedMaterials.push(slateMat, giltMat, accentMat, shadowMat);

  // Part 1: Ground contact shadow disc
  const contactGeo = new THREE.CircleGeometry(4.6, 20);
  const contactMesh = new THREE.Mesh(contactGeo, shadowMat);
  contactMesh.rotation.x = -Math.PI / 2;
  contactMesh.position.y = 0.03;
  group.add(contactMesh);

  // Part 2: Tiered hexagonal altar base
  const baseGeo = new THREE.CylinderGeometry(3.2, 3.85, 0.7, 6);
  const base = new THREE.Mesh(baseGeo, slateMat);
  base.position.y = 0.35;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Part 3: Upper gilt plinth collar
  const collarGeo = new THREE.CylinderGeometry(2.15, 2.55, 0.42, 6);
  const collar = new THREE.Mesh(collarGeo, giltMat);
  collar.position.y = 0.9;
  collar.castShadow = true;
  group.add(collar);

  // Parts 4–6: Three tapered rune monoliths flanking the rift core
  const monolithGeo = new THREE.CylinderGeometry(0.28, 0.52, 5.4, 5);
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3;
    const pillar = new THREE.Mesh(monolithGeo, slateMat);
    pillar.position.set(Math.cos(angle) * 1.85, 3.4, Math.sin(angle) * 1.85);
    pillar.rotation.z = -Math.cos(angle) * 0.08;
    pillar.rotation.x = Math.sin(angle) * 0.08;
    pillar.castShadow = true;
    group.add(pillar);
  }

  // Part 7: Outer tilted Dao array ring
  const outerRingGeo = new THREE.TorusGeometry(2.45, 0.11, 8, 30);
  const outerRuneRing = new THREE.Mesh(outerRingGeo, accentMat);
  outerRuneRing.position.set(0, 4.4, 0);
  outerRuneRing.rotation.x = Math.PI / 3;
  group.add(outerRuneRing);

  // Part 8: Inner counter-rotating gilt astrolabe ring
  const innerRingGeo = new THREE.TorusGeometry(1.55, 0.09, 8, 24);
  const innerRuneRing = new THREE.Mesh(innerRingGeo, giltMat);
  innerRuneRing.position.set(0, 4.4, 0);
  innerRuneRing.rotation.y = Math.PI / 4;
  group.add(innerRuneRing);

  // Part 9: Floating Dao Relic octahedron crystal core
  const crystalGeo = new THREE.OctahedronGeometry(0.75, 0);
  const relicCrystal = new THREE.Mesh(crystalGeo, accentMat);
  relicCrystal.position.set(0, 4.4, 0);
  group.add(relicCrystal);

  sharedGeometries.push(
    contactGeo,
    baseGeo,
    collarGeo,
    monolithGeo,
    outerRingGeo,
    innerRingGeo,
    crystalGeo
  );

  return { group, outerRuneRing, innerRuneRing, relicCrystal };
}

function buildCompositeImmortalAssemblySpire(
  groundY: number,
  sharedGeometries: THREE.BufferGeometry[],
  ownedMaterials: THREE.Material[]
): {
  group: THREE.Group;
  astrolabeOuter: THREE.Mesh;
  astrolabeInner: THREE.Mesh;
  crownBeacon: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.name = `ImmortalAssemblySpire_${IMMORTAL_ASSEMBLY_LANDMARK.id}`;
  group.position.set(IMMORTAL_ASSEMBLY_LANDMARK.x, groundY, IMMORTAL_ASSEMBLY_LANDMARK.z);
  group.userData = {
    landmarkKind: 'immortal_assembly_spire',
    spireId: IMMORTAL_ASSEMBLY_LANDMARK.id,
    spireName: IMMORTAL_ASSEMBLY_LANDMARK.name,
  };

  const jadeStoneMat = new THREE.MeshStandardMaterial({
    color: 0x163832,
    roughness: 0.72,
    metalness: 0.22,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.24,
    metalness: 0.86,
  });
  const celestialMat = new THREE.MeshStandardMaterial({
    color: IMMORTAL_ASSEMBLY_LANDMARK.accentColorHex,
    emissive: IMMORTAL_ASSEMBLY_LANDMARK.accentColorHex,
    emissiveIntensity: 0.88,
    roughness: 0.16,
    metalness: 0.48,
  });
  const inlayMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.65,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  ownedMaterials.push(jadeStoneMat, brassMat, celestialMat, inlayMat);

  // Part 1: Stepped jade pavilion dais
  const daisGeo = new THREE.CylinderGeometry(5.6, 6.4, 0.75, 12);
  const dais = new THREE.Mesh(daisGeo, jadeStoneMat);
  dais.position.y = 0.375;
  dais.receiveShadow = true;
  dais.castShadow = true;
  group.add(dais);

  // Part 2: Celestial floor compass inlay (anti-Z-fighting elevation)
  const compassGeo = new THREE.RingGeometry(3.4, 4.1, 24);
  const compass = new THREE.Mesh(compassGeo, inlayMat);
  compass.rotation.x = -Math.PI / 2;
  compass.position.y = 0.78;
  group.add(compass);

  // Part 3: Central sculpted jade obelisk spire
  const spireGeo = new THREE.CylinderGeometry(0.62, 1.45, 9.2, 8);
  const spire = new THREE.Mesh(spireGeo, jadeStoneMat);
  spire.position.y = 5.35;
  spire.castShadow = true;
  group.add(spire);

  // Parts 4–7: Four gilded incense pillars around the dais
  const pillarGeo = new THREE.CylinderGeometry(0.26, 0.36, 3.6, 6);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const p = new THREE.Mesh(pillarGeo, brassMat);
    p.position.set(Math.cos(a) * 4.4, 2.55, Math.sin(a) * 4.4);
    p.castShadow = true;
    group.add(p);
  }

  // Part 8: Outer floating brass astrolabe arc
  const outerGeo = new THREE.TorusGeometry(3.3, 0.14, 10, 36);
  const astrolabeOuter = new THREE.Mesh(outerGeo, brassMat);
  astrolabeOuter.position.y = 8.4;
  astrolabeOuter.rotation.x = Math.PI / 2.6;
  group.add(astrolabeOuter);

  // Part 9: Inner celestial gyro ring
  const innerGeo = new THREE.TorusGeometry(2.1, 0.11, 8, 28);
  const astrolabeInner = new THREE.Mesh(innerGeo, celestialMat);
  astrolabeInner.position.y = 8.4;
  astrolabeInner.rotation.y = Math.PI / 3;
  group.add(astrolabeInner);

  // Part 10: Celestial Immortal Assembly crown beacon
  const beaconGeo = new THREE.OctahedronGeometry(0.92, 0);
  const crownBeacon = new THREE.Mesh(beaconGeo, celestialMat);
  crownBeacon.position.y = 10.9;
  group.add(crownBeacon);

  sharedGeometries.push(daisGeo, compassGeo, spireGeo, pillarGeo, outerGeo, innerGeo, beaconGeo);

  return { group, astrolabeOuter, astrolabeInner, crownBeacon };
}

/**
 * Creates the 3D Procedural Secret Realm Obelisk Rifts and Celestial Immortal Assembly Spire
 * with zero-GC per-frame animation and full GPU disposal.
 */
export function createSecretRealms3DVisualsRig(
  options: CreateSecretRealms3DRigOptions = {}
): SecretRealms3DVisualsRig {
  const groundHeightAt = options.groundHeightAt ?? (() => 0);
  const rootGroup = new THREE.Group();
  rootGroup.name = 'SecretRealmsAssemblyLandmarksRoot';

  const obeliskGroups = new Map<string, THREE.Group>();
  const interactables: THREE.Object3D[] = [];
  const sharedGeometries: THREE.BufferGeometry[] = [];
  const ownedMaterials: THREE.Material[] = [];

  const animatedObelisks: Array<{
    outerRuneRing: THREE.Mesh;
    innerRuneRing: THREE.Mesh;
    relicCrystal: THREE.Mesh;
    phaseOffset: number;
  }> = [];

  CANONICAL_SECRET_REALMS.forEach((realm, idx) => {
    const gy = groundHeightAt(realm.x, realm.z);
    const built = buildCompositeSecretRealmObelisk(realm, gy, sharedGeometries, ownedMaterials);
    rootGroup.add(built.group);
    obeliskGroups.set(realm.id, built.group);
    interactables.push(built.group);
    animatedObelisks.push({
      outerRuneRing: built.outerRuneRing,
      innerRuneRing: built.innerRuneRing,
      relicCrystal: built.relicCrystal,
      phaseOffset: idx * 1.7,
    });
  });

  const spireY = groundHeightAt(IMMORTAL_ASSEMBLY_LANDMARK.x, IMMORTAL_ASSEMBLY_LANDMARK.z);
  const spireBuilt = buildCompositeImmortalAssemblySpire(spireY, sharedGeometries, ownedMaterials);
  rootGroup.add(spireBuilt.group);
  interactables.push(spireBuilt.group);

  const update = (deltaSec: number, elapsedSec: number): void => {
    const dt = Math.min(0.1, Math.max(0, deltaSec));
    for (let i = 0; i < animatedObelisks.length; i++) {
      const ob = animatedObelisks[i];
      ob.outerRuneRing.rotation.z += dt * 0.72;
      ob.innerRuneRing.rotation.x -= dt * 1.1;
      ob.relicCrystal.rotation.y += dt * 1.45;
      ob.relicCrystal.position.y = 4.4 + Math.sin(elapsedSec * 2.2 + ob.phaseOffset) * 0.28;
    }
    spireBuilt.astrolabeOuter.rotation.z += dt * 0.45;
    spireBuilt.astrolabeInner.rotation.x -= dt * 0.85;
    spireBuilt.crownBeacon.rotation.y += dt * 1.25;
    spireBuilt.crownBeacon.position.y = 10.9 + Math.sin(elapsedSec * 1.8) * 0.3;
  };

  const dispose = (): void => {
    for (const geo of sharedGeometries) {
      geo.dispose();
    }
    for (const mat of ownedMaterials) {
      mat.dispose();
    }
    rootGroup.clear();
    obeliskGroups.clear();
    interactables.length = 0;
  };

  return {
    rootGroup,
    obeliskGroups,
    assemblySpireGroup: spireBuilt.group,
    interactables,
    update,
    dispose,
  };
}
