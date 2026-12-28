/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { HardDrive } from 'lucide-react';
import {
  AdpfThermalStatus,
  simulateMemoryAndGameLoop,
  simulateCastleProgressionParity,
} from '../../game/cppEngine';
import { formatBigInt } from '../../game/math';
import { sound } from '../../game/audio';

export const MemoryLoopParityTab: React.FC = () => {
  const [simFrameDeltaMs, setSimFrameDeltaMs] = useState<number>(64);
  const [simEntityCount, setSimEntityCount] = useState<number>(1024);
  const [simTargetFps, setSimTargetFps] = useState<30 | 60 | 90 | 120>(120);
  const [simThermalStatus, setSimThermalStatus] = useState<AdpfThermalStatus>('none');
  const [simCastleLevel, setSimCastleLevel] = useState<number>(50);

  const memoryLoopReport = simulateMemoryAndGameLoop({
    frameDeltaMs: simFrameDeltaMs,
    entityCount: simEntityCount,
    targetFps: simTargetFps,
    thermalStatus: simThermalStatus,
  });
  const castleParity = simulateCastleProgressionParity(simCastleLevel);

  return (
    <div className="space-y-5" role="tabpanel" aria-label="Memory Arena and Castle Parity">
      <div
        className="p-4 rounded-xl bg-slate-950/95 border border-purple-500/40 space-y-4"
        data-testid="memory-loop-castle-parity-panel"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-purple-300 uppercase tracking-wider flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-purple-400" />
              C++20 Memory Arena, Fixed-Step 20Hz Loop &amp; Castle Lv 0–100 Parity
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Verify 250ms anti-spiral-of-death frame clamping, O(1) Monotonic Scratch Arena + Slab
              Pool allocation, and unified 1,000T Castle / 1T Rally scaling across C++ and
              TypeScript.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-1 rounded bg-purple-500/20 border border-purple-400/40 text-purple-200 font-mono text-xs font-bold tabular-nums">
              Fixed Steps: {memoryLoopReport.fixedStepsExecuted} (α=
              {memoryLoopReport.interpolationAlpha.toFixed(2)})
            </span>
            <span className="px-2.5 py-1 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-mono text-xs font-bold tabular-nums">
              Castle Lv.{castleParity.castleLevel} → T{castleParity.unlockedTroopTier}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-3.5 rounded-xl bg-slate-900/90 border border-purple-500/30 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-bold text-purple-200 uppercase font-mono">
                1. Arena &amp; Fixed-Step 20Hz Accumulator
              </span>
              <span className="text-[10px] font-mono text-slate-300 tabular-nums">
                Output FPS:{' '}
                <strong className="text-emerald-300">
                  {memoryLoopReport.effectiveRenderFps} Hz
                </strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1">
                  <label htmlFor="cpp-sim-frame-delta">Frame Delta: {simFrameDeltaMs} ms</label>
                  <span
                    className={
                      memoryLoopReport.deltaWasClamped
                        ? 'text-amber-300 font-bold'
                        : 'text-emerald-300'
                    }
                  >
                    {memoryLoopReport.deltaWasClamped
                      ? `Clamped ${memoryLoopReport.clampedDeltaMs}ms`
                      : 'Nominal'}
                  </span>
                </div>
                <input
                  id="cpp-sim-frame-delta"
                  data-testid="cpp-sim-frame-delta"
                  type="range"
                  min={4}
                  max={400}
                  step={2}
                  value={simFrameDeltaMs}
                  onChange={(e) => setSimFrameDeltaMs(Number(e.target.value))}
                  className="w-full accent-purple-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1">
                  <label htmlFor="cpp-sim-entity-count">Active Cohorts: {simEntityCount}</label>
                  <span className="text-cyan-300">256 KiB Cap</span>
                </div>
                <input
                  id="cpp-sim-entity-count"
                  data-testid="cpp-sim-entity-count"
                  type="range"
                  min={64}
                  max={4096}
                  step={64}
                  value={simEntityCount}
                  onChange={(e) => setSimEntityCount(Number(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
              <div className="flex items-center gap-1">
                <span className="text-slate-400 mr-1">Target:</span>
                {([30, 60, 90, 120] as const).map((fps) => (
                  <button
                    key={fps}
                    type="button"
                    onClick={() => {
                      sound.playButton();
                      setSimTargetFps(fps);
                    }}
                    className={`px-2 py-0.5 rounded border cursor-pointer ${
                      simTargetFps === fps
                        ? 'bg-purple-500/25 border-purple-400 text-purple-200 font-bold'
                        : 'bg-slate-950 border-slate-700 text-slate-400'
                    }`}
                  >
                    {fps}Hz
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                <span className="text-slate-400 mr-1">ADPF:</span>
                {(['none', 'moderate', 'severe', 'critical'] as const).map((th) => (
                  <button
                    key={th}
                    type="button"
                    onClick={() => {
                      sound.playButton();
                      setSimThermalStatus(th);
                    }}
                    className={`px-2 py-0.5 rounded border uppercase cursor-pointer ${
                      simThermalStatus === th
                        ? 'bg-amber-500/25 border-amber-400 text-amber-200 font-bold'
                        : 'bg-slate-950 border-slate-700 text-slate-400'
                    }`}
                  >
                    {th}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
              <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800">
                <div className="text-[10px] text-slate-400">Scratch Arena</div>
                <div className="text-sm font-bold text-purple-300">
                  {memoryLoopReport.scratchUsedKb} / {memoryLoopReport.scratchCapacityKb} KB
                </div>
              </div>
              <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800">
                <div className="text-[10px] text-slate-400">Slab Pool</div>
                <div className="text-sm font-bold text-cyan-300">
                  {memoryLoopReport.slabPoolCapacity} slots
                </div>
              </div>
              <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800">
                <div className="text-[10px] text-slate-400">Sim Accumulator</div>
                <div className="text-sm font-bold text-emerald-300">
                  {memoryLoopReport.remainingAccumulatorMs} ms
                </div>
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/90 border border-emerald-500/30 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-bold text-emerald-200 uppercase font-mono">
                2. Castle Lv 0–100 &amp; Trillion-Scale C++ Parity
              </span>
              <span className="text-[11px] font-mono text-amber-300 font-bold">
                {castleParity.era.name} ({castleParity.era.castleMultiplier}×)
              </span>
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mb-1">
                <label htmlFor="cpp-sim-castle-level">
                  Castle Level: Lv.{castleParity.castleLevel} / 100
                </label>
                <span className="text-emerald-300 font-bold">
                  Unlocked Troop Tier: T{castleParity.unlockedTroopTier}
                </span>
              </div>
              <input
                id="cpp-sim-castle-level"
                data-testid="cpp-sim-castle-level"
                type="range"
                min={0}
                max={100}
                step={1}
                value={simCastleLevel}
                onChange={(e) => setSimCastleLevel(Number(e.target.value))}
                className="w-full accent-emerald-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
              <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800">
                <div className="text-[10px] text-slate-400">Garrison Troop Cap</div>
                <div
                  className="text-sm font-bold text-emerald-300"
                  data-testid="cpp-parity-castle-cap"
                >
                  {formatBigInt(castleParity.castleTroopCapacity)} Troops
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800">
                <div className="text-[10px] text-slate-400">Clan Rally Cap</div>
                <div
                  className="text-sm font-bold text-amber-300"
                  data-testid="cpp-parity-rally-cap"
                >
                  {formatBigInt(castleParity.rallyCapacity)} Troops
                </div>
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 text-[11px] font-mono tabular-nums text-slate-300">
              {castleParity.nextUpgradeCost ? (
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  <span className="text-slate-400">Next Lv.{castleParity.castleLevel + 1}:</span>
                  <span>Wood {formatBigInt(castleParity.nextUpgradeCost.wood)}</span>
                  <span>Steel {formatBigInt(castleParity.nextUpgradeCost.steel)}</span>
                  <span>Copper {formatBigInt(castleParity.nextUpgradeCost.copper)}</span>
                  <span>Grain {formatBigInt(castleParity.nextUpgradeCost.grain)}</span>
                  <span>Oil {formatBigInt(castleParity.nextUpgradeCost.oil)}</span>
                  <span>Diamond {formatBigInt(castleParity.nextUpgradeCost.diamond)}</span>
                </div>
              ) : (
                <span className="text-amber-300 font-bold">
                  Max Level 100 Reached — 1,000.00T Garrison &amp; 1.00T Rally Active
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
