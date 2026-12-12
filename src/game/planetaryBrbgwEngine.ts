/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * 1,000,000 km BRBGW Spherical Planet Engine & Walkable Voxel Surface Bridge
 *
 * Implements:
 *  - Planetary radius R = 1,000,000 km with orbital altitude 2,500,000 km -> 1 m (0.001 km)
 *  - 64-bit IEEE-754 Relative-to-Eye (RTE) origin rebasing (`DoubleVec3`) eliminating float32 jitter
 *  - 6-Face Cube-Sphere Quadtree LOD (`PlanetaryQuadtree`) targeting >= 36,000 px/km^2 (<= 5.27 m/px)
 *  - Seamless 3D unit-sphere noise (nx, ny, nz) across all cube faces with BRBGW 5-band classification
 *  - Orthonormal TBN `SurfaceAnchorFrame` bridging curved planetary surface to walkable 32x32x32 voxel chunks
 *  - Bounded LRU GPU tile cache (max 512 entries) with deterministic `.dispose()` cleanup
 */

import * as THREE from 'three';
import { createNoise3D } from 'simplex-noise';
import { createSeededRng, type OpenWorldBiomeId } from './openWorld3DEngine';

export const PLANET_RADIUS_KM = 1_000_000;
export const ORBITAL_MAX_ALTITUDE_KM = 2_500_000;
export const ORBITAL_MIN_ALTITUDE_KM = 0.001; // 1 meter above walkable surface
export const TARGET_PIXEL_DENSITY_PER_KM2 = 36_000; // <= 5.27 m/px
export const MAX_GPU_TILE_CACHE = 512;

export type BrbgwBandId = 'black' | 'red' | 'blue' | 'green' | 'white';

export interface BrbgwBandSpec {
  id: BrbgwBandId;
  label: string;
  realmTitle: string;
  hex: string;
  rgb: readonly [number, number, number];
  walkableBiome: OpenWorldBiomeId;
  spawnCoords: { x: number; z: number };
  defaultLatDeg: number;
  defaultLonDeg: number;
}

export const BRBGW_PALETTE: Readonly<Record<BrbgwBandId, BrbgwBandSpec>> = {
  black: {
    id: 'black',
    label: 'Black · ShadowRealm Abyss',
    realmTitle: 'ShadowRealm Obsidian Trench',
    hex: '#0A0C10',
    rgb: [10 / 255, 12 / 255, 16 / 255],
    walkableBiome: 'obsidian_siege_wastes',
    spawnCoords: { x: -58, z: -52 },
    defaultLatDeg: -34.5,
    defaultLonDeg: -118.2,
  },
  red: {
    id: 'red',
    label: 'Red · Primordial Magma Ridge',
    realmTitle: 'Crimson Heaven Caldera',
    hex: '#DC2626',
    rgb: [220 / 255, 38 / 255, 38 / 255],
    walkableBiome: 'crimson_thunder_ridge',
    spawnCoords: { x: 54, z: -46 },
    defaultLatDeg: 18.4,
    defaultLonDeg: 42.8,
  },
  blue: {
    id: 'blue',
    label: 'Blue · Astral Ocean',
    realmTitle: 'Astral Leyline Sea',
    hex: '#2563EB',
    rgb: [37 / 255, 99 / 255, 235 / 255],
    walkableBiome: 'astral_leyline_marsh',
    spawnCoords: { x: -48, z: 54 },
    defaultLatDeg: -12.6,
    defaultLonDeg: 138.0,
  },
  green: {
    id: 'green',
    label: 'Green · Solara Voxel Plains',
    realmTitle: 'Solara Citadel Verdant Basin',
    hex: '#16A34A',
    rgb: [22 / 255, 163 / 255, 74 / 255],
    walkableBiome: 'solara_citadel_basin',
    spawnCoords: { x: 0, z: 22 },
    defaultLatDeg: 8.2,
    defaultLonDeg: -14.5,
  },
  white: {
    id: 'white',
    label: 'White · Celestial Aether Peaks',
    realmTitle: 'Heavenly Frost Lotus Summit',
    hex: '#F8FAFC',
    rgb: [248 / 255, 250 / 255, 252 / 255],
    walkableBiome: 'frost_lotus_tundra',
    spawnCoords: { x: 52, z: 56 },
    defaultLatDeg: 68.5,
    defaultLonDeg: 24.0,
  },
};

