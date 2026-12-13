/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  DAO_COMPANION_CANDIDATES,
  SECT_RANK_LADDER,
  SectHierarchyState,
  attemptSectRankPromotion,
  calculateSectAndBondBonuses,
  claimSectVaultMaterials,
  completeSectMission,
  donateToSectVault,
  executeDualCultivationSession,
  getNextSectRankSpec,
  getSectRankSpec,
  selectDualCultivationCompanion,
} from '../game/sectHierarchySystem';

interface SectHierarchyBondTabProps {
  sectState: SectHierarchyState;
  playerHighestRealmIndex: number;
  playerSpiritStones: bigint;
  onUpdateSectState: (
    next: SectHierarchyState,
    delta: {
      spiritStonesDelta?: bigint;
      materialsDelta?: { spiritHerbs: number; beastCores: number; astralOres: number };
      dualSessionCompleted?: boolean;
      feedbackMessage?: string;
    }
  ) => void;
  onSyncSectActionToServer?: (action: {
    actionType: 'donate' | 'promote' | 'dual_cultivate' | 'claim_vault';
    amount?: number;
    companionId?: string;
  }) => void;
}

export const SectHierarchyBondTab: React.FC<SectHierarchyBondTabProps> = ({
  sectState,
  playerHighestRealmIndex,
  playerSpiritStones,
  onUpdateSectState,
  onSyncSectActionToServer,
}) => {
  const [donationAmount, setDonationAmount] = useState<number>(200);
  const [feedback, setFeedback] = useState<string | null>(null);

  const currentRank = getSectRankSpec(sectState.rankId);
  const nextRank = getNextSectRankSpec(sectState.rankId);
  const bonuses = calculateSectAndBondBonuses(sectState);

  const handlePromote = () => {
    const res = attemptSectRankPromotion(sectState, playerHighestRealmIndex);
    setFeedback(res.message);
    if (res.success) {
      onUpdateSectState(res.updatedState, { feedbackMessage: res.message });
      onSyncSectActionToServer?.({ actionType: 'promote' });
    }
  };

  const handleDonate = () => {
    const costBig = BigInt(Math.max(0, Math.floor(donationAmount)));
    if (playerSpiritStones < costBig) {
      setFeedback(`Need ${costBig.toLocaleString()} Spirit Stones to donate to the Sect Vault.`);
      return;
    }
    const res = donateToSectVault(sectState, donationAmount);
    setFeedback(res.message);
    if (res.success) {
      onUpdateSectState(res.updatedState, {
        spiritStonesDelta: -costBig,
        feedbackMessage: res.message,
      });
      onSyncSectActionToServer?.({ actionType: 'donate', amount: donationAmount });
    }
  };

  const handleClaimVault = () => {
    const res = claimSectVaultMaterials(sectState);
    setFeedback(res.message);
    if (res.success) {
      onUpdateSectState(res.updatedState, {
        materialsDelta: res.claimedMaterials,
        feedbackMessage: res.message,
      });
      onSyncSectActionToServer?.({ actionType: 'claim_vault' });
    }
  };

  const handleCompleteMission = (missionId: string) => {
    const res = completeSectMission(sectState, missionId);
    setFeedback(res.message);
    if (res.success) {
      onUpdateSectState(res.updatedState, {
        spiritStonesDelta: BigInt(res.spiritStonesGained),
        feedbackMessage: res.message,
      });
    }
  };

  const handleSelectCompanion = (companionId: string) => {
    const next = selectDualCultivationCompanion(sectState, companionId);
    onUpdateSectState(next, {
      feedbackMessage: `Bonded Dao Companion set to ${next.dualBond.companionName}.`,
    });
  };

  const handleDualCultivate = () => {
    const res = executeDualCultivationSession(sectState);
    setFeedback(res.message);
    onUpdateSectState(res.updatedState, {
      dualSessionCompleted: true,
      feedbackMessage: res.message,
    });
    onSyncSectActionToServer?.({
      actionType: 'dual_cultivate',
      companionId: res.updatedState.dualBond.companionId ?? undefined,
    });
  };

  return (
    <div className="space-y-5 text-slate-200">
      {/* Header Summary */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs text-slate-400">
            {sectState.sectName} · Sect Rank Seat {currentRank.order + 1}/{SECT_RANK_LADDER.length}
          </div>
          <h3 className="text-lg font-bold font-cinzel text-white">
            {currentRank.title} ({currentRank.chineseTitle})
          </h3>
          <div className="text-xs text-slate-400 font-mono tabular-nums">
            Contribution {sectState.contributionPoints.toLocaleString()} · Sect Qi +
            {bonuses.sectQiBonusPct}% · Dual Bond Qi +{bonuses.dualBondQiBonusPct}% · Total +
            {bonuses.totalQiBonusPct}%
          </div>
        </div>

        <button
          type="button"
          onClick={handlePromote}
          disabled={!nextRank}
          className="px-4 py-2 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-500 disabled:opacity-45 text-white transition-colors whitespace-nowrap shrink-0"
        >
          {nextRank
            ? `Ascend to ${nextRank.title} (${nextRank.requiredContribution.toLocaleString()} Contrib)`
            : 'Supreme Sect Patriarch'}
        </button>
      </div>

      {feedback && (
        <div className="rounded-lg border border-slate-700 bg-slate-900/90 px-4 py-2.5 text-xs text-amber-100">
          {feedback}
        </div>
      )}

      {/* Sect Rank Ladder */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {SECT_RANK_LADDER.map((rank) => {
          const isCurrent = rank.id === currentRank.id;
          const isPassed = rank.order < currentRank.order;
          return (
            <div
              key={rank.id}
              className={`rounded-xl border p-3 space-y-1 text-xs ${
                isCurrent
                  ? 'border-amber-400 bg-amber-950/35 text-amber-100'
                  : isPassed
                    ? 'border-emerald-700/60 bg-emerald-950/20 text-emerald-200'
                    : 'border-slate-800 bg-slate-950/60 text-slate-400'
              }`}
            >
              <div className="font-semibold truncate">{rank.title}</div>
              <div className="text-[11px] opacity-80">{rank.chineseTitle}</div>
              <div className="font-mono tabular-nums text-[11px]">
                Qi +{rank.qiBonusPct}% · {rank.requiredContribution}c
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Pavilion Vault & Missions */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-white">Sect Pavilion Vault</h4>
              <div className="text-xs font-mono tabular-nums text-slate-300">
                Stones {sectState.vault.spiritStones.toLocaleString()} · Herbs{' '}
                {sectState.vault.spiritHerbs} · Cores {sectState.vault.beastCores} · Ores{' '}
                {sectState.vault.astralOres}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="number"
                min={50}
                max={100000}
                step={50}
                value={donationAmount}
                onChange={(e) => setDonationAmount(Number(e.target.value) || 50)}
                aria-label="Spirit Stone donation amount"
                className="w-28 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-mono tabular-nums text-white"
              />
              <button
                type="button"
                onClick={handleDonate}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors whitespace-nowrap"
              >
                Donate Spirit Stones
              </button>
              <button
                type="button"
                onClick={handleClaimVault}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-200 transition-colors whitespace-nowrap"
              >
                Requisition Crafting Materials (80 Contrib)
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-4 space-y-3">
            <h4 className="text-sm font-bold text-white">Sect Contribution Missions</h4>
            <div className="space-y-2">
              {sectState.missions.map((mission) => (
                <div
                  key={mission.id}
                  className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-white">
                      {mission.title} ({mission.chineseTitle})
                    </div>
                    <div className="text-xs text-slate-400">{mission.description}</div>
                    <div className="text-[11px] font-mono tabular-nums text-emerald-300">
                      +{mission.contributionReward} Contrib · +{mission.spiritStoneReward} Stones ·
                      Completed {mission.claimedCount}x
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCompleteMission(mission.id)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    Complete Mission
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Dual Cultivation & Dao Companion Bond */}
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-slate-900/75 p-4 space-y-4">
          <div className="space-y-1">
            <div className="text-xs text-slate-400">
              Dual Cultivation Chamber (双修道侣) · Max Lv.{currentRank.dualBondMaxLevel}
            </div>
            <h4 className="text-base font-bold text-white">
              Bonded Companion: {sectState.dualBond.companionName}
            </h4>
            <div className="text-xs font-mono tabular-nums text-cyan-300">
              Bond Lv.{sectState.dualBond.bondLevel} · XP {sectState.dualBond.bondAffinityXp}/
              {sectState.dualBond.bondLevel * 100} · Sessions {sectState.dualBond.sessionsCompleted}
            </div>
          </div>

          <div className="space-y-2">
            {DAO_COMPANION_CANDIDATES.map((cand) => {
              const isSelected = sectState.dualBond.companionId === cand.id;
              return (
                <button
                  key={cand.id}
                  type="button"
                  onClick={() => handleSelectCompanion(cand.id)}
                  className={`w-full rounded-lg border p-3 text-left transition-colors space-y-1 ${
                    isSelected
                      ? 'border-cyan-500 bg-cyan-950/35 text-cyan-100'
                      : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                    <span>
                      {cand.name} ({cand.chineseName}) · {cand.title}
                    </span>
                    <span className="font-mono tabular-nums text-[11px] text-cyan-300 shrink-0">
                      Qi +{cand.baseQiBonusPct}%
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {cand.rootElement} · {cand.harmonySpecialty}
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleDualCultivate}
            className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white transition-colors whitespace-nowrap"
          >
            Begin Dual Cultivation Session (+Qi, Soul & Mind Resonance)
          </button>
        </div>
      </div>
    </div>
  );
};
