/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import {
  CANONICAL_BIOME_DUNGEONS,
  PVP_ARENA_LANDMARK,
  type BiomeDungeonDefinition,
} from './dungeonArenaSystem';

export interface DungeonArena3DVisualsRig {
  rootGroup: THREE.Group;
  portalGroups: Map<string, THREE.Group>;
  arenaGroup: THREE.Group;
  interactables: THREE.Object3D[];
  update: (deltaSec: number, elapsedSec: number) => void;
  dispose: () => void;
}

export interface CreateDungeonArena3DRigOptions {
  groundHeightAt?: (x: number, z: number) => number;
}

function buildCompositeDungeonPortal(
  dungeon: BiomeDungeonDefinition,
  groundY: number,
  sharedGeometries: THREE.BufferGeometry[],
  ownedMaterials: THREE.Material[]
): {
  group: THREE.Group;
  vortexRing: THREE.Mesh;
  innerDisc: THREE.Mesh;
  crownOrb: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.name = `DungeonPortal_${dungeon.id}`;
  group.position.set(dungeon.x, groundY, dungeon.z);
  group.userData = {
    landmarkKind: 'dungeon_portal',
    dungeonId: dungeon.id,
    dungeonName: dungeon.name,
  };

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x262d3d,
    roughness: 0.86,
    metalness: 0.14,
  });
  const trimMetalMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.28,
    metalness: 0.85,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: dungeon.accentColorHex,
    emissive: dungeon.accentColorHex,
    emissiveIntensity: 0.72,
    roughness: 0.2,
    metalness: 0.55,
  });
  const portalCoreMat = new THREE.MeshStandardMaterial({
    color: dungeon.accentColorHex,
    emissive: dungeon.accentColorHex,
    emissiveIntensity: 0.95,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    roughness: 0.15,
    metalness: 0.3,
    side: THREE.DoubleSide,
  });
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x050810,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  ownedMaterials.push(stoneMat, trimMetalMat, accentMat, portalCoreMat, shadowMat);

  // Part 1: Ground contact shadow disc (anti-Z-fighting offset)
  const contactGeo = new THREE.CircleGeometry(5.2, 24);
  const contactMesh = new THREE.Mesh(contactGeo, shadowMat);
  contactMesh.rotation.x = -Math.PI / 2;
  contactMesh.position.y = 0.03;
  group.add(contactMesh);

  // Part 2: Stepped octagonal stone plinth
  const plinthGeo = new THREE.CylinderGeometry(3.8, 4.4, 0.75, 8);
  const plinth = new THREE.Mesh(plinthGeo, stoneMat);
  plinth.position.y = 0.375;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Part 3 & 4: Twin beveled monolith pillars
  const pillarGeo = new THREE.BoxGeometry(1.15, 6.2, 1.3);
  const leftPillar = new THREE.Mesh(pillarGeo, stoneMat);
  leftPillar.position.set(-2.3, 3.85, 0);
  leftPillar.castShadow = true;
  leftPillar.receiveShadow = true;
  group.add(leftPillar);

  const rightPillar = new THREE.Mesh(pillarGeo, stoneMat);
  rightPillar.position.set(2.3, 3.85, 0);
  rightPillar.castShadow = true;
  rightPillar.receiveShadow = true;
  group.add(rightPillar);

  // Part 5: Forged metallic arch lintel
  const lintelGeo = new THREE.BoxGeometry(6.4, 0.95, 1.55);
  const lintel = new THREE.Mesh(lintelGeo, trimMetalMat);
  lintel.position.set(0, 7.1, 0);
  lintel.castShadow = true;
  group.add(lintel);

  // Part 6: Rotating arcane vortex ring
  const vortexGeo = new THREE.TorusGeometry(2.05, 0.16, 10, 28);
  const vortexRing = new THREE.Mesh(vortexGeo, accentMat);
  vortexRing.position.set(0, 3.85, 0);
  group.add(vortexRing);

  // Part 7: Inner glowing portal energy disc
  const discGeo = new THREE.CircleGeometry(1.88, 24);
  const innerDisc = new THREE.Mesh(discGeo, portalCoreMat);
  innerDisc.position.set(0, 3.85, 0);
  group.add(innerDisc);

  // Part 8: Floating sovereign boss crystal crest
  const orbGeo = new THREE.OctahedronGeometry(0.62, 0);
  const crownOrb = new THREE.Mesh(orbGeo, accentMat);
  crownOrb.position.set(0, 8.65, 0);
  group.add(crownOrb);

  sharedGeometries.push(contactGeo, plinthGeo, pillarGeo, lintelGeo, vortexGeo, discGeo, orbGeo);

  return { group, vortexRing, innerDisc, crownOrb };
}

