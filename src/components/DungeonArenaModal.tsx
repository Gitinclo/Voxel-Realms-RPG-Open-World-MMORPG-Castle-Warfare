/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { Crown, RefreshCw, Shield, Swords, Trophy, Users, X } from 'lucide-react';
import {
  type ArenaDivision,
  type BiomeDungeonDefinition,
  CANONICAL_BIOME_DUNGEONS,
  type DungeonPartySize,
  type DungeonRaidOutcome,
  type PvpArenaMatchOutcome,
  type PvpArenaMode,
  type PvpOpponentTier,
} from '../game/dungeonArenaSystem';
import type { DungeonArenaSnapshotPayload } from '../lib/apiClient';
import { sound } from '../game/audio';

export type DungeonArenaTab = 'raids' | 'arena' | 'ladder';

export interface DungeonArenaModalProps {
  initialTab?: DungeonArenaTab;
  initialDungeonId?: string;
  arenaState: DungeonArenaSnapshotPayload;
  allianceTag: string;
  availableTroopsWire: string;
  busy: boolean;
  isSandboxGmExcluded?: boolean;
  rankedExclusionReason?: string | null;
  onRefresh: () => void | Promise<void>;
  onLaunchDungeonRaid: (params: {
    dungeonId: string;
    partySize: DungeonPartySize;
  }) => Promise<DungeonRaidOutcome | null>;
  onLaunchArenaDuel: (params: {
    mode: PvpArenaMode;
    opponentTier: PvpOpponentTier;
  }) => Promise<PvpArenaMatchOutcome | null>;
  onClose: () => void;
}

const DIVISION_FILTERS: readonly ('All' | ArenaDivision)[] = [
  'All',
  'Sovereign',
  'Diamond',
  'Platinum',
  'Gold',
  'Silver',
  'Bronze',
];

