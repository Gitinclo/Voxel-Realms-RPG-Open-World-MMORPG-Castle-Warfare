/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createVoxelTerrain,
  createVoxelCastle,
  createResourceNodeMesh,
  createNPCMesh,
  createMonsterMesh,
  createPlayerMesh,
  updateWorldShaderUniforms,
  worldShaderUniforms,
} from './proceduralWorld';
import {
  INITIAL_APPEARANCE,
  INITIAL_HEROES,
  INITIAL_MONSTERS,
  INITIAL_NPCS,
  INITIAL_RESOURCE_NODES,
  INITIAL_RESOURCES,
  INITIAL_TROOPS,
} from './initialData';
import { CPP_CODE_MODULES, CPP_ENGINE_SPEC, getSimulatedEngineStats } from './cppEngine';

test('procedural voxel terrain builds instanced meshes, Genshin waypoints, Celestia sky islands, and animated water plane cleanly', () => {
  const terrain = createVoxelTerrain();
  assert.equal(terrain.name, 'VoxelTerrain');
  assert.ok(
    terrain.children.length >= 10,
    'Terrain contains grass, stone, foliage tufts, waypoints, mountain peaks, sky islands, and water'
  );

  const waterMesh = terrain.getObjectByName('VoxelWaterPlane');
  assert.ok(waterMesh, 'Terrain includes animated PBR VoxelWaterPlane mesh');

  const waypoint = terrain.getObjectByName('TeleportWaypoint_0');
  assert.ok(waypoint, 'Terrain includes Genshin-style TeleportWaypoint_0 monument');
  assert.ok(terrain.getObjectByName('WaypointCrystal_0'), 'Includes hovering WaypointCrystal_0');

  const skyIsland = terrain.getObjectByName('CelestiaSkyIsland_0');
  assert.ok(skyIsland, 'Terrain includes Floating CelestiaSkyIsland_0 in upper horizon');

  updateWorldShaderUniforms(12.5, 0.16, 0.88, 0.28, 0.72, 0.14, 1.35, 0.65);
  assert.equal(worldShaderUniforms.uTime.value, 12.5);
  assert.equal(worldShaderUniforms.uWaveHeight.value, 0.14);
  assert.equal(worldShaderUniforms.uWindStrength.value, 1.35);
});

test('createVoxelCastle scales geometry and celestial runic spire rings across levels 1 to 100', () => {
  const castleLv1 = createVoxelCastle(1);
  assert.equal(castleLv1.name, 'PlayerCastle');
  assert.ok(castleLv1.getObjectByName('CastleSpireRingOuter'));
  assert.ok(castleLv1.getObjectByName('CastleSpireRingInner'));

  const castleLv80 = createVoxelCastle(80);
  const spireRingOuter = castleLv80.getObjectByName('CastleSpireRingOuter');
  assert.ok(spireRingOuter, 'Lv.80 castle includes counter-rotating celestial runic spire rings');
  assert.ok(castleLv80.children.length >= castleLv1.children.length);
});

test('createResourceNodeMesh, createNPCMesh, and createMonsterMesh build valid 3D scene graphs', () => {
  for (const node of INITIAL_RESOURCE_NODES) {
    const mesh = createResourceNodeMesh(node);
    assert.equal(mesh.name, `ResourceNode_${node.type}_${node.level}`);
    assert.ok(mesh.children.length >= 3);
  }

  for (const npc of INITIAL_NPCS) {
    const mesh = createNPCMesh(npc);
    assert.equal(mesh.name, `NPC_${npc.id}`);
    assert.ok(
      mesh.children.length >= 6,
      'NPC has articulated legs, torso, belt, arms, head, and role gear'
    );
  }

  for (const monster of INITIAL_MONSTERS) {
    const mesh = createMonsterMesh(monster);
    assert.equal(mesh.name, `Monster_${monster.id}`);
    assert.ok(
      mesh.getObjectByName('MonsterTelegraphRing'),
      'Monster includes ground attack telegraph ring'
    );
    if (monster.isWorldBoss || monster.level > 500) {
      assert.ok(
        mesh.getObjectByName('OrbitalCrystal_0'),
        'Boss monster includes floating orbital crystals'
      );
    }
  }
});

