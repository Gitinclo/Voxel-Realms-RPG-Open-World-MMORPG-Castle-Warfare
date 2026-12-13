/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { BookOpen, Compass, Eye, EyeOff, Lock, Shield, Sparkles } from 'lucide-react';
import {
  ALL_PATHS_META,
  DAO_VALIDATION_DOCTRINES,
  MACRO_TIER_LIST,
  MACRO_TIER_META,
  calculateRenormalizedLocalStats,
  getFogOfKnowledgeHorizon,
} from '../game/cultivationMath';
import type {
  AnyCultivationPath,
  CultivationEra,
  CultivationRealmDef,
  DaoValidationDoctrine,
} from '../types/cultivation';

interface CultivationRealmAtlasProps {
  path: AnyCultivationPath;
  realms: CultivationRealmDef[];
  currentRealmIndex: number;
  currentLayer: number;
  highestGlobalRealmIndex: number;
  eraFilter: CultivationEra | 'all';
  onEraFilterChange: (era: CultivationEra | 'all') => void;
  selectedDoctrine: DaoValidationDoctrine;
  onSelectDoctrine?: (doctrine: DaoValidationDoctrine) => void;
}

export const CultivationRealmAtlas: React.FC<CultivationRealmAtlasProps> = ({
  path,
  realms,
  currentRealmIndex,
  currentLayer,
  highestGlobalRealmIndex,
  eraFilter,
  onEraFilterChange,
  selectedDoctrine,
  onSelectDoctrine,
}) => {
  const [revealAllCodex, setRevealAllCodex] = useState(false);
  const pathMeta = ALL_PATHS_META[path];
  const horizon = getFogOfKnowledgeHorizon(highestGlobalRealmIndex);
  const filteredRealms = realms.filter((r) => eraFilter === 'all' || r.era === eraFilter);
  const doctrines = Object.values(DAO_VALIDATION_DOCTRINES);
  const isQuasiSageUnlocked = highestGlobalRealmIndex >= 36; // I17+

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 p-4 rounded-xl bg-slate-800/60 border border-slate-700">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-amber-400" />
            <span>
              Planar Cosmic Atlas — 60 {pathMeta.name} Major Realms × 15 Sub-Realms (900 Stages)
            </span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {horizon.horizonTitle} · {horizon.nextMilestoneHint}
          </p>
        </div>

        <div className="flex gap-1.5 flex-wrap shrink-0 items-center">
          <button
            type="button"
            onClick={() => setRevealAllCodex((prev) => !prev)}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 border ${
              revealAllCodex
                ? 'bg-indigo-600 border-indigo-400 text-white'
                : 'bg-slate-900 hover:bg-slate-700 text-cyan-300 border-cyan-500/40'
            }`}
          >
            {revealAllCodex ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            {revealAllCodex ? 'Full 60 Unveiled' : 'Fog of Knowledge'}
          </button>

          <button
            type="button"
            onClick={() => onEraFilterChange('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
              eraFilter === 'all'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-900 hover:bg-slate-700 text-slate-300 border border-slate-700'
            }`}
          >
            All 60
          </button>
          {MACRO_TIER_LIST.map((eraKey) => {
            const meta = MACRO_TIER_META[eraKey];
            const active = eraFilter === eraKey;
            return (
              <button
                type="button"
                key={eraKey}
                onClick={() => onEraFilterChange(eraKey)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-900 hover:bg-slate-700 text-slate-300 border border-slate-700'
                }`}
              >
                {meta.name} ({meta.realmPrefix}01–{meta.realmPrefix}20)
              </button>
            );
          })}
        </div>
      </div>

      {/* Macro-Tier Summary Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {MACRO_TIER_LIST.map((eraKey) => {
          const meta = MACRO_TIER_META[eraKey];
          const isCurrentPlane =
            currentRealmIndex >= meta.startRealmIndex && currentRealmIndex <= meta.endRealmIndex;
          const isPassedPlane = currentRealmIndex > meta.endRealmIndex;
          const isShrouded =
            !revealAllCodex &&
            ((eraKey === 'immortal' && !horizon.immortalRevealed) ||
              (eraKey === 'dao' && !horizon.daoRevealed));

          return (
            <button
              type="button"
              key={eraKey}
              onClick={() => onEraFilterChange(eraKey)}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                eraFilter === eraKey
                  ? 'bg-slate-800 border-amber-400'
                  : isCurrentPlane
                    ? 'bg-slate-900/90 border-amber-500/40'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="font-bold text-white">
                  {meta.name} ({meta.chineseName})
                </span>
                <span className="text-amber-300 tabular-nums">
                  {isPassedPlane
                    ? 'Ascended'
                    : isCurrentPlane
                      ? 'Active Plane'
                      : isShrouded
                        ? 'Shrouded'
                        : '20 Major'}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Unit: <strong className="text-slate-200">{meta.energyUnit}</strong> · Gate:{' '}
                {meta.ascensionGateName}
              </div>
            </button>
          );
        })}
      </div>

      {/* Quasi-Sage 3-Path Dao Validation Doctrine (I17–I20 Branching Choice) */}
      {(revealAllCodex ||
        horizon.immortalRevealed ||
        eraFilter === 'immortal' ||
        eraFilter === 'dao') && (
        <div className="p-4 rounded-xl bg-slate-900/80 border border-fuchsia-500/30 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold text-fuchsia-300 uppercase tracking-wider flex items-center gap-1.5 font-mono">
                <Sparkles className="w-3.5 h-3.5" />
                Immortal Quasi-Sage Validation Doctrine (I17–I20 Dao Gate Branch)
              </h4>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Choose how you prove the Great Dao when ascending from Immortal I20 to Dao D01.
              </p>
            </div>
            <span className="text-[11px] font-mono text-slate-400 shrink-0">
              {isQuasiSageUnlocked
                ? 'Active at Dao Gate'
                : 'Previewing Doctrine (Activates at I17)'}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {doctrines.map((doc) => {
              const active = selectedDoctrine === doc.id;
              return (
                <button
                  type="button"
                  key={doc.id}
                  onClick={() => onSelectDoctrine?.(doc.id)}
                  className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-fuchsia-950/50 border-fuchsia-400 ring-1 ring-fuchsia-400/40'
                      : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-white">
                    <span>
                      {doc.icon} {doc.name}
                    </span>
                    <span className="text-[10px] font-mono text-fuchsia-300">
                      {doc.chineseName}
                    </span>
                  </div>
                  <div className="text-[11px] text-emerald-300 font-mono mt-1">
                    {doc.combatBonusLabel}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{doc.tradeoffLabel}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 60-Realm Atlas Cards with Fog of Knowledge */}
      <div className="space-y-2">
        {filteredRealms.map((r) => {
          const isCurrent = r.index === currentRealmIndex;
          const isUnlocked = r.index <= currentRealmIndex;
          const isShrouded = !revealAllCodex && r.index > horizon.maxVisibleRealmIndex;
          const localPeak = calculateRenormalizedLocalStats(r.index, 15, 1.0);
          const localBase = calculateRenormalizedLocalStats(r.index, 1, 1.0);
          const isAscensionGate = r.majorRealmNumber === 20 && r.index < 59;

          if (isShrouded) {
            return (
              <div
                key={r.id}
                className="p-3 rounded-xl border border-slate-800/70 bg-slate-950/70 flex items-center justify-between gap-3 opacity-70"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-500 shrink-0">
                    <Lock className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 font-mono text-xs">
                      <span className="font-bold text-slate-400 tabular-nums">{r.realmCode}</span>
                      <span className="text-slate-300 font-semibold">
                        Shrouded in Fog of Knowledge ({r.subArc})
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Advance your realm to unveil this heavenly stage, or click &ldquo;Fog of
                      Knowledge&rdquo; above to preview the full 60-realm codex.
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-slate-500 shrink-0">15 Sub-Realms</span>
              </div>
            );
          }

          return (
            <div
              key={r.id}
              className={`p-3.5 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-all ${
                isCurrent
                  ? 'bg-amber-950/40 border-amber-400 ring-1 ring-amber-400/40'
                  : isUnlocked
                    ? 'bg-slate-800/80 border-slate-700'
                    : 'bg-slate-950/50 border-slate-800/70 opacity-80'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <span className="text-2xl p-2 rounded-xl bg-slate-900 border border-slate-700 shrink-0">
                  {r.icon}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-amber-400 tabular-nums">
                      {r.realmCode}
                    </span>
                    <span className="text-sm font-bold text-white">{r.name}</span>
                    <span className="text-xs font-mono text-slate-400">({r.chineseName})</span>
                    <span className="text-[11px] font-mono text-slate-400">· {r.subArc}</span>
                    {isCurrent && (
                      <span className="text-[11px] font-mono font-bold text-amber-300">
                        · CURRENT (L{currentLayer}/15)
                      </span>
                    )}
                    {isAscensionGate && (
                      <span className="text-[11px] font-mono font-bold text-fuchsia-300">
                        · Plane Ascension Gate
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-300 mt-1">{r.description}</p>
                  <div className="flex items-center gap-3 flex-wrap text-[11px] text-slate-400 mt-1 font-mono">
                    <span className="flex items-center gap-1">
                      <Compass className="w-3 h-3 text-cyan-400" />
                      Unlock: {r.worldUnlock}
                    </span>
                    <span className="flex items-center gap-1">
                      <Shield className="w-3 h-3 text-emerald-400" />
                      Lifespan: {r.lifespanOrEraLabel}
                    </span>
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0 self-end sm:self-center font-mono tabular-nums">
                <div className="text-[11px] text-slate-400">{localBase.energyUnit} Range</div>
                <div className="text-xs font-bold text-amber-300">
                  {localBase.baseLocalStat.toLocaleString()} –{' '}
                  {localPeak.baseLocalStat.toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  15 Layers (9 Core + 6 Extreme)
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
