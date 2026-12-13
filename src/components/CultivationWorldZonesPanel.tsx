/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Open-World Cultivation Systems Panel:
 * - Mortal Lifespan & Immortal Five Decays of Heaven & Man Controls
 * - Static Ecological Realm Zones (non-scaled world geography)
 * - Realm-Suppressed Secret Realms (capped expedition portals)
 */

import React, { useState } from 'react';
import { Compass, Flame, Hourglass, MapPin, ShieldAlert, Sparkles } from 'lucide-react';
import type {
  AnyCultivationPath,
  CultivationNomenclaturePreset,
  PlayerCultivationState,
  SecretRealmExpeditionResult,
} from '../types/cultivation';
import {
  ECOLOGICAL_REALM_ZONES,
  SECRET_REALMS,
  consumeLongevityElixir,
  evaluateLifespanStatus,
  evaluateSecretRealmExpedition,
  evaluateZonePressure,
  getEcologicalZoneById,
  getRealmDef,
  performDaoPurification,
} from '../game/cultivationMath';
import { sound } from '../game/audio';

interface CultivationWorldZonesPanelProps {
  cultivation: PlayerCultivationState;
  activePath: AnyCultivationPath;
  highestGlobalRealmIndex: number;
  nomenclaturePreset: CultivationNomenclaturePreset;
  onUpdateCultivation?: (updater: (prev: PlayerCultivationState) => PlayerCultivationState) => void;
}