export const DungeonArenaModal: React.FC<DungeonArenaModalProps> = ({
  initialTab = 'raids',
  initialDungeonId,
  arenaState,
  allianceTag,
  availableTroopsWire,
  busy,
  isSandboxGmExcluded = false,
  rankedExclusionReason = null,
  onRefresh,
  onLaunchDungeonRaid,
  onLaunchArenaDuel,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<DungeonArenaTab>(initialTab);
  const [selectedDungeonId, setSelectedDungeonId] = useState<string>(
    initialDungeonId || CANONICAL_BIOME_DUNGEONS[0].id
  );
  const [partySize, setPartySize] = useState<DungeonPartySize>(4);
  const [lastRaidResult, setLastRaidResult] = useState<DungeonRaidOutcome | null>(null);

  const [arenaMode, setArenaMode] = useState<PvpArenaMode>('duel_1v1');
  const [opponentTier, setOpponentTier] = useState<PvpOpponentTier>('vanguard');
  const [lastMatchResult, setLastMatchResult] = useState<PvpArenaMatchOutcome | null>(null);

  const [divisionFilter, setDivisionFilter] = useState<'All' | ArenaDivision>('All');

  const dungeons: readonly BiomeDungeonDefinition[] =
    arenaState.dungeons.length > 0 ? arenaState.dungeons : CANONICAL_BIOME_DUNGEONS;
  const selectedDungeon = dungeons.find((d) => d.id === selectedDungeonId) ?? dungeons[0];

  const filteredLadder = useMemo(() => {
    if (divisionFilter === 'All') return arenaState.ladder;
    return arenaState.ladder.filter((entry) => entry.division === divisionFilter);
  }, [arenaState.ladder, divisionFilter]);

  const handleRaidSubmit = async () => {
    sound.playDungeonPortalChime();
    const res = await onLaunchDungeonRaid({
      dungeonId: selectedDungeon.id,
      partySize,
    });
    if (res) {
      setLastRaidResult(res);
    }
  };

  const handleArenaSubmit = async () => {
    sound.playArenaDuelHorn();
    const res = await onLaunchArenaDuel({
      mode: arenaMode,
      opponentTier,
    });
    if (res) {
      setLastMatchResult(res);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Biome Dungeons and Live PvP Arena"
      data-testid="dungeon-arena-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 sm:p-6"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-700/90 text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-800 bg-slate-950/70">
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-bold text-slate-100 truncate">
              Biome Dungeons & Live PvP Arena
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              {arenaState.seasonName} · Alliance [{allianceTag}] · Active Garrison{' '}
              {Number(availableTroopsWire || '0').toLocaleString()}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void onRefresh()}
              disabled={busy}
              aria-label="Refresh Arena and Raid state"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 px-5 py-3 border-b border-slate-800 bg-slate-900/95 overflow-x-auto">
          <button
            type="button"
            data-testid="tab-biome-raids"
            onClick={() => setActiveTab('raids')}
            className={`min-h-[44px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'raids'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Shield className="w-4 h-4" />
            Biome Raids
          </button>
          <button
            type="button"
            data-testid="tab-pvp-arena"
            onClick={() => setActiveTab('arena')}
            className={`min-h-[44px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'arena'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Swords className="w-4 h-4" />
            Live PvP Arena
          </button>
          <button
            type="button"
            data-testid="tab-arena-ladder"
            onClick={() => setActiveTab('ladder')}
            className={`min-h-[44px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'ladder'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Trophy className="w-4 h-4" />
            Seasonal Ladder
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {activeTab === 'raids' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {dungeons.map((d) => {
                  const selected = d.id === selectedDungeon.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      data-testid={`select-dungeon-${d.id}`}
                      onClick={() => setSelectedDungeonId(d.id)}
                      className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-slate-800 border-amber-400 text-slate-100'
                          : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="text-sm font-bold">{d.name}</div>
                      <div className="text-xs text-slate-400 mt-1 tabular-nums">
                        {d.biomeLabel} · Sector {d.sector} · Lv.{d.recommendedLevel}
                      </div>
                      <div className="text-xs text-amber-300 font-medium mt-2">{d.bossName}</div>
                      <div className="text-[11px] text-slate-400 mt-1 tabular-nums">
                        {d.phases.length} Boss Phases · Favors {d.favoredWeather}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-100">
                      {selectedDungeon.bossName}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                      {selectedDungeon.bossTitle} · Base Power{' '}
                      {selectedDungeon.baseBossPower.toLocaleString()} · Coords ({selectedDungeon.x}
                      , {selectedDungeon.z})
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {([1, 2, 4] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setPartySize(sz)}
                        className={`min-h-[44px] px-3 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                          partySize === sz
                            ? 'bg-cyan-500 text-slate-950'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        <Users className="w-3.5 h-3.5" />
                        {sz === 1 ? 'Solo' : `${sz}P Co-op`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-300">
                  {selectedDungeon.phases.map((phaseName, idx) => (
                    <div
                      key={phaseName}
                      className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 tabular-nums"
                    >
                      Phase {idx + 1}: {phaseName}
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                  <div className="text-xs text-slate-400 tabular-nums">
                    Party Synergy:{' '}
                    <span className="text-cyan-300 font-semibold">
                      {partySize === 4 ? '+35%' : partySize === 2 ? '+15%' : 'Base (0%)'}
                    </span>{' '}
                    · Server-verified ACID loot & war score
                  </div>
                  <button
                    type="button"
                    data-testid="launch-dungeon-raid-btn"
                    onClick={() => void handleRaidSubmit()}
                    disabled={busy}
                    className="min-h-[44px] px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {busy ? 'Resolving Encounter...' : 'Launch Raid'}
                  </button>
                </div>
              </div>

              {lastRaidResult && (
                <div
                  data-testid="raid-outcome-summary"
                  className="p-4 rounded-xl bg-slate-950 border border-slate-700 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-100">
                      {lastRaidResult.victory ? 'Victory — Boss Vanquished' : 'Partial Clear'}
                    </span>
                    <span className="text-xs font-mono text-amber-300 tabular-nums">
                      Phases {lastRaidResult.phasesCleared}/{lastRaidResult.totalPhases} · +
                      {lastRaidResult.warScoreDelta} War Score
                    </span>
                  </div>
                  <div className="text-xs text-slate-300 font-mono tabular-nums">
                    Verified Loot: +{Number(lastRaidResult.lootWoodWire).toLocaleString()} Wood · +
                    {Number(lastRaidResult.lootSteelWire).toLocaleString()} Steel · +
                    {Number(lastRaidResult.lootDiamondsWire).toLocaleString()} Diamonds
                  </div>
                </div>
              )}

              {arenaState.recentRaids.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-slate-400">
                    Recent Server Raid Clears
                  </h4>
                  <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-950/60">
                    {arenaState.recentRaids.slice(0, 5).map((r) => (
                      <div
                        key={r.id}
                        className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs tabular-nums"
                      >
                        <span className="text-slate-200 truncate">
                          {r.commanderName} [{r.allianceTag}] · {r.dungeonName} ({r.partySize}P)
                        </span>
                        <span
                          className={
                            r.victory ? 'text-emerald-400 font-semibold' : 'text-amber-300'
                          }
                        >
                          {r.victory ? 'Cleared' : `${r.phasesCleared}/${r.totalPhases} Phases`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'arena' && (
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-100">
                      {arenaState.arenaLandmark.name}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                      Sector {arenaState.arenaLandmark.sector} · Coords (
                      {arenaState.arenaLandmark.x}, {arenaState.arenaLandmark.z}) · Fixed-Point Elo
                      Matchmaking
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setArenaMode('duel_1v1')}
                      className={`min-h-[44px] px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        arenaMode === 'duel_1v1'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      1v1 Duel (K=32)
                    </button>
                    <button
                      type="button"
                      onClick={() => setArenaMode('skirmish_3v3')}
                      className={`min-h-[44px] px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        arenaMode === 'skirmish_3v3'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      3v3 Skirmish (K=40)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    [
                      {
                        tier: 'vanguard',
                        label: 'Vanguard Sentinel',
                        elo: 1200,
                        stake: '1x Reward',
                      },
                      {
                        tier: 'champion',
                        label: 'Ironcrown Duelist',
                        elo: 1680,
                        stake: '2x Reward',
                      },
                      { tier: 'sovereign', label: 'Astral Warlord', elo: 2150, stake: '3x Reward' },
                    ] as const
                  ).map((opp) => (
                    <button
                      key={opp.tier}
                      type="button"
                      onClick={() => setOpponentTier(opp.tier)}
                      className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        opponentTier === opp.tier
                          ? 'bg-slate-800 border-amber-400 text-slate-100'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="text-sm font-bold">{opp.label}</div>
                      <div className="text-xs text-slate-400 mt-1 tabular-nums">
                        Rating {opp.elo} Elo · {opp.stake}
                      </div>
                    </button>
                  ))}
                </div>

                {isSandboxGmExcluded && (
                  <div
                    data-testid="arena-sandbox-exclusion-banner"
                    className="p-3 rounded-lg bg-rose-950/80 border border-rose-500/50 text-xs text-rose-100"
                  >
                    {rankedExclusionReason ||
                      'Sandbox GM / Creator Godmode accounts are excluded from Ranked PvP Arena matchmaking.'}
                  </div>
                )}

                <div className="flex justify-end pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    data-testid="launch-arena-duel-btn"
                    onClick={() => void handleArenaSubmit()}
                    disabled={busy || isSandboxGmExcluded}
                    className="min-h-[44px] px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSandboxGmExcluded
                      ? 'Excluded in Sandbox GM Mode'
                      : busy
                        ? 'Entering Arena...'
                        : 'Enter Arena Match'}
                  </button>
                </div>
              </div>

              {lastMatchResult && (
                <div
                  data-testid="arena-match-summary"
                  className="p-4 rounded-xl bg-slate-950 border border-slate-700 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-100">
                      {lastMatchResult.victory ? 'Arena Victory' : 'Arena Defeat'} vs{' '}
                      {lastMatchResult.opponentName}
                    </span>
                    <span
                      className={`text-xs font-mono font-bold tabular-nums ${
                        lastMatchResult.eloDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {lastMatchResult.eloBefore} → {lastMatchResult.eloAfter} Elo (
                      {lastMatchResult.eloDelta >= 0 ? '+' : ''}
                      {lastMatchResult.eloDelta}) · {lastMatchResult.division}
                    </span>
                  </div>
                  <div className="text-xs text-slate-300 font-mono tabular-nums">
                    Streak: {lastMatchResult.winStreak} · Rewards: +
                    {Number(lastMatchResult.rewardWoodWire).toLocaleString()} Wood · +
                    {Number(lastMatchResult.rewardSteelWire).toLocaleString()} Steel · +
                    {Number(lastMatchResult.rewardDiamondsWire).toLocaleString()} Diamonds
                  </div>
                </div>
              )}

              {arenaState.recentMatches.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-slate-400">Recent Coliseum Matches</h4>
                  <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-950/60">
                    {arenaState.recentMatches.slice(0, 6).map((m) => (
                      <div
                        key={m.id}
                        className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs tabular-nums"
                      >
                        <span className="text-slate-200 truncate">
                          {m.commanderName} vs {m.opponentName} (
                          {m.mode === 'skirmish_3v3' ? '3v3' : '1v1'})
                        </span>
                        <span
                          className={m.victory ? 'text-emerald-400 font-semibold' : 'text-rose-400'}
                        >
                          {m.victory ? 'Win' : 'Loss'} ({m.eloDelta >= 0 ? '+' : ''}
                          {m.eloDelta} Elo)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'ladder' && (
            <div className="space-y-4">
              <div className="flex items-center gap-1.5 flex-wrap">
                {DIVISION_FILTERS.map((div) => (
                  <button
                    key={div}
                    type="button"
                    onClick={() => setDivisionFilter(div)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      divisionFilter === div
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {div}
                  </button>
                ))}
              </div>

              {filteredLadder.length === 0 ? (
                <div className="p-6 text-center rounded-xl border border-slate-800 bg-slate-950/60 text-sm text-slate-400">
                  No commanders currently ranked in the {divisionFilter} division.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/70">
                  <table className="w-full text-left text-xs tabular-nums">
                    <thead className="border-b border-slate-800 text-slate-400">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Rank</th>
                        <th className="px-4 py-3 font-semibold">Commander</th>
                        <th className="px-4 py-3 font-semibold">Division</th>
                        <th className="px-4 py-3 font-semibold text-right">Elo</th>
                        <th className="px-4 py-3 font-semibold text-right">W / L</th>
                        <th className="px-4 py-3 font-semibold text-right">Streak</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {filteredLadder.map((entry, idx) => (
                        <tr key={entry.commanderId} className="hover:bg-slate-900/70">
                          <td className="px-4 py-3 font-mono text-amber-300">#{idx + 1}</td>
                          <td className="px-4 py-3 font-semibold text-slate-100">
                            <span className="inline-flex items-center gap-1.5">
                              {idx === 0 && <Crown className="w-3.5 h-3.5 text-amber-400" />}
                              {entry.commanderName}
                            </span>{' '}
                            <span className="text-slate-400 font-normal">
                              [{entry.allianceTag}]
                            </span>
                          </td>
                          <td className="px-4 py-3 text-cyan-300">{entry.division}</td>
                          <td className="px-4 py-3 text-right font-mono font-bold text-slate-100">
                            {entry.elo}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-slate-300">
                            {entry.wins} / {entry.losses}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-emerald-400">
                            {entry.winStreak}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
