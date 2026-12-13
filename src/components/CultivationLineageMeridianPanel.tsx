/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import type {
  BloodlineLineageId,
  CultivationNomenclaturePreset,
  InnatePhysiqueId,
  PlayerCultivationState,
  SpiritRootElement,
} from '../types/cultivation';
import type { WeatherType } from '../game/weather';
import {
  BLOODLINE_LINEAGE_SPECS,
  INNATE_PHYSIQUE_SPECS,
  MERIDIAN_NODES,
  SPIRIT_ROOT_GRADE_MULT,
  SPIRIT_ROOT_SPECS,
  awakenBloodlineTier,
  calculateHeritageBonuses,
  calculateMeridianBonuses,
  createInitialHeritageState,
  createInitialMeridianState,
  evaluateMindDemonStatus,
  purifySpiritRoot,
  resolveMindDemonEncounter,
  resolveSpiritRootGrade,
  temperInnatePhysique,
  unblockMeridianNode,
} from '../game/cultivationDeepSystems';

interface CultivationLineageMeridianPanelProps {
  cultivation: PlayerCultivationState;
  weather: WeatherType;
  preset: CultivationNomenclaturePreset;
  onUpdateCultivation: (next: PlayerCultivationState, feedbackMessage?: string) => void;
}

const ROOT_ORDER: readonly SpiritRootElement[] = [
  'lightning',
  'fire',
  'water',
  'earth',
  'wood',
  'ice',
  'void',
  'chaos',
];

const PHYSIQUE_ORDER: readonly InnatePhysiqueId[] = [
  'iron_meridian_body',
  'vajra_titan_body',
  'azure_lotus_dao_body',
  'starlight_astral_body',
];

const BLOODLINE_ORDER: readonly BloodlineLineageId[] = [
  'mortal_sovereign',
  'azure_dragon',
  'vermilion_phoenix',
  'void_qilin',
];