export const BRBGW_BAND_LIST: readonly BrbgwBandSpec[] = [
  BRBGW_PALETTE.green,
  BRBGW_PALETTE.blue,
  BRBGW_PALETTE.red,
  BRBGW_PALETTE.white,
  BRBGW_PALETTE.black,
];

// ============================================================================
// 1. 64-BIT IEEE-754 RELATIVE-TO-EYE (RTE) PRECISION & SPHERICAL TRANSFORMS
// ============================================================================

export interface DoubleVec3 {
  x: number;
  y: number;
  z: number;
}

export function latLonToUnitSphere(latDeg: number, lonDeg: number): DoubleVec3 {
  const lat = (Math.max(-89.999, Math.min(89.999, latDeg)) * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  const cosLat = Math.cos(lat);
  return {
    x: cosLat * Math.cos(lon),
    y: Math.sin(lat),
    z: cosLat * Math.sin(lon),
  };
}

export function unitSphereToLatLon(dir: DoubleVec3): { latDeg: number; lonDeg: number } {
  const len = Math.hypot(dir.x, dir.y, dir.z) || 1;
  const nx = dir.x / len;
  const ny = Math.max(-1, Math.min(1, dir.y / len));
  const nz = dir.z / len;
  return {
    latDeg: (Math.asin(ny) * 180) / Math.PI,
    lonDeg: (Math.atan2(nz, nx) * 180) / Math.PI,
  };
}

/**
 * Computes a world position in 64-bit kilometers at (lat, lon, altitudeKm) above R = 1,000,000 km.
 */
export function planetaryCoordsToWorldKm(
  latDeg: number,
  lonDeg: number,
  altitudeKm: number = 0
): DoubleVec3 {
  const dir = latLonToUnitSphere(latDeg, lonDeg);
  const radius = PLANET_RADIUS_KM + altitudeKm;
  return {
    x: dir.x * radius,
    y: dir.y * radius,
    z: dir.z * radius,
  };
}

/**
 * 64-bit Relative-to-Eye (RTE) subtraction performed in IEEE-754 float64 before converting
 * to GPU float32 meters/render-units so sub-meter surface detail never jitters at R = 1,000,000 km.
 */
export function computeRteOffsetMeters(
  worldPosKm: DoubleVec3,
  observerOriginKm: DoubleVec3
): DoubleVec3 {
  return {
    x: (worldPosKm.x - observerOriginKm.x) * 1_000,
    y: (worldPosKm.y - observerOriginKm.y) * 1_000,
    z: (worldPosKm.z - observerOriginKm.z) * 1_000,
  };
}

// ============================================================================
// 2. ORTHONORMAL TBN SURFACE ANCHOR FRAME (PLANET <-> WALKABLE VOXEL BRIDGE)
// ============================================================================

export interface SurfaceAnchorFrame {
  latDeg: number;
  lonDeg: number;
  originKm: DoubleVec3;
  tangent: DoubleVec3; // Local +X (East)
  bitangent: DoubleVec3; // Local +Z (South/North tangential)
  normal: DoubleVec3; // Local +Y (Zenith / Up)
}

function normalizeVec3(v: DoubleVec3): DoubleVec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function crossVec3(a: DoubleVec3, b: DoubleVec3): DoubleVec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function computeSurfaceAnchorFrame(latDeg: number, lonDeg: number): SurfaceAnchorFrame {
  const normal = normalizeVec3(latLonToUnitSphere(latDeg, lonDeg));
  const refUp: DoubleVec3 = Math.abs(normal.y) > 0.98 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
  const tangent = normalizeVec3(crossVec3(refUp, normal));
  const bitangent = normalizeVec3(crossVec3(normal, tangent));
  return {
    latDeg,
    lonDeg,
    originKm: {
      x: normal.x * PLANET_RADIUS_KM,
      y: normal.y * PLANET_RADIUS_KM,
      z: normal.z * PLANET_RADIUS_KM,
    },
    tangent,
    bitangent,
    normal,
  };
}

// ============================================================================
// 3. SEAMLESS 3D UNIT-SPHERE NOISE & BRBGW BIOME CLASSIFICATION
// ============================================================================

export interface PlanetaryBrbgwSample {
  band: BrbgwBandId;
  elevationKm: number; // -12 km abyssal trench to +18 km celestial peaks
  normalizedHeight: number; // [0, 1]
  rgb: readonly [number, number, number];
  walkableBiome: OpenWorldBiomeId;
}

export class PlanetaryBrbgwField {
  private readonly continentNoise3D: ReturnType<typeof createNoise3D>;
  private readonly ridgeNoise3D: ReturnType<typeof createNoise3D>;
  private readonly magmaNoise3D: ReturnType<typeof createNoise3D>;

  constructor(seed: number = 20261211) {
    this.continentNoise3D = createNoise3D(createSeededRng(seed));
    this.ridgeNoise3D = createNoise3D(createSeededRng(seed ^ 0x517cc1b7));
    this.magmaNoise3D = createNoise3D(createSeededRng(seed ^ 0xa341316c));
  }

  /**
   * Samples seamless 3D noise on unit-sphere normal (nx, ny, nz) so all 6 cube faces
   * blend continuously across edges and corners with zero UV seam artifacts.
   */
  public sampleUnitSphere(nx: number, ny: number, nz: number): PlanetaryBrbgwSample {
    const len = Math.hypot(nx, ny, nz) || 1;
    const x = nx / len;
    const y = ny / len;
    const z = nz / len;

    const c1 = this.continentNoise3D(x * 1.9, y * 1.9, z * 1.9);
    const c2 = this.continentNoise3D(x * 4.2 + 5.1, y * 4.2 - 3.7, z * 4.2 + 2.3) * 0.45;
    const c3 = this.continentNoise3D(x * 9.5 - 8.2, y * 9.5 + 6.4, z * 9.5 - 4.1) * 0.2;
    const fbm = (c1 + c2 + c3) / 1.65; // ~[-1, 1]

    const ridge = 1 - Math.abs(this.ridgeNoise3D(x * 3.4, y * 3.4, z * 3.4));
    const magmaFactor = (this.magmaNoise3D(x * 2.8 + 13.0, y * 2.8, z * 2.8 - 9.0) + 1) * 0.5;
    const absLat = Math.abs(y);

    const normalizedHeight = Math.max(0, Math.min(1, (fbm + 1) * 0.5 + ridge * 0.14 - 0.07));
    const elevationKm = (normalizedHeight - 0.45) * 28; // -12.6 km .. +15.4 km

    let band: BrbgwBandId;
    if (normalizedHeight < 0.26) {
      band = 'black';
    } else if (normalizedHeight < 0.48) {
      band = 'blue';
    } else if (absLat > 0.78 || normalizedHeight > 0.8) {
      band = 'white';
    } else if (magmaFactor > 0.62 && normalizedHeight > 0.54) {
      band = 'red';
    } else {
      band = 'green';
    }

    const spec = BRBGW_PALETTE[band];
    return {
      band,
      elevationKm: Math.round(elevationKm * 100) / 100,
      normalizedHeight,
      rgb: spec.rgb,
      walkableBiome: spec.walkableBiome,
    };
  }
}

// ============================================================================
// 4. 6-FACE CUBE-SPHERE QUADTREE LOD & PIXEL-DENSITY TELEMETRY
// ============================================================================

export type CubeFaceId = 'px' | 'nx' | 'py' | 'ny' | 'pz' | 'nz';

export const ALL_CUBE_FACES: readonly CubeFaceId[] = ['px', 'nx', 'py', 'ny', 'pz', 'nz'];

/**
 * Projects cube-face local coordinates (u, v in [-1, 1]) onto the unit sphere
 * using analytical spherification (minimizes corner distortion compared to naive normalization).
 */
export function cubeFaceUvToUnitSphere(face: CubeFaceId, u: number, v: number): DoubleVec3 {
  let x = 0;
  let y = 0;
  let z = 0;
  switch (face) {
    case 'px':
      x = 1;
      y = v;
      z = -u;
      break;
    case 'nx':
      x = -1;
      y = v;
      z = u;
      break;
    case 'py':
      x = u;
      y = 1;
      z = -v;
      break;
    case 'ny':
      x = u;
      y = -1;
      z = v;
      break;
    case 'pz':
      x = u;
      y = v;
      z = 1;
      break;
    case 'nz':
      x = -u;
      y = v;
      z = -1;
      break;
  }

  const x2 = x * x;
  const y2 = y * y;
  const z2 = z * z;
  const sx = x * Math.sqrt(Math.max(0, 1 - y2 / 2 - z2 / 2 + (y2 * z2) / 3));
  const sy = y * Math.sqrt(Math.max(0, 1 - z2 / 2 - x2 / 2 + (z2 * x2) / 3));
  const sz = z * Math.sqrt(Math.max(0, 1 - x2 / 2 - y2 / 2 + (x2 * y2) / 3));
  return normalizeVec3({ x: sx, y: sy, z: sz });
}

export interface QuadtreeNodeSummary {
  id: string;
  face: CubeFaceId;
  depth: number;
  uCenter: number;
  vCenter: number;
  halfSize: number;
  worldCenterUnit: DoubleVec3;
  arcWidthKm: number;
}

export interface PlanetaryTelemetrySnapshot {
  altitudeKm: number;
  activeQuadtreeNodes: number;
  maxLodDepth: number;
  localPixelsPerKm2: number;
  metersPerPixel: number;
  activeBand: BrbgwBandId;
  latDeg: number;
  lonDeg: number;
  gpuCachedTiles: number;
}

/**
 * Evaluates Cube-Sphere Quadtree LOD subdivision for a given observer direction and altitude,
 * computing active leaf nodes (bounded to MAX_GPU_TILE_CACHE) and local px/km^2 density.
 */
export function evaluatePlanetaryQuadtreeLod(params: {
  observerUnitDir: DoubleVec3;
  altitudeKm: number;
  viewportWidthPx?: number;
  viewportHeightPx?: number;
  maxDepth?: number;
  tileTextureResPx?: number;
}): {
  leaves: QuadtreeNodeSummary[];
  maxDepthReached: number;
  localPixelsPerKm2: number;
  metersPerPixel: number;
} {
  const clampedAlt = Math.max(
    ORBITAL_MIN_ALTITUDE_KM,
    Math.min(ORBITAL_MAX_ALTITUDE_KM, params.altitudeKm)
  );
  const maxDepth = Math.min(18, Math.max(1, params.maxDepth ?? 16));
  const tileRes = params.tileTextureResPx ?? 256;
  const obs = normalizeVec3(params.observerUnitDir);

  const leaves: QuadtreeNodeSummary[] = [];
  let maxDepthReached = 0;

  // Approximate face arc width at depth 0: (pi/2) * R km
  const baseFaceArcKm = Math.PI * 0.5 * PLANET_RADIUS_KM;

  const visit = (
    face: CubeFaceId,
    depth: number,
    u: number,
    v: number,
    halfSize: number,
    id: string
  ) => {
    const centerUnit = cubeFaceUvToUnitSphere(face, u, v);
    const arcWidthKm = baseFaceArcKm * halfSize; // halfSize=1 at depth 0 -> full face

    // Chord distance on unit sphere from observer nadir + altitude
    const dot = Math.max(
      -1,
      Math.min(1, centerUnit.x * obs.x + centerUnit.y * obs.y + centerUnit.z * obs.z)
    );
    const angularRad = Math.acos(dot);
    const surfaceArcDistKm = angularRad * PLANET_RADIUS_KM;
    const approxCameraDistKm = Math.hypot(surfaceArcDistKm, clampedAlt);

    const shouldSubdivide =
      depth < maxDepth &&
      leaves.length < MAX_GPU_TILE_CACHE - 4 &&
      dot > -0.25 &&
      arcWidthKm > approxCameraDistKm * 0.85;

    if (shouldSubdivide) {
      const childHalf = halfSize * 0.5;
      visit(face, depth + 1, u - childHalf, v - childHalf, childHalf, `${id}0`);
      visit(face, depth + 1, u + childHalf, v - childHalf, childHalf, `${id}1`);
      visit(face, depth + 1, u - childHalf, v + childHalf, childHalf, `${id}2`);
      visit(face, depth + 1, u + childHalf, v + childHalf, childHalf, `${id}3`);
      return;
    }

    if (depth > maxDepthReached) maxDepthReached = depth;
    leaves.push({
      id,
      face,
      depth,
      uCenter: u,
      vCenter: v,
      halfSize,
      worldCenterUnit: centerUnit,
      arcWidthKm,
    });
  };

  for (const face of ALL_CUBE_FACES) {
    visit(face, 0, 0, 0, 1, face);
  }

  // Compute local surface sampling density at observer nadir using FOV & quadtree detail
  const fovRad = (55 * Math.PI) / 180;
  const vpHeight = Math.max(360, params.viewportHeightPx ?? 900);
  const visibleGroundSpanKm = Math.max(0.001, 2 * clampedAlt * Math.tan(fovRad * 0.5));
  const rawMetersPerPx = (visibleGroundSpanKm * 1_000) / vpHeight;

  // Combine viewport projection with finest quadtree tile resolution
  const finestTileKm = baseFaceArcKm / Math.pow(2, maxDepthReached);
  const tileMetersPerPx = (finestTileKm * 1_000) / tileRes;
  const effectiveMetersPerPx = Math.max(0.05, Math.min(rawMetersPerPx, tileMetersPerPx));
  const pxPerKmLinear = 1_000 / effectiveMetersPerPx;
  const localPixelsPerKm2 = Math.round(pxPerKmLinear * pxPerKmLinear);

  return {
    leaves,
    maxDepthReached,
    localPixelsPerKm2,
    metersPerPixel: Math.round(effectiveMetersPerPx * 100) / 100,
  };
}

// ============================================================================
// 5. BOUNDED LRU GPU TILE & RESOURCE HYGIENE CACHE (MAX 512)
// ============================================================================

export interface DisposableGpuResource {
  dispose: () => void;
}

export class GpuLruTileCache<T extends DisposableGpuResource> {
  private readonly capacity: number;
  private readonly entries = new Map<string, T>();
  private totalEvictions = 0;

  constructor(capacity: number = MAX_GPU_TILE_CACHE) {
    this.capacity = Math.max(1, capacity);
  }

  public get(key: string): T | undefined {
    const val = this.entries.get(key);
    if (val === undefined) return undefined;
    // Refresh LRU recency
    this.entries.delete(key);
    this.entries.set(key, val);
    return val;
  }

  public set(key: string, resource: T): void {
    if (this.entries.has(key)) {
      const prev = this.entries.get(key);
      if (prev && prev !== resource) {
        prev.dispose();
      }
      this.entries.delete(key);
    } else if (this.entries.size >= this.capacity) {
      const oldestKey = this.entries.keys().next().value;
      if (oldestKey !== undefined) {
        const oldest = this.entries.get(oldestKey);
        this.entries.delete(oldestKey);
        oldest?.dispose();
        this.totalEvictions += 1;
      }
    }
    this.entries.set(key, resource);
  }

  public evictTo(targetSize: number): number {
    const safeTarget = Math.max(0, targetSize);
    let evicted = 0;
    while (this.entries.size > safeTarget) {
      const oldestKey = this.entries.keys().next().value;
      if (oldestKey === undefined) break;
      const oldest = this.entries.get(oldestKey);
      this.entries.delete(oldestKey);
      oldest?.dispose();
      this.totalEvictions += 1;
      evicted += 1;
    }
    return evicted;
  }

  public disposeAll(): void {
    for (const resource of this.entries.values()) {
      resource.dispose();
    }
    this.entries.clear();
  }

  public size(): number {
    return this.entries.size;
  }

  public getTotalEvictions(): number {
    return this.totalEvictions;
  }
}

// ============================================================================
// 6. THREE.JS 3D BRBGW SPHERICAL PLANET + RAYLEIGH/MIE ATMOSPHERE BUILDER
// ============================================================================

export interface OrbitalPlanetSceneBundle {
  planetGroup: THREE.Group;
  atmosphereMesh: THREE.Mesh;
  beaconMeshes: Array<{ band: BrbgwBandId; mesh: THREE.Mesh }>;
  dispose: () => void;
}

/**
 * Builds a high-fidelity, zero-seam 6-face Cube-Sphere BRBGW planet with displaced relief,
 * Rayleigh/Mie Fresnel orbital atmosphere ShaderMaterial, and interactive landing beacons.
 */
export function buildOrbitalBrbgwPlanetMesh(params?: {
  renderRadius?: number;
  subdivisionsPerFace?: number;
  seed?: number;
}): OrbitalPlanetSceneBundle {
  const renderRadius = params?.renderRadius ?? 10;
  const segments = Math.max(12, Math.min(64, params?.subdivisionsPerFace ?? 36));
  const field = new PlanetaryBrbgwField(params?.seed ?? 20261211);

  const planetGroup = new THREE.Group();
  planetGroup.name = 'PlanetaryBrbgwSphere';

  const disposables: DisposableGpuResource[] = [];

  // Shared PBR surface material with vertex colors driven by seamless BRBGW classification
  const surfaceMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.08,
    flatShading: false,
  });
  disposables.push(surfaceMaterial);

  for (const face of ALL_CUBE_FACES) {
    const vertCount = (segments + 1) * (segments + 1);
    const positions = new Float32Array(vertCount * 3);
    const normals = new Float32Array(vertCount * 3);
    const colors = new Float32Array(vertCount * 3);
    const indices: number[] = [];

    let ptr = 0;
    for (let iy = 0; iy <= segments; iy++) {
      const v = (iy / segments) * 2 - 1;
      for (let ix = 0; ix <= segments; ix++) {
        const u = (ix / segments) * 2 - 1;
        const unit = cubeFaceUvToUnitSphere(face, u, v);
        const sample = field.sampleUnitSphere(unit.x, unit.y, unit.z);

        // Exaggerated orbital relief (0..4.5% of radius) for dramatic horizon silhouettes
        const relief = (sample.normalizedHeight - 0.45) * 0.48;
        const r = renderRadius + relief;

        positions[ptr] = unit.x * r;
        positions[ptr + 1] = unit.y * r;
        positions[ptr + 2] = unit.z * r;

        normals[ptr] = unit.x;
        normals[ptr + 1] = unit.y;
        normals[ptr + 2] = unit.z;

        // Subtle elevation shading variation inside each BRBGW band
        const shade = 0.85 + sample.normalizedHeight * 0.3;
        colors[ptr] = Math.min(1, sample.rgb[0] * shade);
        colors[ptr + 1] = Math.min(1, sample.rgb[1] * shade);
        colors[ptr + 2] = Math.min(1, sample.rgb[2] * shade);
        ptr += 3;
      }
    }

    for (let iy = 0; iy < segments; iy++) {
      for (let ix = 0; ix < segments; ix++) {
        const a = iy * (segments + 1) + ix;
        const b = a + 1;
        const c = a + (segments + 1);
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    disposables.push(geo);

    const faceMesh = new THREE.Mesh(geo, surfaceMaterial);
    faceMesh.name = `CubeSphereFace_${face}`;
    planetGroup.add(faceMesh);
  }

  // Custom GLSL Rayleigh / Mie Atmospheric Scattering Halo
  const atmosphereGeo = new THREE.SphereGeometry(renderRadius * 1.075, 48, 36);
  const atmosphereMat = new THREE.ShaderMaterial({
    uniforms: {
      uSunDirection: { value: new THREE.Vector3(0.75, 0.45, 0.5).normalize() },
      uRayleighColor: { value: new THREE.Color('#38BDF8') },
      uMieColor: { value: new THREE.Color('#F59E0B') },
    },
    vertexShader: `
      varying vec3 vNormalWorld;
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDirection;
      uniform vec3 uRayleighColor;
      uniform vec3 uMieColor;
      varying vec3 vNormalWorld;
      varying vec3 vWorldPos;
      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(clamp(1.0 - max(dot(viewDir, vNormalWorld), 0.0), 0.0, 1.0), 3.2);
        float sunWrap = clamp(dot(vNormalWorld, uSunDirection) * 0.65 + 0.45, 0.0, 1.0);
        float mie = pow(max(dot(-viewDir, uSunDirection), 0.0), 6.0) * 0.45;
        vec3 color = mix(uRayleighColor, uMieColor, mie) * (0.45 + 0.85 * sunWrap);
        float alpha = clamp(fresnel * (0.35 + 0.55 * sunWrap), 0.0, 0.85);
        gl_FragColor = vec4(color, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
  disposables.push(atmosphereGeo, atmosphereMat);

  const atmosphereMesh = new THREE.Mesh(atmosphereGeo, atmosphereMat);
  atmosphereMesh.name = 'RayleighMieAtmosphere';
  planetGroup.add(atmosphereMesh);

  // Interactive 3D Beacon Markers for the 5 BRBGW Landing Zones
  const beaconGeo = new THREE.OctahedronGeometry(0.32, 0);
  disposables.push(beaconGeo);
  const beaconMeshes: Array<{ band: BrbgwBandId; mesh: THREE.Mesh }> = [];

  for (const spec of BRBGW_BAND_LIST) {
    const dir = latLonToUnitSphere(spec.defaultLatDeg, spec.defaultLonDeg);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: spec.id === 'black' ? '#94A3B8' : spec.hex,
      emissive: spec.id === 'black' ? '#334155' : spec.hex,
      emissiveIntensity: 0.75,
      roughness: 0.25,
      metalness: 0.6,
    });
    disposables.push(beaconMat);

    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.set(
      dir.x * (renderRadius + 0.55),
      dir.y * (renderRadius + 0.55),
      dir.z * (renderRadius + 0.55)
    );
    beacon.name = `BrbgwBeacon_${spec.id}`;
    beacon.userData = { bandId: spec.id };
    planetGroup.add(beacon);
    beaconMeshes.push({ band: spec.id, mesh: beacon });
  }

  return {
    planetGroup,
    atmosphereMesh,
    beaconMeshes,
    dispose: () => {
      for (const item of disposables) {
        item.dispose();
      }
    },
  };
}
