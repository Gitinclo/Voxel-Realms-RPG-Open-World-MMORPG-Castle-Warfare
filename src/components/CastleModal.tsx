/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  X,
  Shield,
  Castle as CastleIcon,
  ArrowUpCircle,
  Users,
  Swords,
  Sparkles,
  CheckCircle2,
  ShoppingBag,
} from 'lucide-react';
import {
  calculateCastleTroopCapacity,
  calculateRallyCapacity,
  formatBigInt,
  getCastleUpgradeCost,
  getCastleEra,
  MAX_CASTLE_LEVEL,
} from '../game/math';
import { getMaxUnlockedTroopTier } from '../game/troopTraining';
import { applyVipDiscountToCosts } from '../game/vipSubscription';
import { GameResources } from '../types/game';
import { sound } from '../game/audio';

interface CastleModalProps {
  castleLevel: number;
  resources: GameResources;
  vipDiscountPct?: number;
  vipRallyBonusPct?: number;
  vipBadgeLabel?: string;
  onUpgradeCastle: (levels?: number) => void;
  onOpenMarketplace?: () => void;
  onClose: () => void;
}

export const CastleModal: React.FC<CastleModalProps> = ({
  castleLevel,
  resources,
  vipDiscountPct = 0,
  vipRallyBonusPct = 0,
  vipBadgeLabel = 'VIP 0',
  onUpgradeCastle,
  onOpenMarketplace,
  onClose,
}) => {
  const [batchLevels, setBatchLevels] = useState<1 | 5 | 10>(1);
  const isMaxLevel = castleLevel >= MAX_CASTLE_LEVEL;
  const effectiveLevels = isMaxLevel ? 0 : Math.min(batchLevels, MAX_CASTLE_LEVEL - castleLevel);
  const targetLevel = Math.min(MAX_CASTLE_LEVEL, castleLevel + effectiveLevels);

  const currentCapacity = calculateCastleTroopCapacity(castleLevel);
  const nextCapacity = calculateCastleTroopCapacity(targetLevel);
  const baseCurrentRally = calculateRallyCapacity(castleLevel);
  const baseNextRally = calculateRallyCapacity(targetLevel);
  const currentRally = (baseCurrentRally * BigInt(100 + vipRallyBonusPct)) / 100n;
  const nextRally = (baseNextRally * BigInt(100 + vipRallyBonusPct)) / 100n;

  const summedBaseCost: GameResources = {
    wood: 0n,
    steel: 0n,
    copper: 0n,
    grain: 0n,
    oil: 0n,
    diamond: 0n,
  };
  for (let step = 0; step < effectiveLevels; step += 1) {
    const stepCost = getCastleUpgradeCost(castleLevel + step);
    summedBaseCost.wood += stepCost.wood;
    summedBaseCost.steel += stepCost.steel;
    summedBaseCost.copper += stepCost.copper;
    summedBaseCost.grain += stepCost.grain;
    summedBaseCost.oil += stepCost.oil;
    summedBaseCost.diamond += stepCost.diamond;
  }

  const upgradeCost = applyVipDiscountToCosts(summedBaseCost, vipDiscountPct);
  const currentEra = getCastleEra(castleLevel);
  const currentUnlockedTier = getMaxUnlockedTroopTier(castleLevel);
  const targetUnlockedTier = getMaxUnlockedTroopTier(targetLevel);

  const canAfford =
    !isMaxLevel &&
    resources.wood >= upgradeCost.wood &&
    resources.steel >= upgradeCost.steel &&
    resources.copper >= upgradeCost.copper &&
    resources.grain >= upgradeCost.grain &&
    resources.oil >= upgradeCost.oil &&
    resources.diamond >= upgradeCost.diamond;

  const handleUpgrade = () => {
    if (canAfford && !isMaxLevel && effectiveLevels >= 1) {
      sound.playUpgradeFanfare();
      onUpgradeCastle(effectiveLevels);
    }
  };

  const resourceItems: Array<{
    key: keyof GameResources;
    label: string;
    available: bigint;
    required: bigint;
    accentClass?: string;
  }> = [
    { key: 'wood', label: '🌲 Wood', available: resources.wood, required: upgradeCost.wood },
    { key: 'steel', label: '⚔️ Steel', available: resources.steel, required: upgradeCost.steel },
    {
      key: 'copper',
      label: '🪙 Copper',
      available: resources.copper,
      required: upgradeCost.copper,
    },
    { key: 'grain', label: '🌾 Grain', available: resources.grain, required: upgradeCost.grain },
    { key: 'oil', label: '🛢️ Oil', available: resources.oil, required: upgradeCost.oil },
    {
      key: 'diamond',
      label: '💎 Diamond',
      available: resources.diamond,
      required: upgradeCost.diamond,
      accentClass: 'text-cyan-300',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl bg-slate-900 border-2 border-amber-500/40 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="relative px-6 py-5 bg-gradient-to-r from-amber-950/80 via-slate-900 to-amber-950/80 border-b border-amber-500/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/20 border border-amber-500/50 text-amber-400">
              <CastleIcon className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl font-bold font-cinzel text-amber-100 flex items-center gap-2 flex-wrap">
                <span>Imperial Castle</span>
                <span className="text-xs text-amber-300 font-mono tabular-nums font-semibold">
                  · Level {castleLevel} / {MAX_CASTLE_LEVEL} · Era {currentEra.eraIndex}/10
                </span>
              </h2>
              <p className="text-xs text-amber-200/70">
                Command Centre of the Realm · Fortification, Marketplace &amp; Army Hub
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onOpenMarketplace && (
              <button
                type="button"
                data-testid="castle-open-marketplace-btn"
                onClick={() => {
                  sound.playSwing();
                  onOpenMarketplace();
                }}
                className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold font-cinzel flex items-center gap-1.5 shadow-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Imperial Marketplace</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-slate-200">
          {/* Key Milestones Banner */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-blue-950/60 via-slate-900 to-indigo-950/60 border border-blue-500/40 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <Sparkles className="w-8 h-8 text-cyan-400 shrink-0" />
              <div>
                <div className="text-sm font-semibold text-cyan-200">
                  Ultimate Milestone: Castle Level 100
                </div>
                <div className="text-xs text-slate-400">
                  Unlocks maximum capacity of{' '}
                  <span className="font-bold text-amber-300">
                    1,000 Trillion (1.00Q) Total Troops
                  </span>{' '}
                  and{' '}
                  <span className="font-bold text-cyan-300">1 Trillion (1.00T) Rally Limit</span>.
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-400">Progress to Cap</div>
              <div className="text-lg font-bold font-mono tabular-nums text-cyan-300">
                {castleLevel}%
              </div>
            </div>
          </div>

          {/* Castle Era Card + 10-Era Milestone Ladder (Lv 0 -> 100) */}
          <div className="p-4 rounded-xl bg-slate-800/80 border border-amber-500/30 space-y-3">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-sm font-bold text-white font-cinzel flex items-center gap-2 flex-wrap">
                  <span>{currentEra.name}</span>
                  <span className="text-xs font-mono text-amber-300">
                    · Era {currentEra.eraIndex} / 10 · {currentEra.buildingTheme}
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  Era Perk:{' '}
                  <span className="text-emerald-300 font-semibold">
                    {currentEra.perkDescription}
                  </span>
                </p>
              </div>
              <div className="sm:text-right shrink-0">
                <div className="text-[11px] text-slate-400">Era Power Multiplier</div>
                <div className="text-base font-mono tabular-nums font-bold text-amber-400">
                  {currentEra.castleMultiplier}x Multiplier
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-700/70">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-2">
                <span>Castle Progression Ladder (Lv 0 → 100)</span>
                <span className="text-amber-300 tabular-nums">
                  Current Max Troop Tier: T{currentUnlockedTier}
                  {targetUnlockedTier > currentUnlockedTier && ` → T${targetUnlockedTier}`}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-1.5">
                {[0, 10, 25, 50, 75, 90, 100].map((lv) => {
                  const reached = castleLevel >= lv;
                  const cap = calculateCastleTroopCapacity(lv);
                  const tierUnlock = getMaxUnlockedTroopTier(lv);
                  return (
                    <div
                      key={lv}
                      className={`px-2 py-1.5 rounded-lg border font-mono text-[11px] tabular-nums ${
                        reached
                          ? 'bg-amber-500/15 border-amber-400/50 text-amber-200'
                          : 'bg-slate-900/70 border-slate-800 text-slate-500'
                      }`}
                    >
                      <div className="font-bold flex items-center justify-between">
                        <span>Lv.{lv}</span>
                        <span>T{tierUnlock}</span>
                      </div>
                      <div className="text-[10px] truncate">{formatBigInt(cap)}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Current Stats vs Target Level */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Total Troop Capacity Card */}
            <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-emerald-400" /> Total Troop Capacity
                </span>
                <span className="text-xs text-emerald-400 font-mono">T1-T20 Army Cap</span>
              </div>
              <div className="flex items-baseline justify-between">
                <div>
                  <div className="text-2xl font-black font-mono tabular-nums text-white">
                    {formatBigInt(currentCapacity)}
                  </div>
                  <div className="text-xs text-slate-400">Current Castle Lv.{castleLevel}</div>
                </div>
                {!isMaxLevel && (
                  <div className="text-right">
                    <div className="text-sm font-bold font-mono tabular-nums text-emerald-400">
                      +{formatBigInt(nextCapacity - currentCapacity)}
                    </div>
                    <div className="text-xs text-slate-400">At Lv.{targetLevel}</div>
                  </div>
                )}
              </div>
              <div className="w-full bg-slate-700/60 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(3, castleLevel))}%` }}
                />
              </div>
            </div>

            {/* Rally Capacity Card */}
            <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                  <Swords className="w-4 h-4 text-rose-400" /> Max Rally Capacity
                </span>
                <span className="text-xs text-rose-400 font-mono">
                  {vipRallyBonusPct > 0
                    ? `${vipBadgeLabel} +${vipRallyBonusPct}% Active`
                    : 'Max 1 Trillion'}
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <div>
                  <div className="text-2xl font-black font-mono tabular-nums text-white">
                    {formatBigInt(currentRally)}
                  </div>
                  <div className="text-xs text-slate-400">Current Rally Cap</div>
                </div>
                {!isMaxLevel && (
                  <div className="text-right">
                    <div className="text-sm font-bold font-mono tabular-nums text-rose-400">
                      +{formatBigInt(nextRally - currentRally)}
                    </div>
                    <div className="text-xs text-slate-400">At Lv.{targetLevel}</div>
                  </div>
                )}
              </div>
              <div className="w-full bg-slate-700/60 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-rose-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(3, castleLevel))}%` }}
                />
              </div>
            </div>
          </div>

          {/* Upgrade Cost Table + Batch Selector */}
          {!isMaxLevel ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="text-sm font-bold text-amber-200 uppercase tracking-wider flex items-center gap-2">
                  <Shield className="w-4 h-4 text-amber-400" />
                  Required Materials for Castle Level {targetLevel}
                  {effectiveLevels > 1 && (
                    <span className="text-xs font-mono text-cyan-300">
                      (+{effectiveLevels} Batch)
                    </span>
                  )}
                </h3>
                <div className="flex items-center gap-2 flex-wrap">
                  <div
                    className="inline-flex rounded-lg bg-slate-950/90 border border-slate-700 p-0.5"
                    role="group"
                    aria-label="Batch castle upgrade levels"
                  >
                    {([1, 5, 10] as const).map((stepOpt) => {
                      const active = batchLevels === stepOpt;
                      const cappedStep = Math.min(stepOpt, MAX_CASTLE_LEVEL - castleLevel);
                      return (
                        <button
                          key={stepOpt}
                          type="button"
                          data-testid={`castle-batch-${stepOpt}-btn`}
                          onClick={() => {
                            sound.playButton();
                            setBatchLevels(stepOpt);
                          }}
                          className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-amber-500 text-slate-950'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          +{cappedStep}
                        </button>
                      );
                    })}
                  </div>
                  {vipDiscountPct > 0 ? (
                    <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/50 text-amber-300">
                      👑 {vipBadgeLabel} Discount: -{vipDiscountPct}%
                    </span>
                  ) : (
                    <span className="text-[11px] font-mono text-slate-400">
                      VIP 1+ unlocks -10% to -35% Discount
                    </span>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {resourceItems.map((item) => {
                  const hasEnough = item.available >= item.required;
                  const deficit = hasEnough ? 0n : item.required - item.available;
                  return (
                    <div
                      key={item.key}
                      className={`p-3 rounded-lg border ${
                        hasEnough
                          ? 'bg-slate-800/80 border-slate-700'
                          : 'bg-red-950/30 border-red-500/50'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>{item.label}</span>
                        {!hasEnough && (
                          <span className="font-mono text-[10px] text-rose-300">
                            -{formatBigInt(deficit)}
                          </span>
                        )}
                      </div>
                      <div
                        className={`font-mono tabular-nums font-bold text-sm ${
                          item.accentClass ?? 'text-white'
                        }`}
                      >
                        {formatBigInt(item.available)} / {formatBigInt(item.required)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/40 text-center space-y-1.5">
              <CheckCircle2 className="w-9 h-9 text-amber-400 mx-auto" />
              <div className="text-base font-bold text-amber-200">Supreme Citadel Achieved!</div>
              <p className="text-xs text-slate-300">
                You have reached the maximum Castle Level of 100 with 1,000 Trillion troop capacity
                and 1 Trillion rally strength.
              </p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-5 bg-slate-950/90 border-t border-slate-800 flex items-center justify-between gap-4">
          <div className="text-xs text-slate-400">
            {canAfford && !isMaxLevel
              ? effectiveLevels > 1
                ? `Ready to batch-fortify +${effectiveLevels} levels to Lv.${targetLevel}.`
                : 'Ready to fortify.'
              : isMaxLevel
                ? 'Maximum tier.'
                : 'Gather needed materials from Lv 1-10 resource points or switch to +1.'}
          </div>
          <button
            data-testid="castle-upgrade-confirm-btn"
            onClick={handleUpgrade}
            disabled={!canAfford || isMaxLevel}
            className={`px-6 py-2.5 rounded-xl font-bold flex items-center gap-2 transition-all whitespace-nowrap shrink-0 ${
              canAfford && !isMaxLevel
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 shadow-lg shadow-amber-500/25 active:scale-95 cursor-pointer'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <ArrowUpCircle className="w-5 h-5" />
            {isMaxLevel
              ? 'Max Citadel Reached'
              : effectiveLevels > 1
                ? `Batch Upgrade +${effectiveLevels} (Lv.${targetLevel})`
                : `Upgrade to Level ${targetLevel}`}
          </button>
        </div>
      </div>
    </div>
  );
};
