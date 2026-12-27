/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CPP_CODE_MODULES,
  CPP_ENGINE_SPEC,
  getDiurnalPhaseFromHour,
  simulateDayNightCycle,
  simulateTerrainStreaming,
  simulateMemoryAndGameLoop,
  simulateCastleProgressionParity,
  evaluateFractalElevation,
} from './cppEngine';
import { MAX_CASTLE_TROOP_CAPACITY, MAX_RALLY_CAPACITY } from './math';

test('C++20 Engine Specifications & Module Registry', () => {
  assert.ok(CPP_CODE_MODULES.length >= 13, 'Must have at least 13 registered C++ modules');

  const memoryMod = CPP_CODE_MODULES.find((m) => m.id === 'memory_allocators');
  assert.ok(memoryMod, 'memory_allocators module must be registered');
  assert.equal(memoryMod?.filename, 'cpp/EngineMemoryAllocator.hpp');
  assert.ok(memoryMod?.code.includes('MonotonicScratchArena'));

  const loopMod = CPP_CODE_MODULES.find((m) => m.id === 'game_loop_core');
  assert.ok(loopMod, 'game_loop_core module must be registered');
  assert.equal(loopMod?.filename, 'cpp/GameLoopEngine.hpp');
  assert.ok(loopMod?.code.includes('GameLoopEngine.hpp'));

  const dayNightMod = CPP_CODE_MODULES.find((m) => m.id === 'day_night_engine');
  assert.ok(dayNightMod, 'day_night_engine module must be registered');
  assert.equal(dayNightMod?.filename, 'cpp/DayNightCycleEngine.hpp');
  assert.ok(dayNightMod?.code.includes('DayNightCycleEngine.hpp'));

  const terrainMod = CPP_CODE_MODULES.find((m) => m.id === 'terrain_streamer');
  assert.ok(terrainMod, 'terrain_streamer module must be registered');
  assert.equal(terrainMod?.filename, 'cpp/OpenWorldTerrainStreamer.hpp');
  assert.ok(terrainMod?.code.includes('OpenWorldTerrainStreamer.hpp'));

  const hasDayNightFeature = CPP_ENGINE_SPEC.features.some((f) =>
    f.toLowerCase().includes('day/night')
  );
  assert.ok(hasDayNightFeature, 'Engine spec features must describe Day/Night engine');

  const hasTerrainFeature = CPP_ENGINE_SPEC.features.some((f) =>
    f.toLowerCase().includes('terrain streamer')
  );
  assert.ok(hasTerrainFeature, 'Engine spec features must describe Terrain Streamer');
});

test('Astronomical Day/Night Diurnal Phase Mapping', () => {
  assert.equal(getDiurnalPhaseFromHour(5.5).phase, 'Dawn');
  assert.equal(getDiurnalPhaseFromHour(9.0).phase, 'Morning');
  assert.equal(getDiurnalPhaseFromHour(12.0).phase, 'Noon');
  assert.equal(getDiurnalPhaseFromHour(15.0).phase, 'Afternoon');
  assert.equal(getDiurnalPhaseFromHour(18.0).phase, 'Sunset');
  assert.equal(getDiurnalPhaseFromHour(20.0).phase, 'Dusk');
  assert.equal(getDiurnalPhaseFromHour(23.0).phase, 'Night');
  assert.equal(getDiurnalPhaseFromHour(1.0).phase, 'Night');
  assert.equal(getDiurnalPhaseFromHour(4.0).phase, 'WitchingHour');
});

test('Dynamic Day/Night Lighting Simulation & HDR10+ Nits Calibration', () => {
  // Noon evaluation
  const noon = simulateDayNightCycle(12.0, 0, 0);
  assert.equal(noon.phase, 'Noon');
  assert.ok(noon.sunIsAboveHorizon, 'Sun must be above horizon at noon');
  assert.ok(noon.sunElevationDeg >= 60, 'Solar elevation at noon should be ~68 deg');
  assert.ok(noon.sunPeakNits >= 3000, 'Noon sun peak nits should reach >= 3000 nits');
  assert.ok(noon.colorTemperatureKelvin >= 5500 && noon.colorTemperatureKelvin <= 6600);

  // Midnight evaluation
  const midnight = simulateDayNightCycle(0.0, 0, 0);
  assert.equal(midnight.phase, 'Night');
  assert.ok(!midnight.sunIsAboveHorizon, 'Sun must be below horizon at midnight');
  assert.equal(midnight.sunPeakNits, 0, 'Direct sun nits should be 0 at midnight');
  assert.ok(midnight.moonIsAboveHorizon, 'Moon must be above horizon at midnight');
  assert.ok(midnight.moonPeakNits > 0, 'Moon peak nits should be positive at night');
  assert.ok(midnight.skyAmbientNits <= 5, 'Night sky ambient should be low');

  // Dawn low Kelvin & Rayleigh scattering
  const dawn = simulateDayNightCycle(6.0, 0, 0);
  assert.equal(dawn.phase, 'Dawn');
  assert.ok(dawn.colorTemperatureKelvin <= 3000, 'Dawn color temperature should be warm (<3000K)');
  assert.ok(dawn.opticalDepth >= 2.0, 'Dawn optical depth should be elevated due to horizon path');

  // Weather overcast reduction
  const overcastNoon = simulateDayNightCycle(12.0, 1.0, 0);
  assert.ok(
    overcastNoon.sunPeakNits < noon.sunPeakNits,
    'Overcast must reduce sun peak direct luminance'
  );
  assert.ok(overcastNoon.turbidity > noon.turbidity, 'Overcast increases atmospheric turbidity');

  // Lightning flash surge
  const lightningStorm = simulateDayNightCycle(12.0, 0.8, 1.0);
  assert.ok(lightningStorm.sunPeakNits >= 3800, 'Lightning flash surges peak nits to >= 3800');
  assert.ok(lightningStorm.skyAmbientNits >= 1000, 'Lightning flash surges ambient sky nits');
});