export const CultivationLineageMeridianPanel: React.FC<CultivationLineageMeridianPanelProps> = ({
  cultivation,
  weather,
  preset,
  onUpdateCultivation,
}) => {
  const [subView, setSubView] = useState<'heritage' | 'meridians'>('heritage');
  const [selectedMeridianId, setSelectedMeridianId] = useState<string>(MERIDIAN_NODES[0].id);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  const heritage =
    cultivation.heritage ??
    createInitialHeritageState(cultivation.selectedRoot, cultivation.rootPurityPct);
  const meridians = cultivation.meridians ?? createInitialMeridianState();

  const heritageBonuses = calculateHeritageBonuses(heritage, weather);
  const meridianBonuses = calculateMeridianBonuses(meridians);
  const mindDemonStatus = evaluateMindDemonStatus(cultivation);

  const activeRoot = SPIRIT_ROOT_SPECS[heritage.rootElement];
  const rootGrade = resolveSpiritRootGrade(heritage.rootPurityPct);
  const rootGradeMeta = SPIRIT_ROOT_GRADE_MULT[rootGrade];
  const activePhysique = INNATE_PHYSIQUE_SPECS[heritage.physiqueId];
  const activeBloodline = BLOODLINE_LINEAGE_SPECS[heritage.bloodlineId];
  const selectedMeridian =
    MERIDIAN_NODES.find((n) => n.id === selectedMeridianId) ?? MERIDIAN_NODES[0];
  const selectedMeridianStatus = meridians.nodes[selectedMeridian.id] ?? 'locked';

  const handlePurifyRoot = (element?: SpiritRootElement) => {
    const res = purifySpiritRoot(cultivation, element);
    setStatusFeedback(res.message);
    if (res.success) {
      onUpdateCultivation(res.updatedState, res.message);
    }
  };

  const handleTemperPhysique = (physiqueId?: InnatePhysiqueId) => {
    const res = temperInnatePhysique(cultivation, physiqueId);
    setStatusFeedback(res.message);
    if (res.success) {
      onUpdateCultivation(res.updatedState, res.message);
    }
  };

  const handleAwakenBloodline = (bloodlineId?: BloodlineLineageId) => {
    const res = awakenBloodlineTier(cultivation, bloodlineId);
    setStatusFeedback(res.message);
    if (res.success) {
      onUpdateCultivation(res.updatedState, res.message);
    }
  };

  const handleUnblockMeridian = (nodeId: string) => {
    const res = unblockMeridianNode(cultivation, nodeId);
    setStatusFeedback(res.message);
    if (res.success) {
      onUpdateCultivation(res.updatedState, res.message);
    }
  };

  const handleConfrontMindDemon = (tactic: 'stillness' | 'soul_blade' | 'dao_mantra') => {
    const res = resolveMindDemonEncounter(cultivation, tactic);
    setStatusFeedback(res.result.summary);
    onUpdateCultivation(res.updatedState, res.result.summary);
  };

  const formatLabel = (en: string, zh: string, cleanEn: string) =>
    preset === 'bilingual' ? `${en} (${zh})` : cleanEn;

  return (
    <div className="space-y-5">
      {/* Sub-view switcher & live summary strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-1 rounded-lg bg-slate-900/90 p-1 border border-slate-800">
          <button
            type="button"
            onClick={() => setSubView('heritage')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subView === 'heritage'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Spirit Roots, Physiques & Bloodlines
          </button>
          <button
            type="button"
            onClick={() => setSubView('meridians')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subView === 'meridians'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Meridian Veins ({meridianBonuses.unblockedCount}/{meridianBonuses.totalNodes}) & Mind
            Demons
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono tabular-nums">
          <span className="text-emerald-300">Qi Mult {heritageBonuses.qiAbsorptionMult}x</span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-300">
            Meridian Stability +{meridianBonuses.totalBreakthroughStabilityPct}%
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-slate-200">
            Spirit Stones {(cultivation.spiritStones ?? 0n).toLocaleString()}
          </span>
        </div>
      </div>

      {statusFeedback && (
        <div className="rounded-lg border border-slate-700 bg-slate-900/90 px-4 py-2.5 text-xs text-slate-200">
          {statusFeedback}
        </div>
      )}

      {subView === 'heritage' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Column 1: Elemental Spirit Root */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 space-y-3">
            <div className="space-y-1">
              <div className="text-xs text-slate-400">Elemental Spirit Root · Weather Linked</div>
              <h3 className="text-base font-bold text-white">
                {formatLabel(activeRoot.name, activeRoot.chineseName, activeRoot.cleanEnglishName)}
              </h3>
              <div className="text-xs text-slate-400 font-mono tabular-nums">
                {preset === 'bilingual'
                  ? `${rootGradeMeta.label} (${rootGradeMeta.chineseLabel})`
                  : rootGradeMeta.label}{' '}
                · Purity {heritage.rootPurityPct}% · Tribulation Resist +
                {heritageBonuses.tribulationResistPct}%
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">{activeRoot.summary}</p>
            <div className="text-xs font-medium text-cyan-300">
              {heritageBonuses.weatherSynergyLabel}
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-1">
              {ROOT_ORDER.map((el) => {
                const spec = SPIRIT_ROOT_SPECS[el];
                const isSelected = heritage.rootElement === el;
                return (
                  <button
                    key={el}
                    type="button"
                    onClick={() => handlePurifyRoot(el)}
                    className={`px-2.5 py-1.5 rounded-lg text-left text-xs border transition-colors whitespace-nowrap truncate ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-950/60 text-emerald-200 font-semibold'
                        : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {spec.element.charAt(0).toUpperCase() + spec.element.slice(1)} ·{' '}
                    {spec.favoredWeather}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => handlePurifyRoot()}
              disabled={heritage.rootPurityPct >= 100}
              className="w-full py-2 px-4 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white transition-colors whitespace-nowrap"
            >
              {heritage.rootPurityPct >= 100
                ? 'Spirit Root Purity Perfected'
                : `Purify Spirit Root (+4% · ${(250 + heritage.rootPurityPct * 12).toLocaleString()} Stones)`}
            </button>
          </div>

          {/* Column 2: Innate Physique */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 space-y-3">
            <div className="space-y-1">
              <div className="text-xs text-slate-400">
                Innate Body Physique · Tier {heritage.physiqueTier}/{activePhysique.maxTier}
              </div>
              <h3 className="text-base font-bold text-white">
                {formatLabel(
                  activePhysique.name,
                  activePhysique.chineseName,
                  activePhysique.cleanEnglishName
                )}
              </h3>
              <div className="text-xs text-slate-400 font-mono tabular-nums">
                Body DEF +{heritageBonuses.bodyDefenseBonusPct}% · Citadel HP +
                {heritageBonuses.fortificationHpBonusPct}%
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">{activePhysique.summary}</p>

            <div className="space-y-1.5 pt-1">
              {PHYSIQUE_ORDER.map((id) => {
                const spec = INNATE_PHYSIQUE_SPECS[id];
                const isSelected = heritage.physiqueId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleTemperPhysique(id)}
                    className={`w-full px-3 py-2 rounded-lg text-left text-xs border transition-colors flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'border-amber-500 bg-amber-950/40 text-amber-200 font-semibold'
                        : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <span className="truncate">
                      {preset === 'bilingual'
                        ? `${spec.name} (${spec.chineseName})`
                        : spec.cleanEnglishName}
                    </span>
                    <span className="font-mono tabular-nums text-[11px] text-slate-400 shrink-0">
                      DEF +{spec.bodyDefenseBonusPct}%
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => handleTemperPhysique()}
              disabled={heritage.physiqueTier >= activePhysique.maxTier}
              className="w-full py-2 px-4 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-500 disabled:opacity-45 text-white transition-colors whitespace-nowrap"
            >
              {heritage.physiqueTier >= activePhysique.maxTier
                ? 'Physique Tempered to Peak'
                : `Temper Physique to Tier ${heritage.physiqueTier + 1} (${(300 * (heritage.physiqueTier + 1) * (heritage.physiqueTier + 1)).toLocaleString()} Stones)`}
            </button>
          </div>

          {/* Column 3: Ancestral Bloodline Awakening */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 space-y-3">
            <div className="space-y-1">
              <div className="text-xs text-slate-400">
                Bloodline Awakening · Tier {heritage.bloodlineAwakeningTier}/
                {activeBloodline.maxAwakeningTier}
              </div>
              <h3 className="text-base font-bold text-white">
                {formatLabel(
                  activeBloodline.name,
                  activeBloodline.chineseName,
                  activeBloodline.cleanEnglishName
                )}
              </h3>
              <div className="text-xs text-slate-400 font-mono tabular-nums">
                Combat ATK +{heritageBonuses.combatPowerBonusPct}% · Breakthrough +
                {heritageBonuses.breakthroughBonusPct}%
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">{activeBloodline.summary}</p>

            <div className="space-y-1.5 pt-1">
              {BLOODLINE_ORDER.map((id) => {
                const spec = BLOODLINE_LINEAGE_SPECS[id];
                const isSelected = heritage.bloodlineId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleAwakenBloodline(id)}
                    className={`w-full px-3 py-2 rounded-lg text-left text-xs border transition-colors flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'border-fuchsia-500 bg-fuchsia-950/40 text-fuchsia-200 font-semibold'
                        : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <span className="truncate">
                      {preset === 'bilingual'
                        ? `${spec.name} (${spec.chineseName})`
                        : spec.cleanEnglishName}
                    </span>
                    <span className="font-mono tabular-nums text-[11px] text-slate-400 shrink-0">
                      +{spec.combatPowerPerTierPct}%/tier
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => handleAwakenBloodline()}
              disabled={heritage.bloodlineAwakeningTier >= activeBloodline.maxAwakeningTier}
              className="w-full py-2 px-4 rounded-lg text-xs font-semibold bg-fuchsia-600 hover:bg-fuchsia-500 disabled:opacity-45 text-white transition-colors whitespace-nowrap"
            >
              {heritage.bloodlineAwakeningTier >= activeBloodline.maxAwakeningTier
                ? 'Bloodline Fully Awakened'
                : `Awaken Bloodline Tier ${heritage.bloodlineAwakeningTier + 1} (${(450 * (heritage.bloodlineAwakeningTier + 1) * (heritage.bloodlineAwakeningTier + 1)).toLocaleString()} Stones)`}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Interactive 20-Node Meridian Vein Map */}
          <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-slate-900/75 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white">
                  {preset === 'bilingual'
                    ? 'Meridian Acupoint Channels (十二正经 · 奇经八脉)'
                    : 'Meridian Energy Channels (20 Nodes)'}
                </h3>
                <div className="text-xs text-slate-400 font-mono tabular-nums">
                  Unblocked {meridianBonuses.unblockedCount}/{meridianBonuses.totalNodes} ·
                  Perfected {meridianBonuses.perfectedCount} · Qi Rate +
                  {meridianBonuses.totalQiRateBonusPct}%
                </div>
              </div>
              {meridianBonuses.grandCycleCompleted && (
                <span className="text-xs font-semibold text-amber-300">Grand Cycle Complete</span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <svg
                viewBox="0 0 100 104"
                className="w-full max-w-[260px] mx-auto rounded-lg bg-slate-950/90 border border-slate-800 p-2"
                role="img"
                aria-label="Interactive Meridian Acupoint Diagram"
              >
                {/* Silhouette & Core Spine Path */}
                <circle cx="50" cy="14" r="7" fill="none" stroke="#334155" strokeWidth="1.2" />
                <path
                  d="M 50 21 L 50 76 M 34 26 L 66 26 M 34 26 L 24 52 M 66 26 L 76 52 M 50 76 L 38 92 M 50 76 L 62 92"
                  stroke="#1e293b"
                  strokeWidth="1.8"
                  fill="none"
                />
                {MERIDIAN_NODES.map((node, i) => {
                  const next = MERIDIAN_NODES[i + 1];
                  if (!next) return null;
                  const active = (meridians.nodes[node.id] ?? 'locked') !== 'locked';
                  return (
                    <line
                      key={`${node.id}_edge`}
                      x1={node.x}
                      y1={node.y}
                      x2={next.x}
                      y2={next.y}
                      stroke={active ? '#10b981' : '#1e293b'}
                      strokeWidth={active ? '1.1' : '0.6'}
                      strokeDasharray={node.group === 'extraordinary_8' ? '2 1' : undefined}
                    />
                  );
                })}
                {MERIDIAN_NODES.map((node) => {
                  const status = meridians.nodes[node.id] ?? 'locked';
                  const isSelected = selectedMeridian.id === node.id;
                  const fill =
                    status === 'perfected'
                      ? '#f59e0b'
                      : status === 'unblocked'
                        ? '#10b981'
                        : '#334155';
                  return (
                    <g
                      key={node.id}
                      onClick={() => setSelectedMeridianId(node.id)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={isSelected ? 4.4 : 3.2}
                        fill={fill}
                        stroke={isSelected ? '#ffffff' : '#0f172a'}
                        strokeWidth={isSelected ? 1.2 : 0.7}
                      />
                    </g>
                  );
                })}
              </svg>

              <div className="space-y-3">
                <div className="text-xs text-slate-400">
                  {selectedMeridian.group === 'primary_12'
                    ? 'Primary Meridian · Node #' + (selectedMeridian.index + 1)
                    : 'Extraordinary Vessel · Node #' + (selectedMeridian.index + 1)}
                </div>
                <div className="text-sm font-bold text-white">
                  {formatLabel(
                    selectedMeridian.name,
                    selectedMeridian.chineseName,
                    selectedMeridian.cleanEnglishName
                  )}
                </div>
                <div className="text-xs text-slate-300 space-y-1 font-mono tabular-nums">
                  <div>Status: {selectedMeridianStatus.toUpperCase()}</div>
                  <div>Affinity: {selectedMeridian.pathAffinity.toUpperCase()} Path</div>
                  <div>Qi Throughput: +{selectedMeridian.qiRateBonusPct}%</div>
                  <div>Breakthrough Stability: +{selectedMeridian.breakthroughStabilityPct}%</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleUnblockMeridian(selectedMeridian.id)}
                  disabled={selectedMeridianStatus === 'perfected'}
                  className="w-full py-2 px-4 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white transition-colors whitespace-nowrap"
                >
                  {selectedMeridianStatus === 'perfected'
                    ? 'Meridian Perfected'
                    : selectedMeridianStatus === 'locked'
                      ? `Unblock Channel (${selectedMeridian.spiritStoneCost.toLocaleString()} Stones)`
                      : `Perfect Channel (${(selectedMeridian.spiritStoneCost * 2n).toLocaleString()} Stones)`}
                </button>
              </div>
            </div>
          </div>

          {/* Mind Demon & Shadow Doppelgänger Encounter */}
          <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-slate-900/75 p-4 space-y-3">
            <div className="space-y-1">
              <div className="text-xs text-slate-400">
                Heart-Demon Stability · Banished {meridians.mindDemonsBanished} · Clarity +
                {meridians.daoHeartClarityBuffPct}%
              </div>
              <h3 className="text-base font-bold text-white">{mindDemonStatus.headline}</h3>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs font-mono tabular-nums">
                <span className="text-slate-400">Mind Demon Agitation</span>
                <span
                  className={
                    mindDemonStatus.severity === 'critical'
                      ? 'text-red-400 font-semibold'
                      : mindDemonStatus.severity === 'elevated'
                        ? 'text-amber-300 font-semibold'
                        : 'text-emerald-300 font-semibold'
                  }
                >
                  {mindDemonStatus.riskPct}% · {mindDemonStatus.severity.toUpperCase()}
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                <div
                  className={`h-full transition-all ${
                    mindDemonStatus.severity === 'critical'
                      ? 'bg-red-500'
                      : mindDemonStatus.severity === 'elevated'
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.max(4, mindDemonStatus.riskPct)}%` }}
                />
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">{mindDemonStatus.advice}</p>

            <div className="space-y-2 pt-1">
              <div className="text-xs font-semibold text-slate-200">
                Confront Heart-Demon Shadow Doppelgänger
              </div>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => handleConfrontMindDemon('stillness')}
                  className="w-full py-2 px-3 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-left flex justify-between items-center transition-colors"
                >
                  <span>Dao Stillness Meditation</span>
                  <span className="text-slate-400 font-mono">Scales w/ Mind & Meridians</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleConfrontMindDemon('soul_blade')}
                  className="w-full py-2 px-3 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-left flex justify-between items-center transition-colors"
                >
                  <span>Sever with Soul Blade</span>
                  <span className="text-slate-400 font-mono">Scales w/ Soul & Weapon</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleConfrontMindDemon('dao_mantra')}
                  className="w-full py-2 px-3 rounded-lg text-xs font-semibold bg-red-700/80 hover:bg-red-600 border border-red-500/40 text-white text-left flex justify-between items-center transition-colors"
                >
                  <span>Chant Primordial Dao Mantra</span>
                  <span className="text-red-100 font-mono">Balanced Soul-Mind Purge</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
