/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Interactive 2D Playable Breakthrough Mini-Trial Runner:
 * Supports Meridian Circulation Puzzle, Alchemical Feng Shui Alignment,
 * Heart-Demon Wave Defense, and Dao Debate & Pilgrimage.
 */

import React, { useMemo, useState } from 'react';
import { CheckCircle2, Play, RotateCcw, Shield, Sparkles, X } from 'lucide-react';
import type {
  BreakthroughTrialOutcome,
  BreakthroughTrialSpec,
  BreakthroughTrialType,
  CultivationNomenclaturePreset,
} from '../types/cultivation';
import {
  BREAKTHROUGH_TRIAL_SPECS,
  DaoDebateTrialState,
  DebateDoctrine,
  FengShuiTrialState,
  HeartDemonLane,
  HeartDemonTrialState,
  MeridianPuzzleState,
  MeridianTile,
  banishHeartDemonInLane,
  computeFengShuiHarmonyPct,
  computeTrialOutcome,
  createDaoDebateTrial,
  createFengShuiTrial,
  createHeartDemonTrial,
  createMeridianPuzzle,
  getTileConnectionsMask,
  pulseFengShuiFurnace,
  rotateMeridianTile,
  scoreDaoDebateTrial,
  scoreFengShuiTrial,
  scoreHeartDemonTrial,
  scoreMeridianPuzzle,
  submitDaoDebateChoice,
} from '../game/cultivationMath';
import { sound } from '../game/audio';

type RunnerPhase = 'BRIEFING' | 'ACTIVE' | 'RESOLVED';

interface BreakthroughMiniTrialRunnerProps {
  realmIndex: number;
  layer: number;
  assignedTrial: BreakthroughTrialSpec;
  nomenclaturePreset: CultivationNomenclaturePreset;
  onComplete: (outcome: BreakthroughTrialOutcome) => void;
  onClose: () => void;
}

function MeridianTileSvg({ tile, connected }: { tile: MeridianTile; connected: boolean }) {
  const mask = getTileConnectionsMask(tile);
  const stroke = connected ? '#38bdf8' : '#64748b';
  return (
    <svg viewBox="0 0 40 40" className="w-8 h-8" aria-hidden="true">
      {(mask & 1) !== 0 && (
        <line
          x1="20"
          y1="20"
          x2="20"
          y2="2"
          stroke={stroke}
          strokeWidth="5"
          strokeLinecap="round"
        />
      )}
      {(mask & 2) !== 0 && (
        <line
          x1="20"
          y1="20"
          x2="38"
          y2="20"
          stroke={stroke}
          strokeWidth="5"
          strokeLinecap="round"
        />
      )}
      {(mask & 4) !== 0 && (
        <line
          x1="20"
          y1="20"
          x2="20"
          y2="38"
          stroke={stroke}
          strokeWidth="5"
          strokeLinecap="round"
        />
      )}
      {(mask & 8) !== 0 && (
        <line
          x1="20"
          y1="20"
          x2="2"
          y2="20"
          stroke={stroke}
          strokeWidth="5"
          strokeLinecap="round"
        />
      )}
      <circle
        cx="20"
        cy="20"
        r={tile.isSource || tile.isCrown ? 6 : 4}
        fill={
          tile.isSource ? '#34d399' : tile.isCrown ? '#fbbf24' : connected ? '#38bdf8' : '#334155'
        }
      />
    </svg>
  );
}

const DOCTRINE_OPTIONS: readonly { id: DebateDoctrine; label: string; chinese: string }[] = [
  { id: 'force', label: 'Force', chinese: '以力破法' },
  { id: 'emptiness', label: 'Emptiness', chinese: '虚空超脱' },
  { id: 'harmony', label: 'Harmony', chinese: '阴阳调和' },
  { id: 'karma', label: 'Karma', chinese: '因果反噬' },
];

