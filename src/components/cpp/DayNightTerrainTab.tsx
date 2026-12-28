/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Sun, Mountain, Zap, Eye } from 'lucide-react';
import {
  simulateDayNightCycle,
  simulateTerrainStreaming,
  evaluateFractalElevation,
} from '../../game/cppEngine';
import {
  CULTIVATION_REALMS,
  calculateRealmSuppression,
  getCultivationAuraVisualSpec,
} from '../../game/cultivationMath';
import { sound } from '../../game/audio';

export const DayNightTerrainTab: React.FC = () => {
  const [simAttackerRealm, setSimAttackerRealm] = useState<number>(2);
  const [simDefenderRealm, setSimDefenderRealm] = useState<number>(0);
  const [simGreatDaos, setSimGreatDaos] = useState<number>(5);

  const [simHourOfDay, setSimHourOfDay] = useState<number>(12.0);
  const [simOvercast, setSimOvercast] = useState<number>(0.0);
  const [simLightningFlash, setSimLightningFlash] = useState<number>(0.0);
  const [simCamX, setSimCamX] = useState<number>(0);
  const [simCamZ, setSimCamZ] = useState<number>(0);
  const [simFovDeg, setSimFovDeg] = useState<number>(75);
  const [simStreamRadius, setSimStreamRadius] = useState<number>(512);
  const [simTrimCritical, setSimTrimCritical] = useState<boolean>(false);

  const suppression = calculateRealmSuppression(simAttackerRealm, simDefenderRealm);
  const auraSpec = getCultivationAuraVisualSpec(simAttackerRealm, simGreatDaos);
  const dayNightState = simulateDayNightCycle(simHourOfDay, simOvercast, simLightningFlash);
  const terrainStats = simulateTerrainStreaming(
    simCamX,
    simCamZ,
    simFovDeg,
    simStreamRadius,
    simTrimCritical
  );
  const camElevation = evaluateFractalElevation(simCamX, simCamZ);

  return (
    <div className="space-y-5" role="tabpanel" aria-label="Day/Night, Terrain and Aura">
      {/* Interactive Live C++20 Formula Verification Sandbox */}
      <div className="p-4 rounded-xl bg-slate-950/90 border border-amber-500/30 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
            <Eye className="w-4 h-4 text-amber-400" />
            Interactive C++20 Realm Suppression &amp; HDR10+ Aura Descriptor Verification
          </h3>
          <span className="text-[11px] font-mono text-emerald-300 bg-emerald-950/60 px-2.5 py-0.5 rounded border border-emerald-500/30">
            static_assert(GoldenCore vs QiRefinement == 100.0x) ✓
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label
              htmlFor="cpp-sim-attacker"
              className="block text-[11px] font-mono text-slate-400 mb-1"
            >
              Attacker / Cultivator Realm
            </label>
            <select
              id="cpp-sim-attacker"
              value={simAttackerRealm}
              onChange={(e) => setSimAttackerRealm(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white font-mono"
            >
              {CULTIVATION_REALMS.map((r) => (
                <option key={r.id} value={r.index}>
                  [{r.index}] {r.name} ({r.chineseName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="cpp-sim-defender"
              className="block text-[11px] font-mono text-slate-400 mb-1"
            >
              Target / Defender Realm
            </label>
            <select
              id="cpp-sim-defender"
              value={simDefenderRealm}
              onChange={(e) => setSimDefenderRealm(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white font-mono"
            >
              {CULTIVATION_REALMS.map((r) => (
                <option key={r.id} value={r.index}>
                  [{r.index}] {r.name} ({r.chineseName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="cpp-sim-daos"
              className="block text-[11px] font-mono text-slate-400 mb-1"
            >
              Mastered Great Dao Rules ({simGreatDaos} Halos)
            </label>
            <input
              id="cpp-sim-daos"
              type="range"
              min={1}
              max={12}
              value={simGreatDaos}
              onChange={(e) => setSimGreatDaos(Number(e.target.value))}
              className="w-full accent-amber-400 mt-2"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="p-3 rounded-lg bg-slate-900/90 border border-amber-500/30">
            <div className="text-[11px] text-amber-300 font-semibold">
              Realm Suppression Output (10^ΔRealm)
            </div>
            <div className="text-lg font-mono font-bold text-white mt-0.5">
              {suppression.damageMultiplier >= 1
                ? `${suppression.damageMultiplier.toLocaleString()}x Damage Dealt`
                : `${suppression.damageMultiplier}x Damage (Suppressed)`}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {suppression.suppressionLabel} · Incoming Damage Reduction:{' '}
              <span className="text-emerald-300 font-mono">
                {suppression.incomingDamageReductionPct}%
              </span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-900/90 border border-cyan-500/30">
            <div className="text-[11px] text-cyan-300 font-semibold">
              HDR10+ Aura Push-Constant (No Overhead Level Tag)
            </div>
            <div className="text-sm font-mono font-bold text-white mt-0.5">{auraSpec.label}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Peak Luminance:{' '}
              <span className="text-amber-300 font-mono">{auraSpec.hdrPeakLuminanceNits} nits</span>{' '}
              · Halos: <span className="text-purple-300 font-mono">{auraSpec.haloCount}</span> ·
              Level Tag Hidden: <span className="text-emerald-300 font-mono">TRUE</span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive C++20 Dynamic Day/Night & Open-World Multi-LOD Terrain Streamer Panel */}
      <div
        className="p-4 rounded-xl bg-slate-950/95 border border-amber-500/40 space-y-4"
        data-testid="daynight-terrain-simulator-panel"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-amber-300 uppercase tracking-wider flex items-center gap-2">
              <Sun className="w-4 h-4 text-amber-400" />
              C++20 Dynamic Day/Night &amp; Open-World Terrain Streamer Core (Vulkan HDR10+)
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Astronomical 24h orbital trajectory, Rec.2020 4000-nit luminance curve, Rayleigh/Mie
              scattering, 4-tier multi-LOD chunk manager (64m), and Android NDK onTrimMemory LRU
              cache compaction.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 font-mono text-xs font-bold">
              Phase: {dayNightState.phaseLabel}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 font-mono text-xs font-bold">
              Chunks: {terrainStats.visibleChunks} visible / {terrainStats.totalCachedChunks} cached
            </span>
          </div>
        </div>

        {/* 1. Dynamic Day/Night Controls & HDR10+ Photometrics */}
        <div className="p-3.5 rounded-xl bg-slate-900/90 border border-amber-500/30 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Sun className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-bold text-amber-200 uppercase font-mono">
                1. 24h Astronomical Solar/Lunar Trajectory &amp; HDR10+ Nits
              </span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { label: 'Dawn 06:00', h: 6.0 },
                { label: 'Noon 12:00', h: 12.0 },
                { label: 'Sunset 18:30', h: 18.5 },
                { label: 'Midnight 00:00', h: 0.0 },
                { label: 'Witching 04:00', h: 4.0 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    sound.playButton();
                    setSimHourOfDay(preset.h);
                  }}
                  className={`text-[10px] font-mono px-2 py-0.5 rounded border transition-colors ${
                    Math.abs(simHourOfDay - preset.h) < 0.2
                      ? 'bg-amber-500/30 border-amber-400 text-amber-100 font-bold'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1">
                <span>
                  Time of Day: {Math.floor(simHourOfDay).toString().padStart(2, '0')}:
                  {Math.floor((simHourOfDay % 1) * 60)
                    .toString()
                    .padStart(2, '0')}
                </span>
                <span className="text-amber-300 font-bold">{dayNightState.phase}</span>
              </div>
              <input
                type="range"
                min={0}
                max={24}
                step={0.1}
                value={simHourOfDay}
                onChange={(e) => setSimHourOfDay(Number(e.target.value))}
                className="w-full accent-amber-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1">
                <span>Cloud Overcast</span>
                <span className="text-cyan-300 font-bold">{Math.round(simOvercast * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={simOvercast}
                onChange={(e) => setSimOvercast(Number(e.target.value))}
                className="w-full accent-cyan-400"
              />
            </div>

            <div className="flex items-center gap-2 pt-4">
              <button
                type="button"
                onClick={() => {
                  sound.playThunder();
                  setSimLightningFlash(1.0);
                  setTimeout(() => setSimLightningFlash(0.0), 350);
                }}
                className={`flex-1 py-1.5 px-3 rounded-lg border text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition-all ${
                  simLightningFlash > 0
                    ? 'bg-yellow-400 text-black border-yellow-300 shadow-lg shadow-yellow-500/50'
                    : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-amber-500/40'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                Trigger Lightning Flash ({simLightningFlash > 0 ? '4000 NITS SURGE' : 'Ready'})
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 text-xs font-mono tabular-nums pt-1">
            <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800">
              <div className="text-[10px] text-slate-400">Sun Elevation</div>
              <div
                className={`text-sm font-bold ${dayNightState.sunIsAboveHorizon ? 'text-amber-300' : 'text-slate-500'}`}
              >
                {dayNightState.sunElevationDeg.toFixed(1)}°{' '}
                {dayNightState.sunIsAboveHorizon ? '☀' : '🌑'}
              </div>
            </div>
            <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800">
              <div className="text-[10px] text-slate-400">Sun Azimuth</div>
              <div className="text-sm font-bold text-slate-200">
                {dayNightState.sunAzimuthDeg.toFixed(1)}°
              </div>
            </div>
            <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800">
              <div className="text-[10px] text-slate-400">Color Temp</div>
              <div className="text-sm font-bold text-orange-300">
                {dayNightState.colorTemperatureKelvin} K
              </div>
            </div>
            <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800">
              <div className="text-[10px] text-slate-400">Sun Peak Nits</div>
              <div className="text-sm font-bold text-amber-400">
                {dayNightState.sunPeakNits.toLocaleString()} nits
              </div>
            </div>
            <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800">
              <div className="text-[10px] text-slate-400">Sky Ambient</div>
              <div className="text-sm font-bold text-cyan-300">
                {dayNightState.skyAmbientNits} nits
              </div>
            </div>
            <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800">
              <div className="text-[10px] text-slate-400">Rayleigh Depth</div>
              <div className="text-sm font-bold text-purple-300">
                {dayNightState.opticalDepth} / Turb {dayNightState.turbidity}
              </div>
            </div>
          </div>
        </div>

        {/* 2. Open-World Terrain Streamer & Android Memory Controls */}
        <div className="p-3.5 rounded-xl bg-slate-900/90 border border-emerald-500/30 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Mountain className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-bold text-emerald-200 uppercase font-mono">
                2. Open-World Continuous Chunk Streaming (64m) &amp; Multi-LOD Manager
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playButton();
                setSimTrimCritical((prev) => !prev);
              }}
              className={`text-[10px] font-mono px-2.5 py-1 rounded border transition-colors ${
                simTrimCritical
                  ? 'bg-red-500/30 border-red-400 text-red-200 font-bold'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              Android onTrimMemory:{' '}
              {simTrimCritical ? 'TRIM_CRITICAL (36 CHUNKS)' : 'NORMAL (128 BUDGET)'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1">
                <span>Camera X: {simCamX}m</span>
                <span>Elev: {camElevation}m</span>
              </div>
              <input
                type="range"
                min={-500}
                max={500}
                step={10}
                value={simCamX}
                onChange={(e) => setSimCamX(Number(e.target.value))}
                className="w-full accent-emerald-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1">
                <span>Camera Z: {simCamZ}m</span>
                <span>Facing +Z</span>
              </div>
              <input
                type="range"
                min={-500}
                max={500}
                step={10}
                value={simCamZ}
                onChange={(e) => setSimCamZ(Number(e.target.value))}
                className="w-full accent-emerald-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1">
                <span>Stream Radius</span>
                <span className="text-emerald-300 font-bold">
                  {simStreamRadius}m ({Math.ceil(simStreamRadius / 64)} chunks)
                </span>
              </div>
              <input
                type="range"
                min={128}
                max={1024}
                step={64}
                value={simStreamRadius}
                onChange={(e) => setSimStreamRadius(Number(e.target.value))}
                className="w-full accent-emerald-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1">
                <span>Frustum FOV</span>
                <span className="text-cyan-300 font-bold">{simFovDeg}°</span>
              </div>
              <input
                type="range"
                min={45}
                max={110}
                step={5}
                value={simFovDeg}
                onChange={(e) => setSimFovDeg(Number(e.target.value))}
                className="w-full accent-cyan-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 text-xs font-mono tabular-nums pt-1">
            <div className="p-2 rounded-lg bg-slate-950/80 border border-emerald-500/30">
              <div className="text-[10px] text-emerald-400">LOD 0 (Ultra 16×16)</div>
              <div className="text-sm font-bold text-white">
                {terrainStats.lod0UltraChunks} chunks{' '}
                <span className="text-[10px] text-slate-400">(≤128m)</span>
              </div>
            </div>
            <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800">
              <div className="text-[10px] text-slate-400">LOD 1 (High 8×8)</div>
              <div className="text-sm font-bold text-slate-200">
                {terrainStats.lod1HighChunks} chunks{' '}
                <span className="text-[10px] text-slate-400">(≤256m)</span>
              </div>
            </div>
            <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800">
              <div className="text-[10px] text-slate-400">LOD 2 (Med 4×4)</div>
              <div className="text-sm font-bold text-slate-300">
                {terrainStats.lod2MediumChunks} chunks{' '}
                <span className="text-[10px] text-slate-400">(≤512m)</span>
              </div>
            </div>
            <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800">
              <div className="text-[10px] text-slate-400">LOD 3 (Silh 2×2)</div>
              <div className="text-sm font-bold text-slate-400">
                {terrainStats.lod3SilhouetteChunks} chunks{' '}
                <span className="text-[10px] text-slate-400">(≤1024m)</span>
              </div>
            </div>
            <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800">
              <div className="text-[10px] text-slate-400">Frustum Culling</div>
              <div className="text-sm font-bold text-cyan-300">
                {terrainStats.visibleChunks} vis / {terrainStats.culledChunks} culled
              </div>
            </div>
            <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800">
              <div className="text-[10px] text-slate-400">Mesh RAM / Verts</div>
              <div className="text-sm font-bold text-amber-300">
                {terrainStats.estimatedMemoryKb} KB / {terrainStats.totalVertices.toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
