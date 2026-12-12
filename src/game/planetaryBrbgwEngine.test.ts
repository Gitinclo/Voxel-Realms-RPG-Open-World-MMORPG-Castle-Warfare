/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BRBGW_PALETTE,
  GpuLruTileCache,
  MAX_GPU_TILE_CACHE,
  ORBITAL_MAX_ALTITUDE_KM,
  ORBITAL_MIN_ALTITUDE_KM,
  PLANET_RADIUS_KM,
  PlanetaryBrbgwField,
  TARGET_PIXEL_DENSITY_PER_KM2,
  buildOrbitalBrbgwPlanetMesh,
  computeRteOffsetMeters,
  computeSurfaceAnchorFrame,
  cubeFaceUvToUnitSphere,
  evaluatePlanetaryQuadtreeLod,
  latLonToUnitSphere,
  planetaryCoordsToWorldKm,
  unitSphereToLatLon,
} from './planetaryBrbgwEngine';

test('64-bit RTE origin rebasing preserves sub-millimeter precision at R = 1,000,000 km', () => {
  const observerKm = planetaryCoordsToWorldKm(12.5, -45.0, 0.002);
  const targetKm = {
    x: observerKm.x + 0.0005, // 0.5m east
    y: observerKm.y + 0.00125, // 1.25m up
    z: observerKm.z - 0.00025, // -0.25m north
  };
  const offsetMeters = computeRteOffsetMeters(targetKm, observerKm);
  assert.ok(Math.abs(offsetMeters.x - 0.5) < 1e-6);
  assert.ok(Math.abs(offsetMeters.y - 1.25) < 1e-6);
  assert.ok(Math.abs(offsetMeters.z + 0.25) < 1e-6);

  // Round-trip lat/lon -> unit sphere -> lat/lon
  const unit = latLonToUnitSphere(37.75, -122.4);
  const back = unitSphereToLatLon(unit);
  assert.ok(Math.abs(back.latDeg - 37.75) < 1e-6);
  assert.ok(Math.abs(back.lonDeg + 122.4) < 1e-6);
  assert.equal(PLANET_RADIUS_KM, 1_000_000);
});

test('TBN SurfaceAnchorFrame yields an orthonormal tangent basis for walkable voxel chunks', () => {
  const frame = computeSurfaceAnchorFrame(28.4, 71.2);
  const dot = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) =>
    a.x * b.x + a.y * b.y + a.z * b.z;
  const len = (v: { x: number; y: number; z: number }) => Math.hypot(v.x, v.y, v.z);

  assert.ok(Math.abs(len(frame.tangent) - 1) < 1e-9);
  assert.ok(Math.abs(len(frame.bitangent) - 1) < 1e-9);
  assert.ok(Math.abs(len(frame.normal) - 1) < 1e-9);
  assert.ok(Math.abs(dot(frame.tangent, frame.normal)) < 1e-9);
  assert.ok(Math.abs(dot(frame.bitangent, frame.normal)) < 1e-9);
  assert.ok(Math.abs(dot(frame.tangent, frame.bitangent)) < 1e-9);
  assert.ok(Math.abs(len(frame.originKm) - PLANET_RADIUS_KM) < 1e-3);
});

test('Seamless 3D unit-sphere BRBGW field classifies all 5 bands with zero cube-face seams', () => {
  const field = new PlanetaryBrbgwField(20261211);
  // Shared edge between +X face (u=-1, v=0.3) and +Z face (u=+1, v=0.3)
  const edgeA = cubeFaceUvToUnitSphere('px', -1, 0.3);
  const edgeB = cubeFaceUvToUnitSphere('pz', 1, 0.3);
  const sampleA = field.sampleUnitSphere(edgeA.x, edgeA.y, edgeA.z);
  const sampleB = field.sampleUnitSphere(edgeB.x, edgeB.y, edgeB.z);
  assert.equal(sampleA.band, sampleB.band);
  assert.ok(Math.abs(sampleA.elevationKm - sampleB.elevationKm) < 1e-6);

  // Confirm all 5 BRBGW bands appear across the planet surface
  const seenBands = new Set<string>();
  for (let lat = -85; lat <= 85; lat += 10) {
    for (let lon = -180; lon < 180; lon += 15) {
      const u = latLonToUnitSphere(lat, lon);
      seenBands.add(field.sampleUnitSphere(u.x, u.y, u.z).band);
    }
  }
  for (const band of Object.keys(BRBGW_PALETTE)) {
    assert.equal(seenBands.has(band), true, `Expected BRBGW band "${band}" on planet`);
  }
});

test('Cube-Sphere Quadtree LOD scales depth and exceeds 36,000 px/km^2 near walkable surface', () => {
  const observerDir = latLonToUnitSphere(8.2, -14.5);

  const highOrbit = evaluatePlanetaryQuadtreeLod({
    observerUnitDir: observerDir,
    altitudeKm: ORBITAL_MAX_ALTITUDE_KM,
  });
  const nearSurface = evaluatePlanetaryQuadtreeLod({
    observerUnitDir: observerDir,
    altitudeKm: ORBITAL_MIN_ALTITUDE_KM,
  });

  assert.ok(highOrbit.leaves.length >= 6);
  assert.ok(nearSurface.maxDepthReached > highOrbit.maxDepthReached);
  assert.ok(nearSurface.leaves.length <= MAX_GPU_TILE_CACHE);
  assert.ok(
    nearSurface.localPixelsPerKm2 >= TARGET_PIXEL_DENSITY_PER_KM2,
    `Expected >= ${TARGET_PIXEL_DENSITY_PER_KM2} px/km^2 near surface, got ${nearSurface.localPixelsPerKm2}`
  );
  assert.ok(nearSurface.metersPerPixel <= 5.27);
});

test('GpuLruTileCache enforces capacity cap and calls dispose() deterministically', () => {
  let disposedCount = 0;
  const cache = new GpuLruTileCache<{ id: number; dispose: () => void }>(4);

  for (let i = 0; i < 6; i++) {
    cache.set(`tile-${i}`, {
      id: i,
      dispose: () => {
        disposedCount += 1;
      },
    });
  }
  assert.equal(cache.size(), 4);
  assert.equal(cache.getTotalEvictions(), 2);
  assert.equal(disposedCount, 2);

  cache.evictTo(1);
  assert.equal(cache.size(), 1);
  assert.equal(disposedCount, 5);

  cache.disposeAll();
  assert.equal(cache.size(), 0);
  assert.equal(disposedCount, 6);

  // Verify Three.js planet mesh builder creates 6 cube faces, atmosphere, and 5 beacons & disposes cleanly
  const bundle = buildOrbitalBrbgwPlanetMesh({ subdivisionsPerFace: 12 });
  assert.equal(bundle.beaconMeshes.length, 5);
  assert.ok(bundle.planetGroup.children.length >= 12);
  bundle.dispose();
});
