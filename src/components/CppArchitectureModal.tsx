/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { X, Cpu, Terminal, Sparkles, Sun, HardDrive, Activity } from 'lucide-react';
import type { GraphicsQualityPreset, TargetPlatform } from '../game/graphicsEngine';
import {
  ARCHITECT_RELEASE_DATE_DISPLAY,
  ARCHITECT_RELEASE_VERSION,
  GpuComputeBackendId,
  HardwareIsaId,
  MemoryLayoutStrategy,
  TargetRefreshRateHz,
  ThermalTdpEnvelopeId,
  generateArchitectCompatibilityDiagnostic,
} from '../game/architectOptimization';
import type { Hdr10DisplayPreset } from './GameCanvas';
import type { LiveSiegeTelemetry } from '../lib/siegeWsClient';
import { sound } from '../game/audio';
import { OverviewTelemetryTab } from './cpp/OverviewTelemetryTab';
import { ArchitectHardwareTab } from './cpp/ArchitectHardwareTab';
import { DayNightTerrainTab } from './cpp/DayNightTerrainTab';
import { MemoryLoopParityTab } from './cpp/MemoryLoopParityTab';
import { CppCodeModulesTab } from './cpp/CppCodeModulesTab';

type CppStudioTabId = 'overview' | 'architect' | 'daynight' | 'memory' | 'modules';

const STUDIO_TABS: ReadonlyArray<{
  id: CppStudioTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview & Audit', icon: Activity },
  { id: 'architect', label: 'Hardware Architect', icon: Sparkles },
  { id: 'daynight', label: 'Day/Night & Terrain', icon: Sun },
  { id: 'memory', label: 'Memory & Parity', icon: HardDrive },
  { id: 'modules', label: 'C++20 Modules', icon: Terminal },
];

interface CppArchitectureModalProps {
  targetPlatform?: TargetPlatform;
  graphicsQuality?: GraphicsQualityPreset;
  hdPackMounted?: boolean;
  hdr10Preset?: Hdr10DisplayPreset;
  liveWsTelemetry?: LiveSiegeTelemetry | null;
  onChangeTargetPlatform?: (platform: TargetPlatform) => void;
  onChangeGraphicsQuality?: (quality: GraphicsQualityPreset) => void;
  onToggleHdPackMounted?: () => void;
  onChangeHdr10Preset?: (preset: Hdr10DisplayPreset) => void;
  onClose: () => void;
}

export const CppArchitectureModal: React.FC<CppArchitectureModalProps> = ({
  targetPlatform = 'pc_console',
  graphicsQuality = 'ultra',
  hdPackMounted = false,
  hdr10Preset = 'hdr10_1000',
  liveWsTelemetry = null,
  onChangeTargetPlatform,
  onChangeGraphicsQuality,
  onToggleHdPackMounted,
  onChangeHdr10Preset,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<CppStudioTabId>('overview');

  // Software & Hardware Architect Optimizer interactive state (persists across tab switches)
  const [isaId, setIsaId] = useState<HardwareIsaId>('x86_64_avx512');
  const [gpuBackendId, setGpuBackendId] = useState<GpuComputeBackendId>('vulkan_1_3');
  const [thermalEnvelopeId, setThermalEnvelopeId] =
    useState<ThermalTdpEnvelopeId>('enthusiast_desktop_350w');
  const [memoryLayout, setMemoryLayout] = useState<MemoryLayoutStrategy>('soa_contiguous');
  const [logicalCores, setLogicalCores] = useState<number>(16);
  const [targetRefreshHz, setTargetRefreshHz] = useState<TargetRefreshRateHz>(60);

  const architectReport = useMemo(
    () =>
      generateArchitectCompatibilityDiagnostic({
        isaId,
        gpuBackendId,
        thermalEnvelopeId,
        memoryLayout,
        entityCount: 100_000,
        logicalCores,
        targetRefreshHz,
      }),
    [isaId, gpuBackendId, thermalEnvelopeId, memoryLayout, logicalCores, targetRefreshHz]
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/90">
      <div className="relative w-full max-w-5xl bg-slate-900 border-2 border-emerald-500/40 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="relative px-4 sm:px-6 py-4 bg-gradient-to-r from-emerald-950/85 via-slate-900 to-cyan-950/85 border-b border-emerald-500/30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/50 text-emerald-400 shrink-0">
              <Cpu className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-xl font-bold font-cinzel text-emerald-100">
                  Software &amp; Hardware Architect Studio · C++20 Engine
                </h2>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-mono font-bold">
                  {ARCHITECT_RELEASE_VERSION} · {ARCHITECT_RELEASE_DATE_DISPLAY} · Score{' '}
                  {architectReport.overallOptimizationScore}/100
                </span>
              </div>
              <p className="text-xs text-emerald-200/75 truncate mt-0.5">
                x86_64 AVX-512 · ARM64 SVE2 · Apple Silicon 128B UMA · RISC-V RVV 1.0 · SoA Memory ·
                Lock-Free Job DAG
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Tab Bar — mounts only the active tab panel for responsive frame pacing */}
        <div
          role="tablist"
          aria-label="Architect Studio Sections"
          className="px-4 sm:px-6 py-2.5 bg-slate-950/90 border-b border-slate-800 flex items-center gap-1.5 overflow-x-auto shrink-0"
        >
          {STUDIO_TABS.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                data-testid={`cpp-studio-tab-${tab.id}`}
                onClick={() => {
                  sound.playButton();
                  setActiveTab(tab.id);
                }}
                className={`px-3 py-2 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 border transition-colors whitespace-nowrap min-h-[38px] cursor-pointer ${
                  selected
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Tab Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 text-slate-200">
          {activeTab === 'overview' && (
            <OverviewTelemetryTab
              hdr10Preset={hdr10Preset}
              liveWsTelemetry={liveWsTelemetry}
              onChangeHdr10Preset={onChangeHdr10Preset}
            />
          )}
          {activeTab === 'architect' && (
            <ArchitectHardwareTab
              targetPlatform={targetPlatform}
              graphicsQuality={graphicsQuality}
              hdPackMounted={hdPackMounted}
              onChangeTargetPlatform={onChangeTargetPlatform}
              onChangeGraphicsQuality={onChangeGraphicsQuality}
              onToggleHdPackMounted={onToggleHdPackMounted}
              isaId={isaId}
              setIsaId={setIsaId}
              gpuBackendId={gpuBackendId}
              setGpuBackendId={setGpuBackendId}
              thermalEnvelopeId={thermalEnvelopeId}
              setThermalEnvelopeId={setThermalEnvelopeId}
              memoryLayout={memoryLayout}
              setMemoryLayout={setMemoryLayout}
              logicalCores={logicalCores}
              setLogicalCores={setLogicalCores}
              targetRefreshHz={targetRefreshHz}
              setTargetRefreshHz={setTargetRefreshHz}
              architectReport={architectReport}
            />
          )}
          {activeTab === 'daynight' && <DayNightTerrainTab />}
          {activeTab === 'memory' && <MemoryLoopParityTab />}
          {activeTab === 'modules' && <CppCodeModulesTab />}
        </div>
      </div>
    </div>
  );
};