test('Open-World Terrain Multi-LOD Chunk Streaming & Frustum Culling', () => {
  const stats = simulateTerrainStreaming(0, 0, 75, 512, false);

  assert.ok(stats.totalCachedChunks > 0, 'Cached chunks should be greater than 0');
  assert.ok(stats.visibleChunks > 0, 'Visible chunks should be greater than 0');
  assert.ok(stats.culledChunks > 0, 'Frustum culling should cull off-screen chunks');
  assert.equal(
    stats.totalCachedChunks,
    stats.visibleChunks + stats.culledChunks,
    'Visible + culled should equal cached chunks'
  );

  // LOD distribution check
  assert.ok(stats.lod0UltraChunks > 0, 'Must have LOD0 Ultra chunks within 128m');
  assert.ok(stats.totalVertices > 1000, 'Total mesh vertices should be substantial');
  assert.ok(stats.estimatedMemoryKb > 50, 'Estimated memory should be tracked in KB');

  // Android onTrimMemory critical budget test (max 36 chunks)
  const trimmedStats = simulateTerrainStreaming(0, 0, 75, 512, true);
  assert.ok(
    trimmedStats.totalCachedChunks <= 36,
    'Trim critical mode must bound cache to 36 chunks'
  );
  assert.ok(
    trimmedStats.estimatedMemoryKb < stats.estimatedMemoryKb,
    'Trimmed memory must be less than normal memory'
  );
});

test('Deterministic Fractal Terrain Elevation Continuity', () => {
  const h1 = evaluateFractalElevation(100, 200);
  const h2 = evaluateFractalElevation(100, 200);
  assert.equal(h1, h2, 'Fractal elevation evaluation must be deterministic');

  const hNearby = evaluateFractalElevation(101, 201);
  assert.ok(
    Math.abs(h1 - hNearby) < 5.0,
    'Nearby elevation points must exhibit continuous smooth variation'
  );
});

test('C++20 Memory Arena, Slab Pool & Fixed-Step 20Hz Game Loop Simulation', () => {
  const nominal = simulateMemoryAndGameLoop({
    frameDeltaMs: 75,
    entityCount: 512,
    targetFps: 120,
    thermalStatus: 'none',
  });
  assert.equal(nominal.deltaWasClamped, false);
  assert.equal(nominal.fixedStepsExecuted, 1);
  assert.equal(nominal.interpolationAlpha, 0.5);
  assert.equal(nominal.effectiveRenderFps, 120);
  assert.equal(nominal.scratchCapacityKb, 256);
  assert.equal(nominal.slabPoolCapacity, 512);

  // Anti-spiral-of-death delta clamp (max 250ms = 5 steps @ 20Hz) & ADPF throttling
  const spiked = simulateMemoryAndGameLoop({
    frameDeltaMs: 900,
    entityCount: 8192,
    targetFps: 120,
    thermalStatus: 'critical',
  });
  assert.equal(spiked.deltaWasClamped, true);
  assert.equal(spiked.clampedDeltaMs, 250);
  assert.equal(spiked.fixedStepsExecuted, 5);
  assert.equal(spiked.effectiveRenderFps, 30);
  assert.ok(spiked.scratchUsedKb <= spiked.scratchCapacityKb);
});

test('Castle Progression Parity aligns Lv 0-100, T1-T20 unlocks, and 1,000T/1T capacities', () => {
  const lv0 = simulateCastleProgressionParity(0);
  assert.equal(lv0.unlockedTroopTier, 1);
  assert.equal(lv0.castleTroopCapacity, 10_000n);
  assert.equal(lv0.rallyCapacity, 5_000n);
  assert.ok(lv0.nextUpgradeCost !== null);

  const lv50 = simulateCastleProgressionParity(50);
  assert.equal(lv50.unlockedTroopTier, 11);

  const lv100 = simulateCastleProgressionParity(100);
  assert.equal(lv100.unlockedTroopTier, 20);
  assert.equal(lv100.castleTroopCapacity, MAX_CASTLE_TROOP_CAPACITY);
  assert.equal(lv100.rallyCapacity, MAX_RALLY_CAPACITY);
  assert.equal(lv100.nextUpgradeCost, null);
});
