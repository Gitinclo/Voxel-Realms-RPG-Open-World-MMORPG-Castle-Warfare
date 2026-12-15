/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import type { GuildTacticalPing, SpiritBeaconState, TacticalPingKind } from './guildWarSystem';

export function resolveAllianceHexColor(allianceTag: string): number {
  const tag = allianceTag.toUpperCase();
  if (tag === 'SOL') return 0xf59e0b; // Imperial Gold
  if (tag === 'DAO') return 0x10b981; // Jade Emerald
  if (tag === 'VALOR') return 0xef4444; // War Crimson
  return 0x38bdf8; // Azure Coalition
}

export function resolveTacticalPingHexColor(kind: TacticalPingKind): number {
  switch (kind) {
    case 'ASSAULT':
      return 0xef4444;
    case 'DEFEND':
      return 0x38bdf8;
    case 'REGROUP':
      return 0x10b981;
    case 'BOSS':
      return 0xa855f7;
    case 'BEACON':
      return 0xf59e0b;
    default:
      return 0xf59e0b;
  }
}

interface BeaconVisualEntry {
  id: string;
  group: THREE.Group;
  crystal: THREE.Mesh;
  halo: THREE.Mesh;
  beam: THREE.Mesh;
  crystalMat: THREE.MeshStandardMaterial;
  haloMat: THREE.MeshBasicMaterial;
  beamMat: THREE.MeshBasicMaterial;
  lastAllianceTag: string;
}

export interface SpiritBeaconFieldRig {
  group: THREE.Group;
  sync: (beacons: readonly SpiritBeaconState[], timeSec: number, dt: number) => void;
  dispose: () => void;
}

/**
 * Builds composite 7-part procedural 3D Spirit Leyline Beacons seated flush on the open-world
 * ground plane with varied PBR roughness/metalness, contact shadows, and zero per-frame allocations.
 */