export const BreakthroughMiniTrialRunner: React.FC<BreakthroughMiniTrialRunnerProps> = ({
  realmIndex,
  layer,
  assignedTrial,
  nomenclaturePreset,
  onComplete,
  onClose,
}) => {
  const [trialType, setTrialType] = useState<BreakthroughTrialType>(assignedTrial.type);
  const [phase, setPhase] = useState<RunnerPhase>('BRIEFING');
  const [meridian, setMeridian] = useState<MeridianPuzzleState>(() =>
    createMeridianPuzzle(realmIndex, layer)
  );
  const [fengShui, setFengShui] = useState<FengShuiTrialState>(() =>
    createFengShuiTrial(realmIndex, layer)
  );
  const [heartDemon, setHeartDemon] = useState<HeartDemonTrialState>(() =>
    createHeartDemonTrial(realmIndex, layer)
  );
  const [debate, setDebate] = useState<DaoDebateTrialState>(() =>
    createDaoDebateTrial(realmIndex, layer)
  );
  const [outcome, setOutcome] = useState<BreakthroughTrialOutcome | null>(null);

  const activeSpec = useMemo(
    () => BREAKTHROUGH_TRIAL_SPECS.find((s) => s.type === trialType) ?? assignedTrial,
    [trialType, assignedTrial]
  );

  const resetTrial = (
    nextType: BreakthroughTrialType = trialType,
    nextPhase: RunnerPhase = 'ACTIVE'
  ) => {
    setTrialType(nextType);
    setMeridian(createMeridianPuzzle(realmIndex, layer));
    setFengShui(createFengShuiTrial(realmIndex, layer));
    setHeartDemon(createHeartDemonTrial(realmIndex, layer));
    setDebate(createDaoDebateTrial(realmIndex, layer));
    setOutcome(null);
    setPhase(nextPhase);
  };

  const finalizeWithScore = (type: BreakthroughTrialType, scorePct: number) => {
    const result = computeTrialOutcome(type, scorePct);
    setOutcome(result);
    setPhase('RESOLVED');
    if (result.masteryRank === 'supreme' || result.masteryRank === 'adept') {
      sound.playUpgradeFanfare();
    } else {
      sound.playSwing();
    }
  };

  // --- Handlers per trial ---
  const handleRotateMeridian = (idx: number) => {
    const next = rotateMeridianTile(meridian, idx);
    setMeridian(next);
    sound.playSwing();
    if (next.solved || next.movesUsed >= next.moveBudget) {
      finalizeWithScore('meridian_puzzle', scoreMeridianPuzzle(next));
    }
  };

  const handlePulseFurnace = () => {
    const next = pulseFengShuiFurnace(fengShui);
    setFengShui(next);
    sound.playSwing();
    if (next.completed) {
      finalizeWithScore('alchemical_feng_shui', scoreFengShuiTrial(next));
    }
  };

  const handleBanishLane = (lane: HeartDemonLane) => {
    const next = banishHeartDemonInLane(heartDemon, lane);
    setHeartDemon(next);
    sound.playSwing();
    if (next.completed) {
      finalizeWithScore('tribulation_heart_demon', scoreHeartDemonTrial(next));
    }
  };

  const handleDebatePick = (doctrine: DebateDoctrine) => {
    const next = submitDaoDebateChoice(debate, doctrine);
    setDebate(next);
    sound.playSwing();
    if (next.completed) {
      finalizeWithScore('dao_debate_pilgrimage', scoreDaoDebateTrial(next));
    }
  };

  const fengShuiHarmonyPct = computeFengShuiHarmonyPct(fengShui);

  return (
    <div
      data-testid="breakthrough-trial-runner"
      className="fixed inset-0 z-[65] flex items-center justify-center p-3 sm:p-5 bg-slate-950/90 backdrop-blur-sm"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 bg-slate-950/90 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-bold font-cinzel text-amber-100 truncate">
              {activeSpec.title}
              {nomenclaturePreset === 'bilingual' && (
                <span className="ml-2 text-xs font-mono text-slate-400">
                  ({activeSpec.chineseTitle})
                </span>
              )}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              Interactive Breakthrough Trial · Up to +24% Odds & +2 Grade Tiers
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            aria-label="Close trial"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Trial Mode Switcher */}
        <div className="px-5 py-2.5 border-b border-slate-800 bg-slate-950/60 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          {BREAKTHROUGH_TRIAL_SPECS.map((spec) => {
            const selected = spec.type === trialType;
            return (
              <button
                type="button"
                key={spec.type}
                onClick={() => resetTrial(spec.type, 'BRIEFING')}
                className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                  selected
                    ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white hover:border-slate-500'
                }`}
              >
                {spec.title.split(' ')[0]} {spec.type === assignedTrial.type ? '· Assigned' : ''}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {phase === 'BRIEFING' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                <p className="text-sm text-slate-200 leading-relaxed">{activeSpec.description}</p>
                <p className="text-xs text-slate-400">
                  {trialType === 'meridian_puzzle' &&
                    'Click grid tiles to rotate Qi conduits clockwise and connect the green Dantian Source (top-left) to the gold Crown Node (bottom-right) within 18 moves.'}
                  {trialType === 'alchemical_feng_shui' &&
                    'Adjust Yin, Yang, and Elemental sliders within ±10 of each target band, then stabilize the furnace 3 times within 6 attempts.'}
                  {trialType === 'tribulation_heart_demon' &&
                    'Select the lane of the closest incoming Heart-Demon sigil each turn to banish it before it strikes your Dao Heart.'}
                  {trialType === 'dao_debate_pilgrimage' &&
                    'Counter 3 rival Dao theses using the cyclic counter law: Karma beats Force, Force beats Emptiness, Emptiness beats Harmony, Harmony beats Karma.'}
                </p>
              </div>
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 min-h-[42px] rounded-lg text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => resetTrial(trialType, 'ACTIVE')}
                  className="px-5 py-2 min-h-[42px] rounded-lg text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  Start Trial
                </button>
              </div>
            </div>
          )}

          {phase === 'ACTIVE' && trialType === 'meridian_puzzle' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-mono text-slate-300 tabular-nums">
                <span>
                  Moves: {meridian.movesUsed} / {meridian.moveBudget}
                </span>
                <span>
                  Connected Nodes: {meridian.connectedIndices.length} / 16 ·{' '}
                  {meridian.solved ? 'Flow Complete' : 'Routing Active'}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2 max-w-xs mx-auto">
                {meridian.tiles.map((tile) => {
                  const connected = meridian.connectedIndices.includes(tile.index);
                  return (
                    <button
                      type="button"
                      key={tile.index}
                      onClick={() => handleRotateMeridian(tile.index)}
                      aria-label={`Rotate node ${tile.index + 1}`}
                      className={`h-16 rounded-xl border flex flex-col items-center justify-center transition-colors cursor-pointer ${
                        tile.isSource
                          ? 'bg-emerald-950/70 border-emerald-400'
                          : tile.isCrown
                            ? connected
                              ? 'bg-amber-950/80 border-amber-400'
                              : 'bg-slate-950 border-amber-500/60'
                            : connected
                              ? 'bg-sky-950/60 border-sky-400/70'
                              : 'bg-slate-950/80 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      <MeridianTileSvg tile={tile} connected={connected} />
                      <span className="text-[10px] font-mono text-slate-400 leading-none">
                        {tile.isSource ? 'Start' : tile.isCrown ? 'Crown' : `${tile.rotation}°`}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => resetTrial('meridian_puzzle', 'ACTIVE')}
                  className="px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Board
                </button>
                <button
                  type="button"
                  onClick={() =>
                    finalizeWithScore('meridian_puzzle', scoreMeridianPuzzle(meridian))
                  }
                  className="px-4 py-2 min-h-[40px] rounded-lg text-xs font-semibold text-slate-200 bg-slate-800 border border-slate-600 hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Finish Early
                </button>
              </div>
            </div>
          )}

          {phase === 'ACTIVE' && trialType === 'alchemical_feng_shui' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-mono text-slate-300 tabular-nums">
                <span>
                  Pulses Locked: {fengShui.pulsesLocked} / {fengShui.requiredPulses}
                </span>
                <span>
                  Attempts: {fengShui.attemptsUsed} / {fengShui.maxAttempts} · Harmony{' '}
                  {fengShuiHarmonyPct}%
                </span>
              </div>

              <div className="space-y-3 p-4 rounded-xl bg-slate-950/80 border border-slate-800">
                {(
                  [
                    {
                      key: 'yin',
                      label: 'Yin Flow',
                      val: fengShui.yin,
                      target: fengShui.targetYin,
                    },
                    {
                      key: 'yang',
                      label: 'Yang Flame',
                      val: fengShui.yang,
                      target: fengShui.targetYang,
                    },
                    {
                      key: 'elemental',
                      label: 'Five-Element Flux',
                      val: fengShui.elemental,
                      target: fengShui.targetElemental,
                    },
                  ] as const
                ).map((axis) => {
                  const aligned = Math.abs(axis.val - axis.target) <= fengShui.tolerance;
                  return (
                    <div key={axis.key} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                        <span className="text-slate-200 font-semibold">{axis.label}</span>
                        <span className={aligned ? 'text-emerald-300' : 'text-amber-300'}>
                          Current {axis.val} · Target {axis.target} (±{fengShui.tolerance}) ·{' '}
                          {aligned ? 'Aligned' : 'Adjust'}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={axis.val}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setFengShui((prev) => ({ ...prev, [axis.key]: v }));
                        }}
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={handlePulseFurnace}
                  className="px-5 py-2.5 min-h-[44px] rounded-lg text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Stabilize Furnace
                </button>
              </div>
            </div>
          )}

          {phase === 'ACTIVE' && trialType === 'tribulation_heart_demon' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-mono text-slate-300 tabular-nums">
                <span className="flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-emerald-400" />
                  Dao Heart: {heartDemon.daoHeartIntegrity}/100 ·{' '}
                  {heartDemon.daoHeartIntegrity >= 60 ? 'Stable' : 'Critical'}
                </span>
                <span>
                  Banished: {heartDemon.banishedCount} / {heartDemon.demons.length}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {(['left', 'center', 'right'] as const).map((lane) => {
                  const laneDemons = heartDemon.demons.filter(
                    (d) => !d.banished && d.distanceSteps > 0 && d.lane === lane
                  );
                  return (
                    <div
                      key={lane}
                      className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col justify-between gap-3 min-h-[160px]"
                    >
                      <div className="space-y-2">
                        <div className="text-xs font-mono text-slate-400 capitalize text-center">
                          {lane} Lane
                        </div>
                        {laneDemons.length === 0 ? (
                          <div className="text-xs text-slate-500 text-center py-4">Clear</div>
                        ) : (
                          laneDemons.map((d) => (
                            <div
                              key={d.id}
                              className="p-2 rounded-lg bg-rose-950/60 border border-rose-500/40 text-xs"
                            >
                              <div className="font-semibold text-rose-200 truncate">{d.name}</div>
                              <div className="text-[11px] font-mono text-amber-300 tabular-nums">
                                Distance: {d.distanceSteps} step{d.distanceSteps > 1 ? 's' : ''}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleBanishLane(lane)}
                        className="w-full py-2 min-h-[40px] rounded-lg text-xs font-bold bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Banish {lane[0].toUpperCase() + lane.slice(1)}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {phase === 'ACTIVE' && trialType === 'dao_debate_pilgrimage' && (
            <div className="space-y-4">
              {(() => {
                const round = debate.rounds[debate.currentRoundIndex];
                if (!round) return null;
                return (
                  <>
                    <div className="flex items-center justify-between text-xs font-mono text-slate-300 tabular-nums">
                      <span>
                        Round {round.round} of {debate.rounds.length}
                      </span>
                      <span>Victories: {debate.wins} / 3</span>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                      <div className="text-xs font-mono text-amber-300">
                        Rival Thesis · Doctrine: {round.rivalDoctrine.toUpperCase()}
                      </div>
                      <p className="text-sm text-slate-100 leading-relaxed font-medium">
                        {round.rivalStatement}
                      </p>
                      <p className="text-xs text-slate-400">{round.hint}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      {DOCTRINE_OPTIONS.map((opt) => (
                        <button
                          type="button"
                          key={opt.id}
                          onClick={() => handleDebatePick(opt.id)}
                          className="p-3 min-h-[48px] rounded-xl bg-slate-950 border border-slate-700 hover:border-amber-400 text-left transition-colors cursor-pointer"
                        >
                          <div className="text-sm font-semibold text-white">
                            Counter with {opt.label}
                          </div>
                          {nomenclaturePreset === 'bilingual' && (
                            <div className="text-xs font-mono text-slate-400">{opt.chinese}</div>
                          )}
                        </button>
                      ))}
                    </div>
                  </>
                );
              })()}
            </div>
          )}

          {phase === 'RESOLVED' && outcome && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-950/90 border border-amber-500/40 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-amber-200 font-bold text-base">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    <span>Trial Complete · {outcome.masteryRank.toUpperCase()}</span>
                  </div>
                  <span className="text-sm font-mono font-bold text-emerald-300 tabular-nums">
                    Score {outcome.scorePct}%
                  </span>
                </div>
                <p className="text-sm text-slate-200">{outcome.summary}</p>
                <div className="text-xs font-mono text-slate-400 tabular-nums">
                  Breakthrough Bonus: +{outcome.bonusChancePct}% Odds · +{outcome.gradeSteps} Grade
                  Tier{outcome.gradeSteps === 1 ? '' : 's'}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => resetTrial(trialType, 'ACTIVE')}
                  className="px-4 py-2 min-h-[42px] rounded-lg text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Retry Trial
                </button>
                <button
                  type="button"
                  onClick={() => onComplete(outcome)}
                  className="px-5 py-2 min-h-[42px] rounded-lg text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  Apply Trial Bonus
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