function buildCompositePvpArenaRing(
  groundY: number,
  sharedGeometries: THREE.BufferGeometry[],
  ownedMaterials: THREE.Material[]
): {
  group: THREE.Group;
  duelCrownRing: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.name = `PvpArenaRing_${PVP_ARENA_LANDMARK.id}`;
  group.position.set(PVP_ARENA_LANDMARK.x, groundY, PVP_ARENA_LANDMARK.z);
  group.userData = {
    landmarkKind: 'pvp_arena',
    arenaId: PVP_ARENA_LANDMARK.id,
    arenaName: PVP_ARENA_LANDMARK.name,
  };

  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x1e2433,
    roughness: 0.85,
    metalness: 0.16,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.3,
    metalness: 0.82,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: PVP_ARENA_LANDMARK.accentColorHex,
    emissive: PVP_ARENA_LANDMARK.accentColorHex,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.5,
  });
  const bannerCyanMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.45,
    roughness: 0.5,
    metalness: 0.2,
  });
  const ringInlayMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.38,
    roughness: 0.35,
    metalness: 0.7,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  ownedMaterials.push(obsidianMat, bronzeMat, crimsonMat, bannerCyanMat, ringInlayMat);

  // Part 1: Stepped coliseum terrace base
  const terraceGeo = new THREE.CylinderGeometry(8.2, 9.0, 0.55, 24);
  const terrace = new THREE.Mesh(terraceGeo, obsidianMat);
  terrace.position.y = 0.275;
  terrace.receiveShadow = true;
  group.add(terrace);

  // Part 2: Inlaid bronze dueling ring (elevated >= 0.03 to prevent Z-fighting)
  const inlayGeo = new THREE.RingGeometry(5.6, 6.2, 32);
  const inlay = new THREE.Mesh(inlayGeo, ringInlayMat);
  inlay.rotation.x = -Math.PI / 2;
  inlay.position.y = 0.58;
  group.add(inlay);

  // Parts 3–6: 4 cardinal ward braziers with glowing cores
  const brazierBaseGeo = new THREE.CylinderGeometry(0.55, 0.78, 2.4, 6);
  const brazierFlameGeo = new THREE.OctahedronGeometry(0.45, 0);
  const cardinalAngles = [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2];
  for (let i = 0; i < cardinalAngles.length; i++) {
    const a = cardinalAngles[i];
    const bx = Math.cos(a) * 7.2;
    const bz = Math.sin(a) * 7.2;
    const base = new THREE.Mesh(brazierBaseGeo, bronzeMat);
    base.position.set(bx, 1.75, bz);
    base.castShadow = true;
    group.add(base);

    const flame = new THREE.Mesh(brazierFlameGeo, i % 2 === 0 ? crimsonMat : bannerCyanMat);
    flame.position.set(bx, 3.35, bz);
    group.add(flame);
  }

  // Part 7 & 8: Opposing Red vs Cyan challenger standard masts
  const mastGeo = new THREE.CylinderGeometry(0.14, 0.18, 6.4, 8);
  const flagGeo = new THREE.BoxGeometry(1.7, 1.05, 0.08);
  const redMast = new THREE.Mesh(mastGeo, bronzeMat);
  redMast.position.set(-7.6, 3.4, 0);
  group.add(redMast);
  const redFlag = new THREE.Mesh(flagGeo, crimsonMat);
  redFlag.position.set(-6.7, 5.7, 0);
  group.add(redFlag);

  const cyanMast = new THREE.Mesh(mastGeo, bronzeMat);
  cyanMast.position.set(7.6, 3.4, 0);
  group.add(cyanMast);
  const cyanFlag = new THREE.Mesh(flagGeo, bannerCyanMat);
  cyanFlag.position.set(6.7, 5.7, 0);
  group.add(cyanFlag);

  // Part 9: Floating Duel Crown Halo overhead
  const crownGeo = new THREE.TorusGeometry(4.6, 0.14, 10, 36);
  const duelCrownRing = new THREE.Mesh(crownGeo, crimsonMat);
  duelCrownRing.rotation.x = Math.PI / 2;
  duelCrownRing.position.y = 6.2;
  group.add(duelCrownRing);

  sharedGeometries.push(
    terraceGeo,
    inlayGeo,
    brazierBaseGeo,
    brazierFlameGeo,
    mastGeo,
    flagGeo,
    crownGeo
  );

  return { group, duelCrownRing };
}