export function createSpiritBeaconFieldRig(
  initialBeacons: readonly SpiritBeaconState[]
): SpiritBeaconFieldRig {
  const root = new THREE.Group();
  root.name = 'SpiritBeaconFieldGroup';

  // Shared geometries disposed cleanly on rig.dispose()
  const shadowGeo = new THREE.CircleGeometry(3.2, 24);
  const plinthLowerGeo = new THREE.CylinderGeometry(2.15, 2.55, 0.55, 8);
  const plinthUpperGeo = new THREE.CylinderGeometry(1.55, 1.9, 0.45, 8);
  const spireGeo = new THREE.CylinderGeometry(0.68, 1.12, 3.8, 6);
  const collarGeo = new THREE.TorusGeometry(0.92, 0.12, 8, 24);
  const crystalGeo = new THREE.OctahedronGeometry(0.76, 0);
  const haloGeo = new THREE.TorusGeometry(1.45, 0.055, 8, 32);
  const beamGeo = new THREE.CylinderGeometry(0.28, 0.72, 16, 12, 1, true);

  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x050811,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const stoneBaseMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.86,
    metalness: 0.1,
  });
  const obsidianSpireMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.42,
    metalness: 0.36,
  });
  const bronzeTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.24,
    metalness: 0.88,
  });

  const entries = new Map<string, BeaconVisualEntry>();

  const buildBeaconEntry = (beacon: SpiritBeaconState): BeaconVisualEntry => {
    const colorHex = resolveAllianceHexColor(beacon.ownerAllianceTag);
    const beaconGroup = new THREE.Group();
    beaconGroup.name = `SpiritBeacon_${beacon.id}`;
    beaconGroup.position.set(beacon.x, 0, beacon.z);

    // 1. Grounded contact shadow disc
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    beaconGroup.add(shadow);

    // 2. Lower stepped stone plinth (bottom flush at y=0)
    const lowerPlinth = new THREE.Mesh(plinthLowerGeo, stoneBaseMat);
    lowerPlinth.position.y = 0.275;
    lowerPlinth.castShadow = true;
    lowerPlinth.receiveShadow = true;
    beaconGroup.add(lowerPlinth);

    // 3. Upper stepped stone dais
    const upperPlinth = new THREE.Mesh(plinthUpperGeo, stoneBaseMat);
    upperPlinth.position.y = 0.775;
    upperPlinth.castShadow = true;
    upperPlinth.receiveShadow = true;
    beaconGroup.add(upperPlinth);

    // 4. Tapered obsidian monolith pillar
    const spire = new THREE.Mesh(spireGeo, obsidianSpireMat);
    spire.position.y = 2.9;
    spire.castShadow = true;
    spire.receiveShadow = true;
    beaconGroup.add(spire);

    // 5. Metallic bronze accent collar
    const collar = new THREE.Mesh(collarGeo, bronzeTrimMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 4.65;
    beaconGroup.add(collar);

    // 6. Floating alliance-tinted aether crystal core
    const crystalMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.85,
      roughness: 0.18,
      metalness: 0.45,
    });
    const crystal = new THREE.Mesh(crystalGeo, crystalMat);
    crystal.position.y = 5.95;
    beaconGroup.add(crystal);

    // 7. Orbiting leyline halo + translucent skyward spire beam
    const haloMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.y = 5.95;
    halo.rotation.x = Math.PI * 0.36;
    beaconGroup.add(halo);

    const beamMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.y = 11.5;
    beaconGroup.add(beam);

    root.add(beaconGroup);
    return {
      id: beacon.id,
      group: beaconGroup,
      crystal,
      halo,
      beam,
      crystalMat,
      haloMat,
      beamMat,
      lastAllianceTag: beacon.ownerAllianceTag,
    };
  };

  for (const beacon of initialBeacons) {
    entries.set(beacon.id, buildBeaconEntry(beacon));
  }

  return {
    group: root,
    sync(beacons, timeSec, dt) {
      let idx = 0;
      for (const beacon of beacons) {
        let entry = entries.get(beacon.id);
        if (!entry) {
          entry = buildBeaconEntry(beacon);
          entries.set(beacon.id, entry);
        }
        if (entry.lastAllianceTag !== beacon.ownerAllianceTag) {
          entry.lastAllianceTag = beacon.ownerAllianceTag;
          const nextHex = resolveAllianceHexColor(beacon.ownerAllianceTag);
          entry.crystalMat.color.setHex(nextHex);
          entry.crystalMat.emissive.setHex(nextHex);
          entry.haloMat.color.setHex(nextHex);
          entry.beamMat.color.setHex(nextHex);
        }
        entry.crystal.rotation.y += dt * 1.45;
        entry.crystal.position.y = 5.95 + Math.sin(timeSec * 2.4 + idx * 1.3) * 0.24;
        entry.halo.rotation.z -= dt * 1.9;
        entry.halo.position.y = entry.crystal.position.y;
        entry.beamMat.opacity = 0.12 + Math.sin(timeSec * 2.0 + idx) * 0.04;
        idx += 1;
      }
    },
    dispose() {
      shadowGeo.dispose();
      plinthLowerGeo.dispose();
      plinthUpperGeo.dispose();
      spireGeo.dispose();
      collarGeo.dispose();
      crystalGeo.dispose();
      haloGeo.dispose();
      beamGeo.dispose();
      shadowMat.dispose();
      stoneBaseMat.dispose();
      obsidianSpireMat.dispose();
      bronzeTrimMat.dispose();
      for (const entry of entries.values()) {
        entry.crystalMat.dispose();
        entry.haloMat.dispose();
        entry.beamMat.dispose();
      }
      entries.clear();
      root.clear();
    },
  };
}

interface PooledRingSlot {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
  startScale: number;
  endScale: number;
  active: boolean;
}

interface PooledSlashSlot {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
  baseYaw: number;
  active: boolean;
}

interface PooledPingBeacon {
  group: THREE.Group;
  columnMat: THREE.MeshBasicMaterial;
  ringMat: THREE.MeshBasicMaterial;
  ringMesh: THREE.Mesh;
}

export interface CombatAndTacticalVfxRig {
  group: THREE.Group;
  triggerSkillVfx: (params: {
    kind: 'strike' | 'power' | 'heal' | 'dash' | 'domain';
    x: number;
    y: number;
    z: number;
    facingYaw: number;
    colorHex: number;
  }) => void;
  setTargetLock: (
    target: { x: number; z: number; radius?: number; colorHex?: number } | null
  ) => void;
  syncTacticalPings: (pings: readonly GuildTacticalPing[], timeSec: number) => void;
  update: (dt: number, timeSec: number) => void;
  dispose: () => void;
}

/**
 * Zero-GC pooled 3D combat slash arcs, expanding ground shockwaves, smooth target-lock ground
 * reticle, and live guild tactical ping columns.
 */
