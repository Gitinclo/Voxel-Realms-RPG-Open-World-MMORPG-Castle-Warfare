/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Procedural 3D Cultivation Landmarks & Heavenly Tribulation VFX:
 * - Composite 7-part Spirit Vein Sanctuary & Pocket Realm Portal Arch
 * - Pooled zero-GC Heavenly Tribulation Lightning & Qi Barrier Dome
 */

import * as THREE from 'three';

export interface SpiritVeinLandmarkRig {
  group: THREE.Group;
  update: (dt: number, nowMs: number, zoneColorHex: number, isPocketRealmActive: boolean) => void;
  dispose: () => void;
}

export interface HeavenlyTribulationRig {
  group: THREE.Group;
  trigger: (boltCount: number, survived: boolean) => void;
  update: (
    dt: number,
    nowMs: number,
    playerX: number,
    playerY: number,
    playerZ: number
  ) => { active: boolean; skyDarkenFactor: number; flashIntensity: number };
  dispose: () => void;
}

/**
 * Builds a grounded 7-part composite Spirit Vein Sanctuary & Pocket Realm Portal Landmark.
 * Bottom-center pivoted at y = 0 with varied PBR roughness/metalness.
 */
export function createSpiritVeinSanctuaryLandmark(): SpiritVeinLandmarkRig {
  const group = new THREE.Group();
  group.name = 'SpiritVeinSanctuaryLandmark';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const daisGeo = new THREE.CylinderGeometry(3.4, 4.1, 0.5, 8);
  const daisMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.82,
    metalness: 0.14,
  });
  geometries.push(daisGeo);
  materials.push(daisMat);
  const dais = new THREE.Mesh(daisGeo, daisMat);
  dais.position.y = 0.25;
  dais.receiveShadow = true;
  dais.castShadow = true;
  group.add(dais);

  const runeRingGeo = new THREE.TorusGeometry(2.65, 0.08, 10, 32);
  const runeRingMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.85,
    roughness: 0.25,
    metalness: 0.6,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  geometries.push(runeRingGeo);
  materials.push(runeRingMat);
  const runeRing = new THREE.Mesh(runeRingGeo, runeRingMat);
  runeRing.rotation.x = Math.PI / 2;
  runeRing.position.y = 0.54;
  group.add(runeRing);

  const pillarGeo = new THREE.BoxGeometry(0.75, 5.2, 0.75);
  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.65,
    metalness: 0.28,
  });
  geometries.push(pillarGeo);
  materials.push(pillarMat);

  const leftPillar = new THREE.Mesh(pillarGeo, pillarMat);
  leftPillar.position.set(-2.2, 3.1, 0);
  leftPillar.castShadow = true;
  group.add(leftPillar);

  const rightPillar = new THREE.Mesh(pillarGeo, pillarMat);
  rightPillar.position.set(2.2, 3.1, 0);
  rightPillar.castShadow = true;
  group.add(rightPillar);

  const archBeamGeo = new THREE.BoxGeometry(5.6, 0.55, 0.95);
  const archBeamMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.4,
    metalness: 0.55,
  });
  geometries.push(archBeamGeo);
  materials.push(archBeamMat);
  const archBeam = new THREE.Mesh(archBeamGeo, archBeamMat);
  archBeam.position.set(0, 5.85, 0);
  archBeam.castShadow = true;
  group.add(archBeam);

  const crystalGeo = new THREE.OctahedronGeometry(0.95, 0);
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.15,
    roughness: 0.16,
    metalness: 0.72,
  });
  geometries.push(crystalGeo);
  materials.push(crystalMat);
  const crystal = new THREE.Mesh(crystalGeo, crystalMat);
  crystal.position.set(0, 3.1, 0);
  group.add(crystal);

  const portalCurtainGeo = new THREE.PlaneGeometry(3.6, 4.8);
  const portalCurtainMat = new THREE.MeshStandardMaterial({
    color: 0xa855f7,
    emissive: 0xc084fc,
    emissiveIntensity: 0.95,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  geometries.push(portalCurtainGeo);
  materials.push(portalCurtainMat);
  const portalCurtain = new THREE.Mesh(portalCurtainGeo, portalCurtainMat);
  portalCurtain.position.set(0, 3.1, 0);
  portalCurtain.visible = false;
  group.add(portalCurtain);

  const shardGeo = new THREE.OctahedronGeometry(0.28, 0);
  geometries.push(shardGeo);
  const shards: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i += 1) {
    const shard = new THREE.Mesh(shardGeo, crystalMat);
    group.add(shard);
    shards.push(shard);
  }

  const targetColor = new THREE.Color();

  return {
    group,
    update(dt, nowMs, zoneColorHex, isPocketRealmActive) {
      targetColor.setHex(isPocketRealmActive ? 0xd946ef : zoneColorHex);
      crystalMat.color.lerp(targetColor, Math.min(1, dt * 4));
      crystalMat.emissive.lerp(targetColor, Math.min(1, dt * 4));
      runeRingMat.color.lerp(targetColor, Math.min(1, dt * 4));
      runeRingMat.emissive.lerp(targetColor, Math.min(1, dt * 4));

      crystal.rotation.y += dt * (isPocketRealmActive ? 1.8 : 0.85);
      crystal.position.y = 3.0 + Math.sin(nowMs * 0.0024) * 0.32;
      runeRing.rotation.z += dt * 0.6;

      for (let i = 0; i < shards.length; i += 1) {
        const angle = nowMs * 0.0016 + (i * Math.PI * 2) / shards.length;
        const radius = isPocketRealmActive ? 2.15 : 1.65;
        shards[i].position.set(
          Math.cos(angle) * radius,
          3.1 + Math.sin(angle * 2) * 0.45,
          Math.sin(angle) * radius
        );
        shards[i].rotation.y += dt * 2.2;
      }

      const targetOpacity = isPocketRealmActive ? 0.36 : 0;
      portalCurtainMat.opacity += (targetOpacity - portalCurtainMat.opacity) * Math.min(1, dt * 5);
      portalCurtain.visible = portalCurtainMat.opacity > 0.02;
    },
    dispose() {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}

/**
 * Builds a pooled zero-GC Heavenly Tribulation lightning & Qi barrier dome rig.
 */
export function createHeavenlyTribulationVfxRig(): HeavenlyTribulationRig {
  const group = new THREE.Group();
  group.name = 'HeavenlyTribulationVfxRig';
  group.visible = false;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const domeGeo = new THREE.SphereGeometry(3.2, 24, 16);
  const domeMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.9,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  geometries.push(domeGeo);
  materials.push(domeMat);
  const dome = new THREE.Mesh(domeGeo, domeMat);
  dome.position.y = 1.8;
  group.add(dome);

  const cloudGeo = new THREE.CylinderGeometry(8.5, 6.2, 1.4, 16);
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x312e81,
    emissiveIntensity: 0.65,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  geometries.push(cloudGeo);
  materials.push(cloudMat);
  const cloud = new THREE.Mesh(cloudGeo, cloudMat);
  cloud.position.y = 19;
  group.add(cloud);

  const boltMat = new THREE.LineBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.95,
  });
  materials.push(boltMat);

  const SEGMENTS = 10;
  const bolts: THREE.Line[] = [];
  for (let b = 0; b < 4; b += 1) {
    const positions = new Float32Array((SEGMENTS + 1) * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometries.push(geo);
    const line = new THREE.Line(geo, boltMat);
    group.add(line);
    bolts.push(line);
  }

  let remainingSec = 0;
  let totalDurationSec = 4.5;
  let lastJitterMs = 0;
  let survivedFlag = true;

  const regenerateBoltVertices = (seed: number) => {
    for (let b = 0; b < bolts.length; b += 1) {
      const attr = bolts[b].geometry.getAttribute('position') as THREE.BufferAttribute;
      const angle = (b * Math.PI) / 2 + seed * 0.7;
      const startRadius = 2.8;
      for (let s = 0; s <= SEGMENTS; s += 1) {
        const t = s / SEGMENTS;
        const y = 18.5 * (1 - t) + 1.5 * t;
        const jitterX = s === 0 || s === SEGMENTS ? 0 : Math.sin(seed * 13 + b * 7 + s * 5) * 1.15;
        const jitterZ = s === 0 || s === SEGMENTS ? 0 : Math.cos(seed * 11 + b * 5 + s * 9) * 1.15;
        const x = Math.cos(angle) * startRadius * (1 - t) + jitterX;
        const z = Math.sin(angle) * startRadius * (1 - t) + jitterZ;
        attr.setXYZ(s, x, y, z);
      }
      attr.needsUpdate = true;
    }
  };

  return {
    group,
    trigger(boltCount, survived) {
      totalDurationSec = Math.max(3.5, Math.min(7.5, boltCount * 0.75));
      remainingSec = totalDurationSec;
      survivedFlag = survived;
      group.visible = true;
      regenerateBoltVertices(1);
    },
    update(dt, nowMs, playerX, playerY, playerZ) {
      if (remainingSec <= 0) {
        group.visible = false;
        return { active: false, skyDarkenFactor: 0, flashIntensity: 0 };
      }

      remainingSec = Math.max(0, remainingSec - dt);
      const progress = remainingSec / totalDurationSec;
      group.position.set(playerX, playerY, playerZ);
      cloud.rotation.y += dt * 0.9;
      dome.rotation.y -= dt * 1.3;

      domeMat.color.setHex(survivedFlag ? 0x38bdf8 : 0xf43f5e);
      domeMat.emissive.setHex(survivedFlag ? 0x0ea5e9 : 0xe11d48);
      domeMat.opacity = Math.min(0.42, progress * 0.55);
      cloudMat.opacity = Math.min(0.85, progress * 1.1);

      const flashPulse = Math.sin(nowMs * 0.035) > 0.25 ? 1 : 0.15;
      boltMat.opacity = flashPulse * Math.min(1, progress * 1.4);

      if (nowMs - lastJitterMs > 120) {
        lastJitterMs = nowMs;
        regenerateBoltVertices(nowMs * 0.001);
      }

      return {
        active: true,
        skyDarkenFactor: Math.min(0.65, progress * 0.75),
        flashIntensity: flashPulse > 0.5 ? 2.6 * progress : 0.3,
      };
    },
    dispose() {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