/**
 * Creates the 3D Biome Dungeon Portals and Live PvP Arena Ring rig
 * with zero-GC per-frame animation and full GPU disposal.
 */
export function createDungeonArena3DVisualsRig(
  options: CreateDungeonArena3DRigOptions = {}
): DungeonArena3DVisualsRig {
  const groundHeightAt = options.groundHeightAt ?? (() => 0);
  const rootGroup = new THREE.Group();
  rootGroup.name = 'DungeonArenaLandmarksRoot';

  const portalGroups = new Map<string, THREE.Group>();
  const interactables: THREE.Object3D[] = [];
  const sharedGeometries: THREE.BufferGeometry[] = [];
  const ownedMaterials: THREE.Material[] = [];

  const animatedPortals: Array<{
    vortexRing: THREE.Mesh;
    innerDisc: THREE.Mesh;
    crownOrb: THREE.Mesh;
    phaseOffset: number;
  }> = [];

  CANONICAL_BIOME_DUNGEONS.forEach((dungeon, idx) => {
    const gy = groundHeightAt(dungeon.x, dungeon.z);
    const built = buildCompositeDungeonPortal(dungeon, gy, sharedGeometries, ownedMaterials);
    rootGroup.add(built.group);
    portalGroups.set(dungeon.id, built.group);
    interactables.push(built.group);
    animatedPortals.push({
      vortexRing: built.vortexRing,
      innerDisc: built.innerDisc,
      crownOrb: built.crownOrb,
      phaseOffset: idx * 1.4,
    });
  });

  const arenaY = groundHeightAt(PVP_ARENA_LANDMARK.x, PVP_ARENA_LANDMARK.z);
  const arenaBuilt = buildCompositePvpArenaRing(arenaY, sharedGeometries, ownedMaterials);
  rootGroup.add(arenaBuilt.group);
  interactables.push(arenaBuilt.group);

  const update = (deltaSec: number, elapsedSec: number): void => {
    const dt = Math.min(0.1, Math.max(0, deltaSec));
    for (let i = 0; i < animatedPortals.length; i++) {
      const p = animatedPortals[i];
      p.vortexRing.rotation.z += dt * 0.9;
      p.crownOrb.rotation.y += dt * 1.3;
      p.crownOrb.position.y = 8.65 + Math.sin(elapsedSec * 2.1 + p.phaseOffset) * 0.28;
      const pulseScale = 0.94 + Math.sin(elapsedSec * 2.6 + p.phaseOffset) * 0.06;
      p.innerDisc.scale.set(pulseScale, pulseScale, 1);
    }
    arenaBuilt.duelCrownRing.rotation.z -= dt * 0.55;
    arenaBuilt.duelCrownRing.position.y = 6.2 + Math.sin(elapsedSec * 1.7) * 0.22;
  };

  const dispose = (): void => {
    for (const geo of sharedGeometries) {
      geo.dispose();
    }
    for (const mat of ownedMaterials) {
      mat.dispose();
    }
    rootGroup.clear();
    portalGroups.clear();
    interactables.length = 0;
  };

  return {
    rootGroup,
    portalGroups,
    arenaGroup: arenaBuilt.group,
    interactables,
    update,
    dispose,
  };
}
