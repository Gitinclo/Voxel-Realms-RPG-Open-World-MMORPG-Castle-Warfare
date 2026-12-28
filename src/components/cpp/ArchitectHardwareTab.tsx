/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Cpu, Sparkles, Monitor, Smartphone, Sun, HardDrive } from 'lucide-react';
import {
  GraphicsQualityPreset,
  TargetPlatform,
  computeDeploymentBundleManifest,
  computeLightingStrategy,
  computeLodChainPolicy,
  computeMasterTextureImportOverride,
  computeUberShaderKeywords,
} from '../../game/graphicsEngine';
import {
  ARCHITECT_RELEASE_DATE_DISPLAY,
  RuntimeCompatibilityDiagnostic,
  GPU_BACKEND_COMPATIBILITY,
  GpuComputeBackendId,
  HARDWARE_ISA_PROFILES,
  HardwareIsaId,
  MemoryLayoutStrategy,
  THERMAL_TDP_ENVELOPES,
  TargetRefreshRateHz,
  ThermalTdpEnvelopeId,
} from '../../game/architectOptimization';
import { sound } from '../../game/audio';

interface ArchitectHardwareTabProps {
  targetPlatform: TargetPlatform;
  graphicsQuality: GraphicsQualityPreset;
  hdPackMounted: boolean;
  onChangeTargetPlatform?: (platform: TargetPlatform) => void;
  onChangeGraphicsQuality?: (quality: GraphicsQualityPreset) => void;
  onToggleHdPackMounted?: () => void;
  isaId: HardwareIsaId;
  setIsaId: (id: HardwareIsaId) => void;
  gpuBackendId: GpuComputeBackendId;
  setGpuBackendId: (id: GpuComputeBackendId) => void;
  thermalEnvelopeId: ThermalTdpEnvelopeId;
  setThermalEnvelopeId: (id: ThermalTdpEnvelopeId) => void;
  memoryLayout: MemoryLayoutStrategy;
  setMemoryLayout: React.Dispatch<React.SetStateAction<MemoryLayoutStrategy>>;
  logicalCores: number;
  setLogicalCores: (cores: number) => void;
  targetRefreshHz: TargetRefreshRateHz;
  setTargetRefreshHz: (hz: TargetRefreshRateHz) => void;
  architectReport: RuntimeCompatibilityDiagnostic;
}

