/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_REALISM_STAGES_ON,
  FLAT_BASELINE_FLAGS,
  REALISM_PIPELINE_STAGES,
  buildPipelineFlagsForStep,
  countEnabledRealismStages,
  getCumulativeStepIndex,
  resolvePipelineStatusSummary,
  serializePipelineFlags,
} from './renderingPipeline10';

test('REALISM_PIPELINE_STAGES defines all 10 sequential stages in exact order', () => {
  assert.equal(REALISM_PIPELINE_STAGES.length, 10);
  assert.deepEqual(
    REALISM_PIPELINE_STAGES.map((s) => s.id),
    [
      'mesh_geometry',
      'pbr',
      'normal_map',
      'instancing',
      'volumetric_clouds',
      'shadow_map',
      'global_illumination',
      'screen_space_reflections',
      'particle_system',
      'bloom',
    ]
  );
  assert.equal(countEnabledRealismStages(ALL_REALISM_STAGES_ON), 10);
  assert.equal(countEnabledRealismStages(FLAT_BASELINE_FLAGS), 0);
});

test('buildPipelineFlagsForStep builds cumulative stages from 0 to 10 and clamps out-of-range inputs', () => {
  const step0 = buildPipelineFlagsForStep(-4);
  assert.equal(serializePipelineFlags(step0), '0000000000');

  const step5 = buildPipelineFlagsForStep(5);
  assert.equal(serializePipelineFlags(step5), '1111100000');
  assert.equal(step5.volumetric_clouds, true);
  assert.equal(step5.shadow_map, false);

  const step10 = buildPipelineFlagsForStep(99);
  assert.equal(serializePipelineFlags(step10), '1111111111');
});

test('getCumulativeStepIndex and resolvePipelineStatusSummary distinguish sequential vs custom toggles', () => {
  assert.equal(getCumulativeStepIndex(FLAT_BASELINE_FLAGS), 0);
  assert.equal(getCumulativeStepIndex(ALL_REALISM_STAGES_ON), 10);
  assert.equal(getCumulativeStepIndex(buildPipelineFlagsForStep(6)), 6);

  const customFlags = {
    ...FLAT_BASELINE_FLAGS,
    pbr: true,
    bloom: true,
  };
  assert.equal(getCumulativeStepIndex(customFlags), null);

  assert.equal(
    resolvePipelineStatusSummary(FLAT_BASELINE_FLAGS).label,
    'Stage 0/10 · Flat Unlit Baseline'
  );
  assert.equal(
    resolvePipelineStatusSummary(buildPipelineFlagsForStep(5)).label,
    'Stage 5/10 · +Clouds'
  );
  assert.equal(resolvePipelineStatusSummary(customFlags).label, 'Custom · 2/10 Stages Active');
  assert.equal(
    resolvePipelineStatusSummary(ALL_REALISM_STAGES_ON).label,
    'Stage 10/10 · Full Next-Gen Realism'
  );
});