test('createPlayerMesh renders realm-specific cultivation auras and Red-Name karma ring', () => {
  // Qi Refinement (0): No special aura child meshes
  const qiAvatar = createPlayerMesh(INITIAL_APPEARANCE, 0, 1, false);
  const qiAura = qiAvatar.getObjectByName('CultivationAuraGroup');
  assert.ok(qiAura);
  assert.equal(qiAura.children.length, 0, 'Qi Refinement has no aura visual meshes');

  // Foundation Establishment (1): Faint White Glow
  const foundationAvatar = createPlayerMesh(INITIAL_APPEARANCE, 1, 1, false);
  assert.ok(
    foundationAvatar.getObjectByName('CultivationFoundationGlow'),
    'Foundation Establishment renders faint white spiritual mist shell'
  );

  // Golden Core (2): Spinning Chest & Back Golden Core
  const goldenCoreAvatar = createPlayerMesh(INITIAL_APPEARANCE, 2, 1, false);
  assert.ok(goldenCoreAvatar.getObjectByName('CultivationChestCore'));
  assert.ok(goldenCoreAvatar.getObjectByName('CultivationGoldenCore'));

  // Nascent Soul (3): Floating Nascent Baby Avatar
  const nascentAvatar = createPlayerMesh(INITIAL_APPEARANCE, 3, 1, false);
  assert.ok(nascentAvatar.getObjectByName('CultivationNascentBaby'));

  // Dao Creator (21) + Red Name Karma Ring
  const creatorAvatar = createPlayerMesh(INITIAL_APPEARANCE, 21, 6, true);
  const halos = creatorAvatar.getObjectByName('CultivationDivineHalos');
  assert.ok(halos, 'Dao Creator renders concentric divine halo group');
  assert.equal(halos.children.length, 6, 'Halo count matches mastered Great Dao rules');
  assert.ok(
    creatorAvatar.getObjectByName('RedNameKarmaRing'),
    'Red-Name player renders crimson karma warning ring'
  );
});

test('C++20 engine telemetry and initial world data remain consistent and non-empty', () => {
  const stats = getSimulatedEngineStats();
  assert.equal(stats.tickRateHz, 60.0);
  assert.equal(stats.peakLuminanceNits, 4000);
  assert.equal(CPP_CODE_MODULES.length, 13);
  assert.ok(
    CPP_CODE_MODULES.some(
      (m) => m.id === 'cpp20_guardrail_stack' && m.code.includes('BasedOnStyle: LLVM')
    ),
    'Includes C++20 Guardrail Stack module (.clang-format, .clang-tidy, vcpkg.json, RAII smart pointers)'
  );
  assert.ok(
    CPP_CODE_MODULES.some((m) => m.id === 'android_hdr10_vulkan') &&
      CPP_CODE_MODULES.some((m) => m.id === 'core_ecs_aoi') &&
      CPP_CODE_MODULES.some((m) => m.id === 'memory_allocators') &&
      CPP_CODE_MODULES.some((m) => m.id === 'game_loop_core') &&
      CPP_CODE_MODULES.some((m) => m.id === 'progression_128bit_kernel') &&
      CPP_CODE_MODULES.some((m) => m.id === 'day_night_engine') &&
      CPP_CODE_MODULES.some((m) => m.id === 'terrain_streamer'),
    'Includes Android Vulkan HDR10+, SoA ECS/AOI, Memory Allocators, Fixed-Step Loop, 128-bit Progression, Day/Night, and Terrain Streamer modules'
  );
  assert.ok(CPP_ENGINE_SPEC.features.length >= 7);

  assert.ok(INITIAL_RESOURCES.wood > 0n);
  assert.ok(Object.keys(INITIAL_TROOPS).length >= 9);
  assert.ok(INITIAL_HEROES.length >= 4);
  assert.ok(INITIAL_NPCS.length >= 5);
  assert.ok(INITIAL_MONSTERS.length >= 4);
});