export const CultivationWorldZonesPanel: React.FC<CultivationWorldZonesPanelProps> = ({
  cultivation,
  activePath,
  highestGlobalRealmIndex,
  nomenclaturePreset,
  onUpdateCultivation,
}) => {
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [lastExpedition, setLastExpedition] = useState<SecretRealmExpeditionResult | null>(null);

  const alchemyRealmIndex = cultivation.specialtyPaths?.alchemy?.realmIndex ?? 0;
  const lawRealmIndex = cultivation.specialtyPaths?.law?.realmIndex ?? 0;
  const lifespanEval = evaluateLifespanStatus(
    highestGlobalRealmIndex,
    cultivation.lifespan,
    alchemyRealmIndex
  );
  const activeZone = getEcologicalZoneById(cultivation.activeEcologicalZoneId);

  const handleLongevityElixir = () => {
    const res = consumeLongevityElixir(cultivation, highestGlobalRealmIndex);
    if (res.success && onUpdateCultivation) {
      onUpdateCultivation(() => res.updatedState);
      sound.playUpgradeFanfare();
    } else {
      sound.playSwing();
    }
    setStatusNotice(res.message);
  };

  const handleDaoPurification = () => {
    const res = performDaoPurification(cultivation, highestGlobalRealmIndex);
    if (res.success && onUpdateCultivation) {
      onUpdateCultivation(() => res.updatedState);
      sound.playUpgradeFanfare();
    } else {
      sound.playSwing();
    }
    setStatusNotice(res.message);
  };

  const handleAttuneZone = (zoneId: string) => {
    if (!onUpdateCultivation) return;
    const targetZone = getEcologicalZoneById(zoneId);
    onUpdateCultivation((prev) => ({
      ...prev,
      activeEcologicalZoneId: targetZone.id,
    }));
    setStatusNotice(
      `Attuned to ${nomenclaturePreset === 'english' ? targetZone.cleanEnglishName : `${targetZone.name} (${targetZone.chineseName})`}. Ambient energy density: ${targetZone.energyDensityMult.toFixed(1)}x.`
    );
    sound.playSwing();
  };

  const handleEnterSecretRealm = (secretRealmId: string) => {
    const result = evaluateSecretRealmExpedition(cultivation, secretRealmId, activePath);
    setLastExpedition(result);
    setStatusNotice(result.summary);

    if (result.success && onUpdateCultivation) {
      onUpdateCultivation((prev) => {
        const prevClears = prev.secretRealmClears?.[secretRealmId] ?? 0;
        const nextPills = { ...prev.inventoryPills };
        if (result.rewardPillId) {
          nextPills[result.rewardPillId] = (nextPills[result.rewardPillId] ?? 0) + 1;
        }
        return {
          ...prev,
          spiritStones: (prev.spiritStones ?? 0n) + result.rewardSpiritStones,
          scriptureFragments: prev.scriptureFragments + result.rewardFragments,
          inventoryPills: nextPills,
          secretRealmClears: {
            ...(prev.secretRealmClears ?? {}),
            [secretRealmId]: prevClears + 1,
          },
        };
      });
      sound.playUpgradeFanfare();
    } else {
      sound.playSwing();
    }
  };

  return (
    <div className="space-y-6">
      {statusNotice && (
        <div className="p-3.5 rounded-xl bg-slate-950/90 border border-amber-500/40 text-xs text-amber-100 leading-relaxed">
          {statusNotice}
        </div>
      )}

      {/* 1. Lifespan & Five Decays Telemetry Card */}
      <section className="p-5 rounded-xl bg-slate-900/90 border border-slate-700/80 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold font-cinzel text-white flex items-center gap-2">
              <Hourglass className="w-4 h-4 text-amber-400" />
              <span>
                {lifespanEval.mode === 'dao_eternal'
                  ? 'Dao Longevity · Epoch-Transcendent'
                  : lifespanEval.mode === 'immortal_five_decays'
                    ? nomenclaturePreset === 'bilingual'
                      ? 'Five Decays of Heaven & Man (天人五衰)'
                      : 'Immortal Five Decays Cycle'
                    : 'Mortal Lifespan Budget'}
              </span>
            </h3>
            <p className="text-xs text-slate-400">{lifespanEval.actionHint}</p>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              onClick={handleLongevityElixir}
              disabled={lifespanEval.mode === 'dao_eternal'}
              className="px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Consume Longevity Elixir
            </button>
            <button
              type="button"
              onClick={handleDaoPurification}
              className="px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-sky-200 border border-slate-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Purify Decay
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono tabular-nums">
          <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800">
            <div className="text-slate-400">
              {lifespanEval.mode === 'immortal_five_decays' ? 'Calamity Cycle' : 'Cultivator Age'}
            </div>
            <div className="text-sm font-bold text-white mt-1">
              {lifespanEval.mode === 'dao_eternal'
                ? `${lifespanEval.ageYears.toLocaleString()} yrs · Eternal`
                : lifespanEval.mode === 'immortal_five_decays'
                  ? `${lifespanEval.remainingYears.toLocaleString()} yrs until next Decay`
                  : `${lifespanEval.ageYears.toLocaleString()} / ${lifespanEval.maxLifespanYears.toLocaleString()} yrs`}
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800">
            <div className="text-slate-400">Vitality State</div>
            <div
              className={`text-sm font-bold mt-1 ${
                lifespanEval.riskLevel === 'critical'
                  ? 'text-rose-300'
                  : lifespanEval.riskLevel === 'caution'
                    ? 'text-amber-300'
                    : 'text-emerald-300'
              }`}
            >
              {lifespanEval.riskLabel}
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800">
            <div className="text-slate-400">Passive Absorption Efficiency</div>
            <div className="text-sm font-bold text-sky-300 mt-1">
              {Math.round(lifespanEval.passiveRateMultiplier * 100)}% Rate · Spirit Stones{' '}
              {(cultivation.spiritStones ?? 0n).toLocaleString()}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Static Ecological Realm Zones */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold font-cinzel text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-sky-400" />
              <span>Static Ecological Realm Zones</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Non-scaled open-world regions anchored to fixed realm tiers. Higher zones yield denser
              ambient Qi but inflict suppression pressure on under-leveled cultivators.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {ECOLOGICAL_REALM_ZONES.map((zone) => {
            const isActive = activeZone.id === zone.id;
            const pressure = evaluateZonePressure(highestGlobalRealmIndex, zone, lawRealmIndex);
            const minRealm = getRealmDef('qi', zone.minRealmIndex);
            const maxRealm = getRealmDef('qi', zone.maxRealmIndex);
            const displayName =
              nomenclaturePreset === 'english'
                ? zone.cleanEnglishName
                : `${zone.name} (${zone.chineseName})`;

            return (
              <div
                key={zone.id}
                className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition-colors ${
                  isActive
                    ? 'bg-slate-800/90 border-amber-400/70'
                    : 'bg-slate-950/75 border-slate-800'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white truncate">
                      {zone.icon} {displayName}
                    </span>
                    <span className="text-xs font-mono text-amber-300 tabular-nums shrink-0">
                      {zone.energyDensityMult.toFixed(1)}x
                    </span>
                  </div>
                  <div className="text-xs font-mono text-slate-400 tabular-nums">
                    {minRealm.realmCode}–{maxRealm.realmCode} · {zone.ambientHazardLabel}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{zone.description}</p>
                  <div
                    className={`text-xs font-mono tabular-nums ${
                      pressure.status === 'underleveled'
                        ? 'text-rose-300'
                        : pressure.status === 'optimal'
                          ? 'text-emerald-300'
                          : 'text-sky-300'
                    }`}
                  >
                    {pressure.statusLabel} (Effective {pressure.effectiveEnergyMult.toFixed(2)}x)
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleAttuneZone(zone.id)}
                  className={`w-full py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700'
                  }`}
                >
                  {isActive ? 'Active Zone' : 'Attune Zone'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Realm-Suppressed Secret Realms */}
      <section className="space-y-3">
        <div>
          <h3 className="text-base font-bold font-cinzel text-white flex items-center gap-2">
            <Compass className="w-4 h-4 text-fuchsia-400" />
            <span>Realm-Suppressed Secret Realms</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Ancient portals clamp visitor power strictly to the portal cap—rewarding permanent Dao
            Foundation %, Extreme Limit-Break layers (L10–L15), and multi-path resonance.
          </p>
        </div>

        {lastExpedition && (
          <div className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-700 text-xs font-mono tabular-nums flex flex-wrap items-center justify-between gap-2">
            <span className={lastExpedition.success ? 'text-emerald-300' : 'text-rose-300'}>
              Last Expedition: {lastExpedition.success ? 'Victory' : 'Repelled'} · Score{' '}
              {lastExpedition.effectivePlayerScore}/{lastExpedition.requiredScore}
            </span>
            <span className="text-slate-300">
              Dao Foundation +{lastExpedition.foundationContributionPct}% · Multi-Path Resonance +
              {lastExpedition.resonanceContributionPct}%
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {SECRET_REALMS.map((sr) => {
            const capRealm = getRealmDef('qi', sr.realmCapIndex);
            const minRealm = getRealmDef('qi', sr.minEntryRealmIndex);
            const clears = cultivation.secretRealmClears?.[sr.id] ?? 0;
            const preview = evaluateSecretRealmExpedition(cultivation, sr.id, activePath);
            const displayName =
              nomenclaturePreset === 'english'
                ? sr.cleanEnglishName
                : `${sr.name} (${sr.chineseName})`;

            return (
              <div
                key={sr.id}
                className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white truncate">
                      {sr.icon} {displayName}
                    </span>
                    <span className="text-xs font-mono text-fuchsia-300 tabular-nums shrink-0">
                      Cap {capRealm.realmCode}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-slate-400 tabular-nums">
                    Min {minRealm.realmCode} · Target Score {sr.baseDifficultyScore} · Clears{' '}
                    {clears}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{sr.description}</p>
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums pt-1">
                    <span className={preview.wasSuppressed ? 'text-amber-300' : 'text-slate-300'}>
                      {preview.wasSuppressed ? (
                        <span className="inline-flex items-center gap-1">
                          <ShieldAlert className="w-3.5 h-3.5" />
                          Suppressed to {capRealm.realmCode}
                        </span>
                      ) : (
                        `Clamped Score ${preview.effectivePlayerScore}`
                      )}
                    </span>
                    <span className="text-emerald-300 inline-flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />+{sr.rewardFragments} Frag
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleEnterSecretRealm(sr.id)}
                    className="flex-1 py-2 min-h-[40px] rounded-lg text-xs font-bold bg-fuchsia-600 hover:bg-fuchsia-500 text-white transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Flame className="w-3.5 h-3.5" />
                    Expedition
                  </button>
                  {onUpdateCultivation && (
                    <button
                      type="button"
                      onClick={() => {
                        const isInside = cultivation.activePocketRealmId === sr.id;
                        onUpdateCultivation((prev) => ({
                          ...prev,
                          activePocketRealmId: isInside ? null : sr.id,
                        }));
                        setStatusNotice(
                          isInside
                            ? 'Exited 3D Pocket Realm Grotto back to open-world Ecological Zone.'
                            : `Entered 3D Pocket Realm Grotto: ${displayName}. World sky, spirit beacons, and lighting shifted.`
                        );
                        sound.playSwing();
                      }}
                      className={`px-3 py-2 min-h-[40px] rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        cultivation.activePocketRealmId === sr.id
                          ? 'bg-cyan-600 border-cyan-400 text-white'
                          : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-cyan-300'
                      }`}
                    >
                      {cultivation.activePocketRealmId === sr.id ? 'Exit 3D Grotto' : '3D Grotto'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