export function createCombatAndTacticalVfxRig(): CombatAndTacticalVfxRig {
  const root = new THREE.Group();
  root.name = 'CombatAndTacticalVfxRig';

  // 1. Pooled expanding ground shockwave rings (4 slots)
  const ringGeo = new THREE.RingGeometry(0.68, 1.0, 32);
  const ringSlots: PooledRingSlot[] = [];
  for (let i = 0; i < 4; i += 1) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const mesh = new THREE.Mesh(ringGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.visible = false;
    root.add(mesh);
    ringSlots.push({
      mesh,
      mat,
      age: 0,
      maxAge: 0.5,
      startScale: 0.8,
      endScale: 5.5,
      active: false,
    });
  }
  let ringCursor = 0;

  // 2. Pooled sweeping 3D crescent slash arcs (2 slots)
  const slashGeo = new THREE.TorusGeometry(2.15, 0.14, 6, 20, Math.PI * 0.78);
  const slashSlots: PooledSlashSlot[] = [];
  for (let i = 0; i < 2; i += 1) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(slashGeo, mat);
    mesh.rotation.x = Math.PI / 2;
    mesh.visible = false;
    root.add(mesh);
    slashSlots.push({
      mesh,
      mat,
      age: 0,
      maxAge: 0.28,
      baseYaw: 0,
      active: false,
    });
  }
  let slashCursor = 0;

  // 3. Smoothly damped 3D Target-Lock ground reticle
  const lockOuterGeo = new THREE.RingGeometry(1.45, 1.72, 32);
  const lockOuterMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const lockInnerGeo = new THREE.RingGeometry(0.92, 1.06, 4);
  const lockInnerMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const targetLockGroup = new THREE.Group();
  targetLockGroup.name = 'TargetLockReticle';
  const lockOuter = new THREE.Mesh(lockOuterGeo, lockOuterMat);
  lockOuter.rotation.x = -Math.PI / 2;
  const lockInner = new THREE.Mesh(lockInnerGeo, lockInnerMat);
  lockInner.rotation.x = -Math.PI / 2;
  targetLockGroup.add(lockOuter, lockInner);
  targetLockGroup.position.y = 0.08;
  targetLockGroup.visible = false;
  root.add(targetLockGroup);

  let lockTargetX = 0;
  let lockTargetZ = 0;
  let lockTargetRadius = 1.4;
  let hasTargetLock = false;

  // 4. Pooled Tactical Sector Ping columns (4 most recent live guild pings)
  const pingColumnGeo = new THREE.CylinderGeometry(0.18, 0.52, 12, 10, 1, true);
  const pingRingGeo = new THREE.RingGeometry(1.1, 1.45, 24);
  const pingBeacons: PooledPingBeacon[] = [];
  for (let i = 0; i < 4; i += 1) {
    const pGroup = new THREE.Group();
    const columnMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const colMesh = new THREE.Mesh(pingColumnGeo, columnMat);
    colMesh.position.y = 6.0;
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const ringMesh = new THREE.Mesh(pingRingGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.1;
    pGroup.add(colMesh, ringMesh);
    pGroup.visible = false;
    root.add(pGroup);
    pingBeacons.push({ group: pGroup, columnMat, ringMat, ringMesh });
  }

  return {
    group: root,
    triggerSkillVfx({ kind, x, y, z, facingYaw, colorHex }) {
      const slot = ringSlots[ringCursor];
      ringCursor = (ringCursor + 1) % ringSlots.length;
      slot.active = true;
      slot.age = 0;
      slot.maxAge = kind === 'domain' ? 0.85 : kind === 'power' ? 0.58 : 0.42;
      slot.startScale = kind === 'heal' ? 0.9 : 0.75;
      slot.endScale =
        kind === 'domain' ? 9.5 : kind === 'power' ? 6.8 : kind === 'heal' ? 4.4 : 3.6;
      slot.mat.color.setHex(colorHex);
      slot.mat.opacity = 0.88;
      slot.mesh.position.set(x, Math.max(0.12, y + 0.12), z);
      slot.mesh.scale.set(slot.startScale, slot.startScale, 1);
      slot.mesh.visible = true;

      if (kind === 'strike' || kind === 'power' || kind === 'dash') {
        const sSlot = slashSlots[slashCursor];
        slashCursor = (slashCursor + 1) % slashSlots.length;
        sSlot.active = true;
        sSlot.age = 0;
        sSlot.maxAge = kind === 'power' ? 0.36 : 0.25;
        sSlot.baseYaw = facingYaw;
        sSlot.mat.color.setHex(colorHex);
        sSlot.mat.opacity = 0.92;
        sSlot.mesh.position.set(x, y + 1.45, z);
        sSlot.mesh.rotation.set(Math.PI / 2, 0, -facingYaw - Math.PI * 0.4);
        const sc = kind === 'power' ? 1.45 : 1.05;
        sSlot.mesh.scale.set(sc, sc, sc);
        sSlot.mesh.visible = true;
      }
    },
    setTargetLock(target) {
      if (!target) {
        hasTargetLock = false;
        targetLockGroup.visible = false;
        return;
      }
      if (!hasTargetLock) {
        targetLockGroup.position.x = target.x;
        targetLockGroup.position.z = target.z;
      }
      hasTargetLock = true;
      lockTargetX = target.x;
      lockTargetZ = target.z;
      lockTargetRadius = Math.max(0.9, Math.min(3.2, target.radius ?? 1.4));
      if (typeof target.colorHex === 'number') {
        lockOuterMat.color.setHex(target.colorHex);
      }
      targetLockGroup.visible = true;
    },
    syncTacticalPings(pings, timeSec) {
      const visibleCount = Math.min(pingBeacons.length, pings.length);
      for (let i = 0; i < pingBeacons.length; i += 1) {
        const b = pingBeacons[i];
        if (i < visibleCount) {
          const ping = pings[i];
          const hex = resolveTacticalPingHexColor(ping.kind);
          b.group.position.set(ping.x, 0, ping.z);
          b.columnMat.color.setHex(hex);
          b.ringMat.color.setHex(hex);
          const wave = 1.0 + ((timeSec * 1.4 + i * 0.35) % 1.0) * 1.25;
          b.ringMesh.scale.set(wave, wave, 1);
          b.ringMat.opacity = Math.max(0.12, 0.72 * (1 - ((timeSec * 1.4 + i * 0.35) % 1.0)));
          b.group.visible = true;
        } else {
          b.group.visible = false;
        }
      }
    },
    update(dt, timeSec) {
      for (const slot of ringSlots) {
        if (!slot.active) continue;
        slot.age += dt;
        const t = Math.min(1, slot.age / slot.maxAge);
        const eased = 1 - Math.pow(1 - t, 3);
        const scale = slot.startScale + (slot.endScale - slot.startScale) * eased;
        slot.mesh.scale.set(scale, scale, 1);
        slot.mat.opacity = (1 - t) * 0.85;
        if (t >= 1) {
          slot.active = false;
          slot.mesh.visible = false;
        }
      }

      for (const sSlot of slashSlots) {
        if (!sSlot.active) continue;
        sSlot.age += dt;
        const t = Math.min(1, sSlot.age / sSlot.maxAge);
        sSlot.mesh.rotation.z = -sSlot.baseYaw - Math.PI * 0.55 + t * Math.PI * 1.15;
        sSlot.mat.opacity = (1 - t) * 0.92;
        if (t >= 1) {
          sSlot.active = false;
          sSlot.mesh.visible = false;
        }
      }

      if (hasTargetLock && targetLockGroup.visible) {
        targetLockGroup.position.x = THREE.MathUtils.damp(
          targetLockGroup.position.x,
          lockTargetX,
          12,
          dt
        );
        targetLockGroup.position.z = THREE.MathUtils.damp(
          targetLockGroup.position.z,
          lockTargetZ,
          12,
          dt
        );
        const s = lockTargetRadius * (1 + Math.sin(timeSec * 3.5) * 0.05);
        targetLockGroup.scale.set(s, 1, s);
        lockOuter.rotation.z += dt * 1.4;
        lockInner.rotation.z -= dt * 2.2;
      }
    },
    dispose() {
      ringGeo.dispose();
      slashGeo.dispose();
      lockOuterGeo.dispose();
      lockOuterMat.dispose();
      lockInnerGeo.dispose();
      lockInnerMat.dispose();
      pingColumnGeo.dispose();
      pingRingGeo.dispose();
      for (const slot of ringSlots) slot.mat.dispose();
      for (const sSlot of slashSlots) sSlot.mat.dispose();
      for (const p of pingBeacons) {
        p.columnMat.dispose();
        p.ringMat.dispose();
      }
      root.clear();
    },
  };
}