test('applyCrossPlatformPipeline mutates real Three.js LOD chains, InstancedMesh counts, small-prop shadows, and shader uniforms', async () => {
  const THREE = await import('three');
  const { applyCrossPlatformPipeline } = await import('./proceduralWorld');
  const scene = new THREE.Scene();
  const terrain = createVoxelTerrain();
  scene.add(terrain);

  const mobileSummary = applyCrossPlatformPipeline(scene, {
    anisotropySamples: 4,
    compressionFormat: 'ASTC',
    runtimeCanvasResolutionPx: 256,
    grassTuftInstanceCount: 320,
    normalMapIntensity: 0.5,
    lodBias: 2,
    skipLod0InMemory: true,
    smallPropCastShadows: false,
    bakedLightmapIntensity: 1.15,
    useRimLight: false,
    useDetailNormals: false,
    useParallax: false,
    useSubsurface: false,
  });

  assert.equal(mobileSummary.activeCanvasResolutionPx, 256);
  assert.ok(mobileSummary.lodObjectsReconfiguredCount > 0);
  assert.ok(mobileSummary.smallPropsShadowCulledCount > 0);
  assert.equal(mobileSummary.instancedFoliageActiveCount, 320);
  assert.equal(mobileSummary.detailNormalsActive, false);
  assert.equal(mobileSummary.parallaxBumpActive, false);
  assert.equal(worldShaderUniforms.uUseRimLight.value, 0.0);
  assert.equal(worldShaderUniforms.uUseDetailNormals.value, 0.0);

  const pcUltraSummary = applyCrossPlatformPipeline(scene, {
    anisotropySamples: 16,
    compressionFormat: 'BC7',
    runtimeCanvasResolutionPx: 1024,
    grassTuftInstanceCount: 800,
    normalMapIntensity: 1.15,
    lodBias: 0,
    skipLod0InMemory: false,
    smallPropCastShadows: true,
    bakedLightmapIntensity: 0.75,
    useRimLight: true,
    useDetailNormals: true,
    useParallax: true,
    useSubsurface: true,
  });

  assert.equal(pcUltraSummary.activeCanvasResolutionPx, 1024);
  assert.ok(pcUltraSummary.instancedFoliageActiveCount > mobileSummary.instancedFoliageActiveCount);
  assert.equal(pcUltraSummary.detailNormalsActive, true);
  assert.equal(pcUltraSummary.parallaxBumpActive, true);
  assert.equal(worldShaderUniforms.uUseRimLight.value, 1.0);
  assert.equal(worldShaderUniforms.uUseDetailNormals.value, 1.0);
});

test('createVolumetricCloudCanopy and applyRealismPipelineFlags toggle all 10 realism layers cleanly', async () => {
  const THREE = await import('three');
  const { createVolumetricCloudCanopy, updateVolumetricCloudCanopy, applyRealismPipelineFlags } =
    await import('./proceduralWorld');
  const { FLAT_BASELINE_FLAGS, ALL_REALISM_STAGES_ON } = await import('./renderingPipeline10');

  const scene = new THREE.Scene();
  const terrain = createVoxelTerrain();
  const castle = createVoxelCastle(20);
  const clouds = createVolumetricCloudCanopy();
  scene.add(terrain, castle, clouds.group);

  assert.ok(terrain.getObjectByName('VoxelPineGroveTrunkInstanced'));
  assert.ok(terrain.getObjectByName('VoxelPineGroveCanopyInstanced'));
  assert.ok(clouds.group.getObjectByName('VolumetricCloudStrataLower'));

  updateVolumetricCloudCanopy(
    clouds,
    4.5,
    new THREE.Vector3(0.4, 0.8, 0.3).normalize(),
    0.5,
    1.0,
    0xfffbeb
  );
  assert.equal(clouds.uniforms.uTime.value, 4.5);

  applyRealismPipelineFlags(scene, FLAT_BASELINE_FLAGS);
  assert.equal(worldShaderUniforms.uUseDetailNormals.value, 0.0);
  assert.equal(worldShaderUniforms.uUseRimLight.value, 0.0);
  assert.equal(worldShaderUniforms.uUseSsrReflections.value, 0.0);
  const grassTufts = terrain.getObjectByName('VoxelGrassTuftsInstanced');
  assert.equal(grassTufts?.visible, false);

  applyRealismPipelineFlags(scene, ALL_REALISM_STAGES_ON);
  assert.equal(worldShaderUniforms.uUseDetailNormals.value, 1.0);
  assert.equal(worldShaderUniforms.uUseRimLight.value, 1.0);
  assert.equal(worldShaderUniforms.uUseSsrReflections.value, 1.0);
  assert.equal(grassTufts?.visible, true);
});
