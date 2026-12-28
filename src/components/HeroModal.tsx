/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  X,
  Award,
  Swords,
  Sparkles,
  Star,
  ChevronRight,
  Palette,
  Check,
  Users,
  Ghost,
  ShieldAlert,
  Activity,
  Search,
} from 'lucide-react';
import { Hero, HeroRarity } from '../types/game';
import {
  HeroSkinId,
  generateAuraParticles,
  getHeroSkinsForHero,
  resolveHeroActiveSkin,
} from '../game/heroSkins';
import {
  AVATAR_CLONE_SHADOW_COMPARISON_MATRIX,
  CLONE_SUBTYPE_CATALOG,
  SHADOW_SUBTYPE_CATALOG,
  MMORPG_DUPLICATION_LIMITS,
  spawnAvatarClone,
  spawnAvatarShadow,
  executeShadowSwapTeleport,
  resolveCosmeticCloneAvatarProfile,
  evaluateRaidDuplicationServerLoad,
  type AvatarIdentityVessel,
  type SpawnedCloneEntity,
  type SpawnedShadowEntity,
} from '../game/avatarCloneShadow';
import { formatBigInt } from '../game/math';
import {
  HERO_DIVINE_PITY_THRESHOLD,
  HERO_LEGENDARY_PITY_THRESHOLD,
  HERO_MAX_STAR_RANK,
  HERO_SUMMON_SINGLE_DIAMOND_COST,
  HERO_SUMMON_TEN_DIAMOND_COST,
  getHeroAscensionDiamondCost,
  type HeroPityState,
} from '../game/progressionSystem';
import { sound } from '../game/audio';
import { FAIR_MONETIZATION_DISCLOSURES, auditHeroSummonCompliance } from '../game/shopCompliance';

interface HeroModalProps {
  heroes: Hero[];
  playerExp: bigint;
  diamonds: bigint;
  heroPity?: HeroPityState;
  summonFeedback?: string | null;
  onLevelUpHero: (heroId: string) => void;
  onRecruitHero: () => void;
  onSummonHeroes?: (count: 1 | 10) => Promise<void> | void;
  onAscendHero?: (heroId: string) => Promise<void> | void;
  onSelectHeroSkin?: (heroId: string, skinId: HeroSkinId) => void;
  onClose: () => void;
}

