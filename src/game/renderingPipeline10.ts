/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type RealismStageId =
  | 'mesh_geometry'
  | 'pbr'
  | 'normal_map'
  | 'instancing'
  | 'volumetric_clouds'
  | 'shadow_map'
  | 'global_illumination'
  | 'screen_space_reflections'
  | 'particle_system'
  | 'bloom';

export interface RenderingPipelineFlags {
  mesh_geometry: boolean;
  pbr: boolean;
  normal_map: boolean;
  instancing: boolean;
  volumetric_clouds: boolean;
  shadow_map: boolean;
  global_illumination: boolean;
  screen_space_reflections: boolean;
  particle_system: boolean;
  bloom: boolean;
}

export interface RealismStageDescriptor {
  stepNumber: number;
  id: RealismStageId;
  shortLabel: string;
  keywordLabel: string;
  summary: string;
}

export const REALISM_PIPELINE_STAGES: readonly RealismStageDescriptor[] = [
  {
    stepNumber: 1,
    id: 'mesh_geometry',
    shortLabel: 'Mesh',
    keywordLabel: '1. Sculpted Geometry',
    summary: 'Multi-part chamfered stonework, fluted towers, and anatomical silhouettes',
  },
  {
    stepNumber: 2,
    id: 'pbr',
    shortLabel: 'PBR',
    keywordLabel: '2. PBR Materials',
    summary: 'Physically calibrated albedo maps, metalness, roughness, and dielectric contrast',
  },
  {
    stepNumber: 3,
    id: 'normal_map',
    shortLabel: 'Normals',
    keywordLabel: '3. Normal Maps',
    summary: 'Procedural normal and micro-bump surface relief across stone, grass, wood, and armor',
  },
  {
    stepNumber: 4,
    id: 'instancing',
    shortLabel: 'Instance',
    keywordLabel: '4. GPU Instancing',
    summary: 'Single-draw-call instanced grass tufts, wildflowers, alpine conifers, and cohorts',
  },
  {
    stepNumber: 5,
    id: 'volumetric_clouds',
    shortLabel: 'Clouds',
    keywordLabel: '5. Volumetric Clouds',
    summary: 'Layered FBM atmospheric sky canopy with solar forward scattering and horizon fade',
  },
  {
    stepNumber: 6,
    id: 'shadow_map',
    shortLabel: 'Shadows',
    keywordLabel: '6. Shadow Maps',
    summary: '2048px PCFSoftShadowMap directional shadows and soft ground contact occlusion',
  },
  {
    stepNumber: 7,
    id: 'global_illumination',
    shortLabel: 'GI',
    keywordLabel: '7. Global Illumination',
    summary: 'PMREM environment probe, sky-ground hemisphere bounce, baked AO, and Fresnel rim',
  },
  {
    stepNumber: 8,
    id: 'screen_space_reflections',
    shortLabel: 'SSR',
    keywordLabel: '8. Screen Space Reflections',
    summary: 'Reflective water planar mirror pass, wet stone clearcoat, and Fresnel sky speculars',
  },
  {
    stepNumber: 9,
    id: 'particle_system',
    shortLabel: 'Particles',
    keywordLabel: '9. Particle System',
    summary: 'Pooled firefly spirit motes, combat impact bursts, rain, and snowfall simulation',
  },
  {
    stepNumber: 10,
    id: 'bloom',
    shortLabel: 'Bloom',
    keywordLabel: '10. Bloom & ACES',
    summary: 'UnrealBloomPass HDR glow, ACES Filmic tone mapping, and split-tone color grading',
  },
] as const;

export const ALL_REALISM_STAGES_ON: RenderingPipelineFlags = {
  mesh_geometry: true,
  pbr: true,
  normal_map: true,
  instancing: true,
  volumetric_clouds: true,
  shadow_map: true,
  global_illumination: true,
  screen_space_reflections: true,
  particle_system: true,
  bloom: true,
};

export const FLAT_BASELINE_FLAGS: RenderingPipelineFlags = {
  mesh_geometry: false,
  pbr: false,
  normal_map: false,
  instancing: false,
  volumetric_clouds: false,
  shadow_map: false,
  global_illumination: false,
  screen_space_reflections: false,
  particle_system: false,
  bloom: false,
};

/**
 * Builds cumulative pipeline flags for Stage 0 (flat baseline) through Stage 10 (full realism).
 */
export function buildPipelineFlagsForStep(step: number): RenderingPipelineFlags {
  const clamped = Math.max(0, Math.min(REALISM_PIPELINE_STAGES.length, Math.floor(step)));
  const next: RenderingPipelineFlags = { ...FLAT_BASELINE_FLAGS };
  for (let i = 0; i < clamped; i++) {
    next[REALISM_PIPELINE_STAGES[i].id] = true;
  }
  return next;
}

export function countEnabledRealismStages(flags: RenderingPipelineFlags): number {
  let count = 0;
  for (const stage of REALISM_PIPELINE_STAGES) {
    if (flags[stage.id]) count++;
  }
  return count;
}

/**
 * Returns the highest contiguous step index (0..10) if flags match a cumulative prefix,
 * or null when individual stages were toggled non-sequentially.
 */
export function getCumulativeStepIndex(flags: RenderingPipelineFlags): number | null {
  let seenDisabled = false;
  let enabledPrefix = 0;
  for (const stage of REALISM_PIPELINE_STAGES) {
    const active = flags[stage.id];
    if (active && seenDisabled) {
      return null;
    }
    if (!active) {
      seenDisabled = true;
    } else {
      enabledPrefix++;
    }
  }
  return enabledPrefix;
}

export function serializePipelineFlags(flags: RenderingPipelineFlags): string {
  return REALISM_PIPELINE_STAGES.map((s) => (flags[s.id] ? '1' : '0')).join('');
}

export function resolvePipelineStatusSummary(flags: RenderingPipelineFlags): {
  enabledCount: number;
  totalCount: number;
  cumulativeStep: number | null;
  label: string;
} {
  const enabledCount = countEnabledRealismStages(flags);
  const totalCount = REALISM_PIPELINE_STAGES.length;
  const cumulativeStep = getCumulativeStepIndex(flags);

  if (enabledCount === 0) {
    return {
      enabledCount,
      totalCount,
      cumulativeStep: 0,
      label: 'Stage 0/10 · Flat Unlit Baseline',
    };
  }
  if (enabledCount === totalCount) {
    return {
      enabledCount,
      totalCount,
      cumulativeStep: totalCount,
      label: 'Stage 10/10 · Full Next-Gen Realism',
    };
  }
  if (cumulativeStep !== null) {
    const stage = REALISM_PIPELINE_STAGES[cumulativeStep - 1];
    return {
      enabledCount,
      totalCount,
      cumulativeStep,
      label: `Stage ${cumulativeStep}/10 · +${stage.shortLabel}`,
    };
  }
  return {
    enabledCount,
    totalCount,
    cumulativeStep: null,
    label: `Custom · ${enabledCount}/10 Stages Active`,
  };
}