export const ArchitectHardwareTab: React.FC<ArchitectHardwareTabProps> = ({
  targetPlatform,
  graphicsQuality,
  hdPackMounted,
  onChangeTargetPlatform,
  onChangeGraphicsQuality,
  onToggleHdPackMounted,
  isaId,
  setIsaId,
  gpuBackendId,
  setGpuBackendId,
  thermalEnvelopeId,
  setThermalEnvelopeId,
  memoryLayout,
  setMemoryLayout,
  logicalCores,
  setLogicalCores,
  targetRefreshHz,
  setTargetRefreshHz,
  architectReport,
}) => {
  const texOverride = computeMasterTextureImportOverride(
    targetPlatform,
    graphicsQuality,
    hdPackMounted
  );
  const lodPolicy = computeLodChainPolicy(targetPlatform, graphicsQuality, hdPackMounted);
  const lightingSpec = computeLightingStrategy(targetPlatform, graphicsQuality);
  const uberKeywords = computeUberShaderKeywords(targetPlatform, graphicsQuality, hdPackMounted);
  const bundleManifest = computeDeploymentBundleManifest(targetPlatform, hdPackMounted);

  return (
    <div className="space-y-5" role="tabpanel" aria-label="Hardware Architect and Pipeline">
      {/* Software Architect & Hardware Architect Compatibility & Optimization Panel */}
      <div
        className="p-4 rounded-xl bg-slate-950/95 border border-emerald-500/40 space-y-4"
        data-testid="architect-optimization-panel"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-emerald-300 uppercase tracking-wider flex items-center gap-2">
              <Cpu className="w-4 h-4 text-emerald-400" />
              Software &amp; Hardware Architect Compatibility Matrix (
              {ARCHITECT_RELEASE_DATE_DISPLAY})
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Configure CPU ISA vector widths, GPU compute backend, Thermal TDP envelope, SoA vs AoS
              memory layout, and Lock-Free Work-Stealing Job Thread Pool for 100,000 ECS entities.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span
              data-testid="architect-score-badge"
              className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 font-mono text-xs font-bold"
            >
              Optimization Score: {architectReport.overallOptimizationScore}/100
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-mono text-xs font-bold">
              Wasm SIMD128: {architectReport.wasmSimd128Compatible ? 'READY' : 'FALLBACK'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label
              htmlFor="arch-isa-select"
              className="block text-[11px] font-mono text-emerald-300 font-bold mb-1"
            >
              Hardware CPU ISA &amp; SIMD Profile
            </label>
            <select
              id="arch-isa-select"
              data-testid="arch-isa-select"
              value={isaId}
              onChange={(e) => {
                sound.playButton();
                setIsaId(e.target.value as HardwareIsaId);
              }}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white font-mono"
            >
              {Object.values(HARDWARE_ISA_PROFILES).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <div className="text-[10px] text-slate-400 font-mono mt-1">
              {architectReport.activeHardwareIsa.simdRegisterWidthBits}-bit (
              {architectReport.activeHardwareIsa.float32LanesPerRegister}× float32) ·{' '}
              {architectReport.activeHardwareIsa.cacheLineSizeBytes}B Cache Line ·{' '}
              {architectReport.activeHardwareIsa.peakGflopsPerCore} GFLOPS/core
            </div>
          </div>

          <div>
            <label
              htmlFor="arch-gpu-select"
              className="block text-[11px] font-mono text-cyan-300 font-bold mb-1"
            >
              Hardware GPU Compute &amp; Render Tier
            </label>
            <select
              id="arch-gpu-select"
              data-testid="arch-gpu-select"
              value={gpuBackendId}
              onChange={(e) => {
                sound.playButton();
                setGpuBackendId(e.target.value as GpuComputeBackendId);
              }}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white font-mono"
            >
              {Object.values(GPU_BACKEND_COMPATIBILITY).map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
            <div className="text-[10px] text-slate-400 font-mono mt-1">
              Min VRAM: {architectReport.activeGpuBackend.minRecommendedVramGb} GB · Max Instanced
              Draws: {architectReport.activeGpuBackend.maxInstancedDrawCallsPerFrame}/frame ·
              Fallback: {architectReport.activeGpuBackend.fallbackBackendId}
            </div>
          </div>

          <div>
            <label
              htmlFor="arch-thermal-select"
              className="block text-[11px] font-mono text-amber-300 font-bold mb-1"
            >
              Hardware Thermal &amp; TDP Envelope
            </label>
            <select
              id="arch-thermal-select"
              data-testid="arch-thermal-select"
              value={thermalEnvelopeId}
              onChange={(e) => {
                sound.playButton();
                setThermalEnvelopeId(e.target.value as ThermalTdpEnvelopeId);
              }}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white font-mono"
            >
              {Object.values(THERMAL_TDP_ENVELOPES).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
            <div className="text-[10px] text-slate-400 font-mono mt-1">
              Sustained: {architectReport.activeThermalEnvelope.sustainedTdpWatts}W (Boost{' '}
              {architectReport.activeThermalEnvelope.peakBoostWatts}W) · Throttle:{' '}
              {architectReport.activeThermalEnvelope.thermalThrottleThresholdC}°C
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-300">
                DOD Memory Layout (100k Entities)
              </span>
              <button
                type="button"
                data-testid="arch-toggle-memory-layout-btn"
                onClick={() => {
                  sound.playButton();
                  setMemoryLayout((prev) =>
                    prev === 'soa_contiguous' ? 'aos_legacy' : 'soa_contiguous'
                  );
                }}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold border transition-all cursor-pointer ${
                  memoryLayout === 'soa_contiguous'
                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                    : 'bg-rose-500/25 border-rose-400 text-rose-200'
                }`}
              >
                {memoryLayout === 'soa_contiguous'
                  ? 'SoA Contiguous (SIMD)'
                  : 'AoS Legacy (Object)'}
              </button>
            </div>
            <div className="text-[11px] font-mono text-slate-300">
              Hot Loop:{' '}
              <span className="text-white font-bold">
                {architectReport.memoryComparison.hotLoopFrameTimeMs} ms
              </span>{' '}
              ({architectReport.memoryComparison.speedupVsAosMultiplier}× vs AoS)
            </div>
            <div className="text-[10px] font-mono text-slate-400">
              L1/L2 Cache Miss:{' '}
              <span className="text-emerald-300">
                {architectReport.memoryComparison.estimatedCacheMissRatePct}%
              </span>{' '}
              · Bandwidth:{' '}
              <span className="text-cyan-300">
                {architectReport.memoryComparison.memoryBandwidthGbPerSecAt60Hz} GB/s
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="arch-cores-range"
                className="text-xs font-bold text-cyan-300 cursor-pointer"
              >
                Lock-Free Job Pool ({logicalCores} Cores)
              </label>
              <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-500/30">
                0.00ms Mutex Stall
              </span>
            </div>
            <input
              id="arch-cores-range"
              type="range"
              min={2}
              max={32}
              step={2}
              value={logicalCores}
              onChange={(e) => setLogicalCores(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
            <div className="text-[10px] font-mono text-slate-400">
              Active Workers: {architectReport.jobSystemReport.workerThreadsActive} · DAG Frame
              Time:{' '}
              <span className="text-white font-bold">
                {architectReport.jobSystemReport.totalFrameExecutionMs} ms
              </span>{' '}
              ({architectReport.jobSystemReport.parallelEfficiencyPct}% Eff.)
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-300">Frame-Budget Auto-Scaler</span>
              <div className="flex items-center gap-1">
                {([60, 120, 240] as TargetRefreshRateHz[]).map((hz) => (
                  <button
                    key={hz}
                    type="button"
                    onClick={() => {
                      sound.playButton();
                      setTargetRefreshHz(hz);
                    }}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border cursor-pointer ${
                      targetRefreshHz === hz
                        ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                        : 'bg-slate-950 border-slate-700 text-slate-400'
                    }`}
                  >
                    {hz}Hz
                  </button>
                ))}
              </div>
            </div>
            <div className="text-[11px] font-mono text-slate-300">
              Measured:{' '}
              <span className="text-white font-bold">
                {architectReport.frameBudgetReport.measuredFrameTimeMs} ms
              </span>{' '}
              / Budget {architectReport.frameBudgetReport.frameBudgetMs} ms
            </div>
            <div className="text-[10px] font-mono text-emerald-300 truncate">
              {architectReport.frameBudgetReport.governorActionLabel}
            </div>
          </div>
        </div>
      </div>

      {/* 5-Pillar Cross-Platform Engine Pipeline Interactive Control Center */}
      <div
        className="p-4 rounded-xl bg-slate-950/95 border border-cyan-500/40 space-y-4"
        data-testid="cross-platform-pipeline-panel"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              5-Pillar Cross-Platform Pipeline (PC/PS5/Xbox vs Mobile Android/iOS)
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Single 4K Master Source with automatic platform overrides, LOD Bias memory culling,
              Hybrid GI/Baked Lightmaps, Unified Uber Shader switches, and Addressable Bundles.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              data-testid="pipeline-platform-pc-btn"
              onClick={() => {
                sound.playButton();
                onChangeTargetPlatform?.('pc_console');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 border transition-all cursor-pointer ${
                targetPlatform === 'pc_console'
                  ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200 shadow-sm shadow-cyan-500/20'
                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              PC / PS5 / Xbox
            </button>
            <button
              type="button"
              data-testid="pipeline-platform-mobile-btn"
              onClick={() => {
                sound.playButton();
                onChangeTargetPlatform?.('mobile');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 border transition-all cursor-pointer ${
                targetPlatform === 'mobile'
                  ? 'bg-amber-500/25 border-amber-400 text-amber-200 shadow-sm shadow-amber-500/20'
                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Mobile (Android / iOS)
            </button>
            {(['ultra', 'high', 'balanced'] as GraphicsQualityPreset[]).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => {
                  sound.playButton();
                  onChangeGraphicsQuality?.(q);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold uppercase border transition-all cursor-pointer ${
                  graphicsQuality === q
                    ? 'bg-purple-500/25 border-purple-400 text-purple-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
            <div className="text-xs font-bold text-cyan-300 flex items-center justify-between">
              <span>1. Master Asset Workflow</span>
              <span
                className="px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/40 font-mono text-[10px]"
                data-testid="pipeline-texture-format"
              >
                {texOverride.compressionFormat} · {texOverride.maxPlatformResolutionPx}px
              </span>
            </div>
            <div className="text-[11px] text-slate-300 font-mono">
              Live WebGL2 Canvas:{' '}
              <span className="text-emerald-300 font-bold">
                {texOverride.runtimeCanvasResolutionPx}×{texOverride.runtimeCanvasResolutionPx}px
              </span>{' '}
              · Anisotropy: <span className="text-amber-300">{texOverride.anisotropySamples}×</span>
            </div>
            <div className="text-[11px] text-slate-400">
              Modeled Import Target:{' '}
              <span className="text-cyan-300">{texOverride.compressionLabel}</span> (from 4096px
              Master Spec)
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
            <div className="text-xs font-bold text-purple-300 flex items-center justify-between">
              <span>2. Geometry &amp; LOD Scaling</span>
              <span
                className="px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-500/40 font-mono text-[10px]"
                data-testid="pipeline-lod-bias"
              >
                LOD Bias +{lodPolicy.lodBias} · Best: LOD {lodPolicy.highestLoadedLodIndex}
              </span>
            </div>
            <div className="text-[11px] text-slate-300 font-mono">
              Live THREE.LOD Chain + InstancedMesh Foliage Scaling
            </div>
            <div className="text-[11px] text-slate-400">
              {lodPolicy.skipLod0InMemory ? (
                <span className="text-amber-300">
                  Mobile Skips LOD 0 at Dist 0m (Modeled -{lodPolicy.memorySavedMb} MB RAM saved)
                </span>
              ) : (
                <span className="text-emerald-300">
                  PC/Console Enables Full LOD 0 Close-Up Mesh &amp; 800 Grass Tufts
                </span>
              )}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
            <div className="text-xs font-bold text-amber-300 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <Sun className="w-3.5 h-3.5 text-amber-400" /> 3. Lighting Strategy
              </span>
              <span
                className="px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-500/40 font-mono text-[10px]"
                data-testid="pipeline-lighting-mode"
              >
                {lightingSpec.enableRealtimeGI ? 'HYBRID GI + BAKED' : 'BAKED LIGHTMAP'}
              </span>
            </div>
            <div className="text-[11px] text-slate-300 font-mono">
              Hybrid Probe/Rim:{' '}
              <span className="text-white">{lightingSpec.enableRealtimeGI ? 'ON' : 'OFF'}</span> ·
              FogExp2:{' '}
              <span className="text-white">
                {lightingSpec.enableVolumetricFog ? 'FULL' : 'REDUCED'}
              </span>
            </div>
            <div className="text-[11px] text-slate-400">
              Live Small-Prop <code className="text-slate-300">castShadow</code>:{' '}
              <span
                className={
                  lightingSpec.smallPropCastShadows ? 'text-emerald-300' : 'text-amber-300'
                }
              >
                {lightingSpec.smallPropCastShadows
                  ? 'ENABLED (PC/Console)'
                  : 'CULLED (Mobile Perf Culling)'}
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
            <div className="text-xs font-bold text-emerald-300 flex items-center justify-between">
              <span>4. Unified Uber Shader</span>
              <span
                className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-500/40 font-mono text-[10px]"
                data-testid="pipeline-shader-complexity"
              >
                {uberKeywords.mathComplexity === 'full_pbr_console'
                  ? '4 KEYWORDS ON'
                  : 'MOBILE ALU FAST'}
              </span>
            </div>
            <div className="text-[11px] text-slate-300 font-mono">
              Rim Uniform: {uberKeywords.USE_RIM_LIGHT ? 'ON' : 'OFF'} · normalScale:{' '}
              {uberKeywords.USE_DETAIL_NORMALS ? 'ACTIVE' : '0.0 (OFF)'}
            </div>
            <div className="text-[11px] text-slate-400 font-mono">
              bumpScale: {uberKeywords.USE_PARALLAX_OCCLUSION ? 'ACTIVE' : '0.0 (OFF)'} · SSS Wrap:{' '}
              {uberKeywords.USE_SUBSURFACE_SCATTERING ? 'ON' : 'OFF'}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5 md:col-span-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="text-xs font-bold text-cyan-200 flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-cyan-400" />
                <span>5. Deployment &amp; Addressable Asset Bundles (Modeled Manifest)</span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="text-xs font-mono font-bold text-emerald-300"
                  data-testid="pipeline-install-size"
                >
                  Install Size:{' '}
                  {bundleManifest.effectiveTotalInstallMb >= 1000
                    ? `${(bundleManifest.effectiveTotalInstallMb / 1000).toFixed(2)} GB`
                    : `${bundleManifest.effectiveTotalInstallMb} MB`}
                </span>
                {targetPlatform === 'mobile' && onToggleHdPackMounted && (
                  <button
                    type="button"
                    data-testid="pipeline-toggle-hd-pack-btn"
                    onClick={() => {
                      sound.playButton();
                      onToggleHdPackMounted();
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold border transition-all cursor-pointer ${
                      hdPackMounted
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                        : 'bg-amber-500/20 border-amber-400 text-amber-200 hover:bg-amber-500/30'
                    }`}
                  >
                    {hdPackMounted
                      ? '✓ HighDefinition Pack Mounted (+3.85 GB)'
                      : '⬇ Mount Optional HighDefinition Pack (+3.85 GB)'}
                  </button>
                )}
              </div>
            </div>
            <div className="text-[11px] text-slate-300">
              {targetPlatform === 'mobile' ? (
                <>
                  Modeled Base Mobile Build:{' '}
                  <span className="text-emerald-300 font-mono">640 MB</span> (&lt; 2GB Store Limit).
                  Toggling the optional{' '}
                  <span className="text-amber-300 font-mono">
                    {bundleManifest.hdAddressablePack.packId}
                  </span>{' '}
                  immediately promotes live WebGL2 CanvasTextures to 1024px and unlocks LOD 0 in the
                  3D viewport.
                </>
              ) : (
                <>
                  Modeled Console / PC Build:{' '}
                  <span className="text-cyan-300 font-mono">68.40 GB</span> (Simulates full 4K BC7
                  Master Texture &amp; LOD 0 packaging while running live 1024px WebGL2 procedural
                  PBR textures in-browser).
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
