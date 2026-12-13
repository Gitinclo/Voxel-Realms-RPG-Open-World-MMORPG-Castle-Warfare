/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Flame, Layers, Sparkles } from 'lucide-react';
import {
  ALL_PATHS_META,
  CORE_SUB_REALMS,
  LUOSHU_LAYERS,
  TOTAL_SUB_REALMS,
  calculateRenormalizedLocalStats,
  getLayerNameForPath,
} from '../game/cultivationMath';
import type { AnyCultivationPath, CultivationRealmDef } from '../types/cultivation';

interface CultivationLuoshuMandalaProps {
  path: AnyCultivationPath;
  realm: CultivationRealmDef;
  currentLayer: number; // 1..15
  daoFoundationMult: number;
  extremeLayersCleared: number;
}

export const CultivationLuoshuMandala: React.FC<CultivationLuoshuMandalaProps> = ({
  path,
  realm,
  currentLayer,
  daoFoundationMult,
  extremeLayersCleared,
}) => {
  const pathMeta = ALL_PATHS_META[path];
  const localStats = calculateRenormalizedLocalStats(realm.index, currentLayer, daoFoundationMult);
  const coreLayers = LUOSHU_LAYERS.slice(0, CORE_SUB_REALMS);
  const limitBreakLayers = LUOSHU_LAYERS.slice(CORE_SUB_REALMS, TOTAL_SUB_REALMS);

  return (
    <div className="p-5 rounded-xl bg-slate-900/90 border border-slate-700/80 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-amber-400" />
            <span>
              [{realm.realmCode} · {realm.chineseName}] {realm.name} — 15 Sub-Realms (9 Core + 6
              Extreme)
            </span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Complete Core Layers 1–9 to unlock Major Ascension, or forge Extreme Layers 10–15 for
            permanent +5% Dao Foundation each.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono tabular-nums shrink-0">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">
              {localStats.energyUnit} Power
            </div>
            <div className="font-bold text-amber-300">
              {localStats.effectiveLocalStat.toLocaleString()}
              <span className="text-slate-400 font-normal">
                {' '}
                (Base {localStats.baseLocalStat.toLocaleString()})
              </span>
            </div>
          </div>
          <div className="border-l border-slate-800 pl-4">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">
              Dao Foundation
            </div>
            <div className="font-bold text-emerald-400">
              {localStats.daoFoundationMult.toFixed(2)}x ({extremeLayersCleared} Extreme)
            </div>
          </div>
        </div>
      </div>

      {/* Mandatory Core Grid: Luoshu 3×3 (Layers 1–9) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] font-mono">
          <span className="font-bold text-slate-300 uppercase tracking-wider">
            Core Foundation Matrix · Layers 1–9 (Unlocks Major Ascension)
          </span>
          <span className="text-slate-400 tabular-nums">
            {Math.min(currentLayer, CORE_SUB_REALMS)} / {CORE_SUB_REALMS} Core Complete
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {coreLayers.map((meta) => {
            const isPassed = meta.layer < currentLayer;
            const isCurrent = meta.layer === currentLayer;
            const isGate = meta.layer === CORE_SUB_REALMS;
            const layerLabel = getLayerNameForPath(path, meta.layer);

            return (
              <div
                key={meta.layer}
                className={`p-2.5 rounded-lg border transition-all ${
                  isCurrent
                    ? 'bg-amber-500/20 border-amber-400 ring-1 ring-amber-400/40 text-amber-100'
                    : isPassed
                      ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-200'
                      : 'bg-slate-950/70 border-slate-800 text-slate-400'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                  <span className="font-bold">
                    L{meta.layer} {isGate ? '· Gate' : ''}
                  </span>
                  <span className="text-[10px]">
                    {isPassed ? '✓' : isCurrent ? pathMeta.icon : `+${meta.stepStatBonusPct}%`}
                  </span>
                </div>
                <div className="text-xs font-semibold text-white/95 truncate mt-0.5">
                  {layerLabel}
                </div>
                <div className="text-[10px] font-mono text-slate-400 truncate">
                  {meta.chineseTitle}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Optional Extreme Limit-Breaking Halo: Layers 10–15 */}
      <div className="space-y-2 pt-1 border-t border-slate-800/80">
        <div className="flex items-center justify-between text-[11px] font-mono">
          <span className="font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            Extreme Limit-Breaking Halo · Layers 10–15 (+5% Permanent Dao Foundation Each)
          </span>
          <span className="text-amber-300/90 tabular-nums">
            {Math.max(0, currentLayer - CORE_SUB_REALMS)} / 6 Extreme Forged
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {limitBreakLayers.map((meta) => {
            const isPassed = meta.layer < currentLayer;
            const isCurrent = meta.layer === currentLayer;
            const isApex = meta.layer === TOTAL_SUB_REALMS;
            const layerLabel = getLayerNameForPath(path, meta.layer);

            return (
              <div
                key={meta.layer}
                className={`p-2.5 rounded-lg border transition-all ${
                  isCurrent
                    ? 'bg-fuchsia-950/50 border-fuchsia-400 ring-1 ring-fuchsia-400/40 text-fuchsia-100'
                    : isPassed
                      ? 'bg-amber-950/35 border-amber-500/50 text-amber-200'
                      : 'bg-slate-950/60 border-slate-800/80 text-slate-500'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                  <span className="font-bold">L{meta.layer}</span>
                  <span className="text-[10px] text-amber-300">
                    {isPassed ? '★' : isApex ? 'Apex' : '+5% Fdn'}
                  </span>
                </div>
                <div className="text-xs font-semibold text-white/95 truncate mt-0.5">
                  {layerLabel}
                </div>
                <div className="text-[10px] font-mono text-slate-400 truncate flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                  <span>+{meta.stepStatBonusPct}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