export const HeroModal: React.FC<HeroModalProps> = ({
  heroes,
  playerExp,
  diamonds,
  heroPity = { totalPulls: 0, pullsSinceLegendary: 0, pullsSinceDivine: 0 },
  summonFeedback = null,
  onLevelUpHero,
  onRecruitHero,
  onSummonHeroes,
  onAscendHero,
  onSelectHeroSkin,
  onClose,
}) => {
  const [selectedHeroId, setSelectedHeroId] = useState<string>(heroes[0]?.id || '');
  const [activeTab, setActiveTab] = useState<'commanders' | 'avatar_clone_shadow'>('commanders');
  const [rosterSearch, setRosterSearch] = useState<string>('');
  const [rarityFilter, setRarityFilter] = useState<
    'all' | 'divine' | 'mythic' | 'legendary' | 'epic'
  >('all');

  const filteredHeroes = heroes.filter((h) => {
    const matchesRarity = rarityFilter === 'all' || h.rarity === rarityFilter;
    const q = rosterSearch.trim().toLowerCase();
    const matchesQuery =
      q.length === 0 ||
      h.name.toLowerCase().includes(q) ||
      h.title.toLowerCase().includes(q) ||
      h.rarity.toLowerCase().includes(q);
    return matchesRarity && matchesQuery;
  });

  const hero = heroes.find((h) => h.id === selectedHeroId) || filteredHeroes[0] || heroes[0];
  const activeSkin = hero ? resolveHeroActiveSkin(hero) : null;
  const availableSkins = hero ? getHeroSkinsForHero(hero) : [];
  const auraParticles = activeSkin ? generateAuraParticles(activeSkin.id) : [];

  const [avatarVessel, setAvatarVessel] = useState<AvatarIdentityVessel>(() => ({
    avatarId: hero?.id || 'avatar_sovereign_01',
    commanderName: hero?.name || 'Sovereign Avatar',
    speciesName: 'High-Elf / Immortal Vessel',
    guildTag: 'SOV',
    level: hero?.level || 1,
    baseMaxHp: 12000,
    baseAttack: 950,
    position: { x: 18.0, y: 4.0, z: -12.0 },
    baseSkinId: activeSkin?.id || 'default',
    cosmeticCloneTargetSkinId: null,
  }));
  const [activeClones, setActiveClones] = useState<SpawnedCloneEntity[]>([]);
  const [activeShadows, setActiveShadows] = useState<SpawnedShadowEntity[]>([]);
  const [cosmeticCloneEnabled, setCosmeticCloneEnabled] = useState<boolean>(true);
  const [raidPlayerCount, setRaidPlayerCount] = useState<number>(50);
  const [raidClonesPerPlayer, setRaidClonesPerPlayer] = useState<number>(3);

  const cosmeticProfile = resolveCosmeticCloneAvatarProfile(
    avatarVessel,
    cosmeticCloneEnabled,
    availableSkins[1]?.id || activeSkin?.id || 'default'
  );
  const raidTelemetry = evaluateRaidDuplicationServerLoad(
    raidPlayerCount,
    raidClonesPerPlayer,
    activeShadows.length
  );

  const getRarityBadge = (rarity: HeroRarity) => {
    switch (rarity) {
      case 'divine':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/50';
      case 'mythic':
        return 'bg-purple-500/20 text-purple-300 border-purple-500/50';
      case 'legendary':
        return 'bg-orange-500/20 text-orange-300 border-orange-500/50';
      case 'epic':
        return 'bg-indigo-500/20 text-indigo-300 border-indigo-500/50';
      case 'rare':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/50';
      default:
        return 'bg-slate-500/20 text-slate-300 border-slate-500/50';
    }
  };

  const levelCost = BigInt(hero ? hero.level * 2500 : 1000);
  const canLevelUp = playerExp >= levelCost;
  const ascendCost = hero ? getHeroAscensionDiamondCost(hero) : 0n;
  const isMaxStar = hero ? hero.star >= HERO_MAX_STAR_RANK : true;
  const canAscend = Boolean(hero && !isMaxStar && diamonds >= ascendCost);
  const canSummonOne = diamonds >= HERO_SUMMON_SINGLE_DIAMOND_COST;
  const canSummonTen = diamonds >= HERO_SUMMON_TEN_DIAMOND_COST;
  const legendaryPityPct = Math.min(
    100,
    Math.round((heroPity.pullsSinceLegendary / HERO_LEGENDARY_PITY_THRESHOLD) * 100)
  );
  const divinePityPct = Math.min(
    100,
    Math.round((heroPity.pullsSinceDivine / HERO_DIVINE_PITY_THRESHOLD) * 100)
  );

  const handleLevelUp = () => {
    if (hero && canLevelUp) {
      sound.playLevelUp();
      onLevelUpHero(hero.id);
    }
  };

  const handleAscend = () => {
    if (hero && canAscend && onAscendHero) {
      sound.playUpgradeFanfare();
      void onAscendHero(hero.id);
    }
  };

  const handleSkinSelect = (skinId: HeroSkinId) => {
    if (!hero) return;
    sound.playSwing();
    onSelectHeroSkin?.(hero.id, skinId);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-slate-900 border-2 border-indigo-500/40 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="relative px-6 py-5 bg-gradient-to-r from-indigo-950/80 via-slate-900 to-indigo-950/80 border-b border-indigo-500/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-500/20 border border-indigo-500/50 text-indigo-400">
              <Award className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl font-bold font-cinzel text-indigo-100 flex items-center gap-2 flex-wrap">
                <span>Hall of Champions</span>
                <span className="text-xs text-indigo-300 font-mono">
                  · Common → Divine Tiers · 💎 {formatBigInt(diamonds)}
                </span>
              </h2>
              <p className="text-xs text-indigo-200/70">
                Commanders who lead your T1-T20 legions, Summoning Altar, Star Ascension &amp;
                Aesthetic Skins
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex bg-slate-950/80 p-1 rounded-xl border border-indigo-500/30 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('commanders')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                  activeTab === 'commanders'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Commanders &amp; Skins
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('avatar_clone_shadow')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'avatar_clone_shadow'
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Avatar, Clones &amp; Shadows
              </button>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
              aria-label="Close modal"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        {activeTab === 'commanders' ? (
          <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-12 gap-6 text-slate-200">
            {/* Hero Roster List & Summoning Altar Column */}
            <div className="md:col-span-5 space-y-3">
              {/* Hero Summoning Altar with 30/80 Pity Gauges */}
              <div className="p-3 rounded-xl bg-slate-950/80 border border-amber-500/30 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-200 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    Hero Summoning Altar
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-slate-400">
                    Pulls: {heroPity.totalPulls}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="hero-summon-1x-btn"
                    disabled={onSummonHeroes ? !canSummonOne : false}
                    onClick={() => {
                      sound.playUpgradeFanfare();
                      if (onSummonHeroes) {
                        void onSummonHeroes(1);
                      } else {
                        onRecruitHero();
                      }
                    }}
                    className={`py-2 px-2.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      !onSummonHeroes || canSummonOne
                        ? 'bg-indigo-600/30 hover:bg-indigo-600/50 border-indigo-400/50 text-indigo-100'
                        : 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Summon 1x ({formatBigInt(HERO_SUMMON_SINGLE_DIAMOND_COST)}💎)
                  </button>
                  <button
                    type="button"
                    data-testid="hero-summon-10x-btn"
                    disabled={onSummonHeroes ? !canSummonTen : false}
                    onClick={() => {
                      sound.playUpgradeFanfare();
                      if (onSummonHeroes) {
                        void onSummonHeroes(10);
                      } else {
                        onRecruitHero();
                      }
                    }}
                    className={`py-2 px-2.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      !onSummonHeroes || canSummonTen
                        ? 'bg-amber-500 hover:bg-amber-400 border-amber-300 text-slate-950'
                        : 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Summon 10x ({formatBigInt(HERO_SUMMON_TEN_DIAMOND_COST)}💎)
                  </button>
                </div>
                <div className="space-y-1.5 text-[10px] font-mono tabular-nums">
                  <div>
                    <div className="flex justify-between text-slate-400 mb-0.5">
                      <span>Legendary+ Pity</span>
                      <span className="text-orange-300">
                        {heroPity.pullsSinceLegendary} / {HERO_LEGENDARY_PITY_THRESHOLD}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-orange-400 transition-all"
                        style={{ width: `${legendaryPityPct}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-slate-400 mb-0.5">
                      <span>Divine Guarantee</span>
                      <span className="text-amber-300">
                        {heroPity.pullsSinceDivine} / {HERO_DIVINE_PITY_THRESHOLD}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 transition-all"
                        style={{ width: `${divinePityPct}%` }}
                      />
                    </div>
                  </div>
                </div>
                <div className="text-[10px] font-mono text-slate-400 leading-snug">
                  Rates: Common 45% · Rare 30% · Epic 15% · Legendary 7% · Mythic 2.5% · Divine 0.5%
                </div>
                <div
                  data-testid="hero-fair-shop-disclosure"
                  className="text-[10px] text-emerald-300/90 bg-emerald-950/30 border border-emerald-500/25 rounded-lg px-2 py-1 leading-snug"
                >
                  ✓ {auditHeroSummonCompliance().summaryLabel} ·{' '}
                  {FAIR_MONETIZATION_DISCLOSURES.heroAltar}
                </div>
                {summonFeedback && (
                  <div className="text-[11px] font-mono text-emerald-300 bg-emerald-950/50 border border-emerald-500/40 rounded-lg px-2.5 py-1.5">
                    {summonFeedback}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                <span className="tabular-nums">
                  Your Commanders ({filteredHeroes.length}/{heroes.length})
                </span>
                <span className="font-mono text-[11px] text-indigo-300">Select to Manage</span>
              </div>

              {/* Roster Search & Rarity Filter Bar */}
              <div className="space-y-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={rosterSearch}
                    onChange={(e) => setRosterSearch(e.target.value)}
                    data-testid="hero-search-input"
                    placeholder="Search commanders by name or title..."
                    aria-label="Search commanders"
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-hidden focus:border-indigo-400"
                  />
                </div>
                <div
                  className="flex flex-wrap gap-1"
                  role="group"
                  aria-label="Filter commanders by rarity"
                >
                  {(['all', 'divine', 'mythic', 'legendary', 'epic'] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      data-testid={`hero-filter-${tier}`}
                      onClick={() => setRarityFilter(tier)}
                      className={`px-2 py-1 rounded-md text-[10px] font-mono uppercase font-bold border transition-colors cursor-pointer ${
                        rarityFilter === tier
                          ? 'bg-indigo-600 border-indigo-400 text-white'
                          : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {tier}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                {filteredHeroes.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-center space-y-2">
                    <p className="text-xs text-slate-400">
                      No commanders match the active search or rarity filter.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setRosterSearch('');
                        setRarityFilter('all');
                      }}
                      className="px-3 py-1 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-400/50 text-xs font-semibold text-indigo-200 cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  filteredHeroes.map((h) => {
                    const isSelected = h.id === selectedHeroId;
                    const hSkin = resolveHeroActiveSkin(h);
                    return (
                      <button
                        key={h.id}
                        data-testid={`roster-hero-card-${h.id}`}
                        onClick={() => {
                          setSelectedHeroId(h.id);
                          sound.playSwing();
                        }}
                        className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-indigo-950/70 border-indigo-400 ring-2 ring-indigo-500/30'
                            : 'bg-slate-800/60 border-slate-700 hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`relative text-2xl p-2 rounded-lg bg-slate-900 border ${hSkin.ringBorderClass}`}
                            data-testid={`roster-hero-icon-${h.id}`}
                          >
                            <span>{h.avatarIcon}</span>
                            <span className="absolute -top-1.5 -right-1.5 text-[10px]">
                              {hSkin.particleSymbols[0]}
                            </span>
                          </div>
                          <div>
                            <div className="text-sm font-bold text-white flex items-center gap-2 flex-wrap">
                              <span>{h.name}</span>
                              <span
                                className={`text-[10px] uppercase font-mono px-1.5 py-0.2 rounded border ${getRarityBadge(
                                  h.rarity
                                )}`}
                              >
                                {h.rarity}
                              </span>
                            </div>
                            <div className="text-xs text-slate-400 font-mono tabular-nums">
                              Level {h.level} · {formatBigInt(h.power)} Power
                            </div>
                            <div className="text-[10px] text-indigo-300/90 font-mono mt-0.5">
                              Skin: {hSkin.name} ({hSkin.auraName})
                            </div>
                          </div>
                        </div>
                        <ChevronRight
                          className={`w-5 h-5 ${isSelected ? 'text-indigo-400' : 'text-slate-600'}`}
                        />
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Selected Hero Details Column */}
            {hero && activeSkin && (
              <div className="md:col-span-7 space-y-4">
                <div
                  className={`p-4 rounded-xl bg-gradient-to-br ${activeSkin.stageGradientClass} border border-slate-700 space-y-4 transition-all duration-300`}
                >
                  <div className="flex items-start justify-between border-b border-slate-800/80 pb-4 gap-3 flex-wrap">
                    <div className="flex items-center gap-4">
                      {/* Dynamic Hero Portrait + Particle Aura Stage */}
                      <div
                        data-testid="hero-aura-stage"
                        data-skin-id={activeSkin.id}
                        data-aura-type={activeSkin.auraType}
                        className={`relative w-20 h-20 rounded-2xl bg-slate-950/90 border-2 ${activeSkin.ringBorderClass} shadow-lg flex items-center justify-center overflow-hidden shrink-0`}
                      >
                        {/* Animated Concentric Particle Aura Rings */}
                        <div
                          className={`absolute inset-1 rounded-xl border ${activeSkin.ringBorderClass} opacity-60`}
                        />
                        <div
                          className={`absolute inset-2.5 rounded-full border border-dashed ${activeSkin.ringBorderClass} opacity-45 animate-spin`}
                        />

                        {/* Dynamic Particle Aura Emitter Motes */}
                        <div
                          className="absolute inset-0 pointer-events-none"
                          data-testid="hero-aura-particles-container"
                        >
                          {auraParticles.map((p, idx) => {
                            const posClasses = [
                              'top-0.5 left-1.5',
                              'top-0.5 right-1.5',
                              'bottom-0.5 left-1.5',
                              'bottom-0.5 right-1.5',
                              'top-1/2 left-0.5 -translate-y-1/2',
                              'top-1/2 right-0.5 -translate-y-1/2',
                              'top-0.5 left-1/2 -translate-x-1/2',
                              'bottom-0.5 left-1/2 -translate-x-1/2',
                              'top-2 left-2',
                              'bottom-2 right-2',
                            ];
                            return (
                              <span
                                key={p.id}
                                data-testid="hero-aura-particle"
                                className={`absolute text-[11px] animate-bounce select-none ${
                                  posClasses[idx % posClasses.length]
                                }`}
                              >
                                {p.symbol}
                              </span>
                            );
                          })}
                        </div>

                        {/* Dynamically Swapped Hero Icon */}
                        <span
                          data-testid="selected-hero-avatar-icon"
                          className="relative z-10 text-4xl drop-shadow-md transition-transform duration-200 scale-105"
                        >
                          {hero.avatarIcon}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-xl font-bold font-cinzel text-white flex items-center gap-2 flex-wrap">
                          <span>{hero.name}</span>
                          <span
                            className={`text-xs uppercase font-mono px-2 py-0.5 rounded border ${getRarityBadge(
                              hero.rarity
                            )}`}
                          >
                            {hero.rarity}
                          </span>
                        </h3>
                        <div className="text-xs text-indigo-300 font-medium">{hero.title}</div>
                        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                          <div className="flex items-center gap-0.5 text-amber-400">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3.5 h-3.5 ${
                                  i < hero.star ? 'fill-amber-400' : 'text-slate-600'
                                }`}
                              />
                            ))}
                          </div>
                          <span
                            data-testid="active-hero-aura-name"
                            className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${activeSkin.badgeClass}`}
                          >
                            {activeSkin.particleSymbols[0]} {activeSkin.auraName}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-xs text-slate-400">Total Hero Might</div>
                      <div className="text-lg font-bold font-mono text-amber-300">
                        {formatBigInt(hero.power)}
                      </div>
                      <div
                        className="text-[11px] font-mono text-slate-300 mt-0.5"
                        data-testid="active-hero-skin-name"
                      >
                        {activeSkin.name}
                      </div>
                    </div>
                  </div>

                  {/* Visual Customization Section: Aesthetic Skins & Particle Auras */}
                  <div
                    className="p-3.5 rounded-xl bg-slate-950/80 border border-indigo-500/30 space-y-2.5"
                    data-testid="hero-skin-customization-section"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="text-xs font-bold text-indigo-200 uppercase tracking-wider flex items-center gap-1.5">
                        <Palette className="w-4 h-4 text-amber-400" />
                        <span>Visual Customization · Aesthetic Skins &amp; Particle Auras</span>
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">
                        {activeSkin.auraDescription}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                      {availableSkins.map((skin) => {
                        const isEquipped = activeSkin.id === skin.id;
                        return (
                          <button
                            key={skin.id}
                            type="button"
                            data-testid={`hero-skin-btn-${skin.id}`}
                            aria-pressed={isEquipped}
                            onClick={() => handleSkinSelect(skin.id)}
                            className={`relative p-2.5 rounded-xl border text-left flex flex-col justify-between gap-1.5 transition-all cursor-pointer ${
                              isEquipped
                                ? `${skin.badgeClass} ring-2 ring-amber-400/50 shadow-md`
                                : 'bg-slate-900/90 border-slate-800 hover:border-slate-600 text-slate-300'
                            }`}
                          >
                            <div className="flex items-center justify-between w-full">
                              <span className="text-2xl">{skin.resolvedIcon}</span>
                              <span className="text-xs font-mono">
                                {skin.particleSymbols.slice(0, 2).join('')}
                              </span>
                            </div>
                            <div>
                              <div className="text-[11px] font-bold text-white leading-tight">
                                {skin.name}
                              </div>
                              <div className="text-[9px] font-mono text-slate-400 truncate mt-0.5">
                                {skin.auraName}
                              </div>
                            </div>
                            <div className="flex items-center justify-between pt-1 border-t border-slate-800/80 text-[9px] font-mono font-bold">
                              {isEquipped ? (
                                <span className="text-amber-300 flex items-center gap-0.5">
                                  <Check className="w-3 h-3" /> EQUIPPED
                                </span>
                              ) : (
                                <span className="text-slate-400">EQUIP SKIN</span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Troop Specialty & Stat Bonuses */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-slate-400">
                      Army Leadership Multipliers
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-700 text-center">
                        <div className="text-[11px] text-rose-400 font-semibold">Troop ATK</div>
                        <div className="text-base font-bold font-mono text-white">
                          +{hero.statBonus.attackBonusPct}%
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-700 text-center">
                        <div className="text-[11px] text-blue-400 font-semibold">Troop DEF</div>
                        <div className="text-base font-bold font-mono text-white">
                          +{hero.statBonus.defenseBonusPct}%
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-700 text-center">
                        <div className="text-[11px] text-emerald-400 font-semibold">Troop HP</div>
                        <div className="text-base font-bold font-mono text-white">
                          +{hero.statBonus.hpBonusPct}%
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-700 text-center">
                        <div className="text-[11px] text-purple-400 font-semibold">Rally Cap</div>
                        <div className="text-base font-bold font-mono text-white">
                          +{hero.statBonus.rallyBonusPct}%
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Unique Ultimate Skill */}
                  <div className="p-3 rounded-lg bg-indigo-950/40 border border-indigo-500/30">
                    <div className="text-xs font-bold text-indigo-300 flex items-center gap-1.5 mb-1">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      Ultimate Skill: {hero.skillName}
                    </div>
                    <div className="text-xs text-slate-300 leading-relaxed">{hero.skillDesc}</div>
                  </div>
                </div>

                {/* Level Up & Star Ascension Actions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs text-slate-400">Level Up Cost</div>
                      <div className="text-sm font-mono tabular-nums font-bold text-white">
                        {formatBigInt(levelCost)} EXP
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                        Owned: {formatBigInt(playerExp)}
                      </div>
                    </div>
                    <button
                      onClick={handleLevelUp}
                      disabled={!canLevelUp}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 ${
                        canLevelUp
                          ? 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-lg shadow-indigo-600/30 active:scale-95 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Swords className="w-3.5 h-3.5" />
                      Lv.{hero.level + 1}
                    </button>
                  </div>

                  {onAscendHero && (
                    <div className="p-3.5 rounded-xl bg-slate-800/60 border border-amber-500/30 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs text-amber-300">Star Ascension (1★→5★)</div>
                        <div className="text-sm font-mono tabular-nums font-bold text-white">
                          {isMaxStar
                            ? 'Max 5★ Reached'
                            : `${formatBigInt(ascendCost)}💎 (+35% Might)`}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                          Current: {hero.star}★ / {HERO_MAX_STAR_RANK}★
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid="hero-ascend-star-btn"
                        onClick={handleAscend}
                        disabled={!canAscend}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 ${
                          canAscend
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/25 active:scale-95 cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5" />
                        {isMaxStar ? 'Max ★' : `Ascend ${hero.star + 1}★`}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-6 space-y-5 text-slate-200">
            {/* Primary Avatar Vessel & Cosmetic Clone Avatar Banner */}
            <div className="p-4 rounded-xl bg-slate-950/80 border border-indigo-500/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-mono uppercase tracking-wider text-indigo-300">
                  3. Primary Avatar Vessel (Permanent Progression Identity)
                </div>
                <div className="text-base font-bold text-white mt-0.5">
                  [{avatarVessel.guildTag}] {avatarVessel.commanderName} — Position (
                  {avatarVessel.position.x}m, {avatarVessel.position.y}m, {avatarVessel.position.z}
                  m)
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  Effective ATK:{' '}
                  <span className="text-amber-300 font-mono">
                    {cosmeticProfile.effectiveAttack}
                  </span>{' '}
                  | Visual Look:{' '}
                  <span className="text-cyan-300 font-mono">
                    {cosmeticProfile.effectiveVisualSkinId}
                  </span>{' '}
                  | Cultivation Bonus:{' '}
                  <span className="text-emerald-300 font-mono">
                    +{cosmeticProfile.cultivationSpeedBonusPct}%
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCosmeticCloneEnabled((v) => !v)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  cosmeticCloneEnabled
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
              >
                {cosmeticCloneEnabled
                  ? 'Cosmetic Clone Avatar: EQUIPPED (+12% Cult / +8% ATK)'
                  : 'Equip Cosmetic Clone Avatar'}
              </button>
            </div>

            {/* Key Differences Matrix */}
            <div className="rounded-xl border border-slate-800 overflow-hidden bg-slate-950/60">
              <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 text-xs font-bold text-indigo-200">
                Key Differences at a Glance: Clone vs. Shadow vs. Avatar
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900/70 text-slate-400 uppercase font-mono text-[10px]">
                    <tr>
                      <th className="p-2.5">Feature</th>
                      <th className="p-2.5 text-cyan-300">Clone (Cyan #38bdf8)</th>
                      <th className="p-2.5 text-purple-300">Shadow (Smoky #7c3aed)</th>
                      <th className="p-2.5 text-amber-300">Avatar (Full PBR 1.0)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {AVATAR_CLONE_SHADOW_COMPARISON_MATRIX.map((row) => (
                      <tr key={row.feature} className="hover:bg-slate-900/40">
                        <td className="p-2.5 font-bold text-white">{row.feature}</td>
                        <td className="p-2.5 text-slate-300">{row.clone}</td>
                        <td className="p-2.5 text-slate-300">{row.shadow}</td>
                        <td className="p-2.5 text-slate-300">{row.avatar}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 1. Clones & 2. Shadows Spawners */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Clones Column */}
              <div className="p-4 rounded-xl bg-slate-950/70 border border-cyan-500/30 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                    <Users className="w-4 h-4" />
                    1. Clones (Max {MMORPG_DUPLICATION_LIMITS.MAX_ACTIVE_CLONES_PER_AVATAR} Active)
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    Active: {activeClones.length}/
                    {MMORPG_DUPLICATION_LIMITS.MAX_ACTIVE_CLONES_PER_AVATAR}
                  </span>
                </div>
                <div className="space-y-2">
                  {CLONE_SUBTYPE_CATALOG.map((spec) => (
                    <div
                      key={spec.id}
                      className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="text-xs font-bold text-white">{spec.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {spec.classification} • PvE {Math.round(spec.pveDamageRatio * 100)}% / PvP{' '}
                          {Math.round(spec.pvpDamageRatio * 100)}% DMG
                        </div>
                      </div>
                      {spec.id !== 'cosmetic_clone_avatar' && (
                        <button
                          type="button"
                          onClick={() => {
                            if (spec.id === 'cosmetic_clone_avatar') return;
                            const res = spawnAvatarClone(avatarVessel, activeClones, spec.id, {
                              x: (activeClones.length + 1) * 2.5,
                              y: 0,
                              z: 2.0,
                            });
                            setActiveClones(res.nextClones);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-cyan-600/30 hover:bg-cyan-600/50 border border-cyan-400/50 text-cyan-200 text-[11px] font-bold cursor-pointer shrink-0"
                        >
                          Spawn Clone
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Shadows Column */}
              <div className="p-4 rounded-xl bg-slate-950/70 border border-purple-500/30 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
                    <Ghost className="w-4 h-4" />
                    2. Shadows (Max {MMORPG_DUPLICATION_LIMITS.MAX_ACTIVE_SHADOWS_PER_AVATAR}{' '}
                    Active)
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    Active: {activeShadows.length}/
                    {MMORPG_DUPLICATION_LIMITS.MAX_ACTIVE_SHADOWS_PER_AVATAR}
                  </span>
                </div>
                <div className="space-y-2">
                  {SHADOW_SUBTYPE_CATALOG.map((spec) => (
                    <div
                      key={spec.id}
                      className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="text-xs font-bold text-white">{spec.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {spec.classification} • PvE {Math.round(spec.pveDamageRatio * 100)}% DMG
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const res = spawnAvatarShadow(avatarVessel, activeShadows, spec.id, {
                            x: -4.0 * (activeShadows.length + 1),
                            y: 0,
                            z: -3.5,
                          });
                          setActiveShadows(res.nextShadows);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-purple-600/30 hover:bg-purple-600/50 border border-purple-400/50 text-purple-200 text-[11px] font-bold cursor-pointer shrink-0"
                      >
                        Spawn Shadow
                      </button>
                    </div>
                  ))}
                </div>
                {activeShadows.some((s) => s.supportsTeleportSwap) && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = activeShadows.find((s) => s.supportsTeleportSwap);
                      if (!target) return;
                      const swapped = executeShadowSwapTeleport(
                        avatarVessel,
                        activeShadows,
                        target.instanceId
                      );
                      if (swapped.swapped) {
                        setAvatarVessel(swapped.nextAvatar);
                        setActiveShadows(swapped.nextShadows);
                      }
                    }}
                    className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Execute Shadow Swap Teleport with Active Shadow Marker
                  </button>
                )}
              </div>
            </div>

            {/* MMORPG Raid Network & Visual Clutter Telemetry */}
            <div className="p-4 rounded-xl bg-slate-950/90 border border-emerald-500/30 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <Activity className="w-4 h-4" />
                  MMORPG 50-Player Raid Network &amp; Visual Clutter Guardrails (20Hz Server Tick)
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <label className="text-slate-400">
                    Players:{' '}
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={raidPlayerCount}
                      onChange={(e) => setRaidPlayerCount(Number(e.target.value) || 50)}
                      className="w-14 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-white font-mono"
                    />
                  </label>
                  <label className="text-slate-400">
                    Clones/Player:{' '}
                    <input
                      type="number"
                      min={0}
                      max={3}
                      value={raidClonesPerPlayer}
                      onChange={(e) => setRaidClonesPerPlayer(Number(e.target.value) || 0)}
                      className="w-12 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-white font-mono"
                    />
                  </label>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Total Tracked Entities</div>
                  <div className="text-sm font-mono font-bold text-white">
                    {raidTelemetry.totalTrackedEntities} ({raidTelemetry.totalAvatars}A +{' '}
                    {raidTelemetry.totalClones}C)
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Delta Packet Size / Tick</div>
                  <div className="text-sm font-mono font-bold text-cyan-300">
                    {raidTelemetry.compressedBytesPerTick} B (-{raidTelemetry.bandwidthReductionPct}
                    %)
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                  <div className="text-[10px] text-slate-400">20Hz Tick CPU Time</div>
                  <div className="text-sm font-mono font-bold text-emerald-300">
                    {raidTelemetry.estimatedServerTickCpuMs} ms / 50 ms
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Silhouette Separation</div>
                  <div className="text-xs font-mono font-bold text-purple-300 flex items-center justify-center gap-1 mt-0.5">
                    <ShieldAlert className="w-3.5 h-3.5" /> Cyan 0.58 / Violet 0.45
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
