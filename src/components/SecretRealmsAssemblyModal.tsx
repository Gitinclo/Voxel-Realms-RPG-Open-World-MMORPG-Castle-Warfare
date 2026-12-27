/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Compass,
  Gavel,
  RefreshCw,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  AUCTION_PRICE_BOUNDS_BY_RARITY,
  type AssemblyContributionResource,
  type AuctionCurrency,
  type AuctionHouseListing,
  type AuctionItemCategory,
  type AuctionItemRarity,
  type SecretRealmDelveOutcome,
  type SecretRealmId,
} from '../game/secretRealmsAuctionSystem';
import type {
  ImmortalAssemblySnapshotPayload,
  SecretRealmsSnapshotPayload,
} from '../lib/apiClient';

export type SecretRealmsAssemblyTab = 'realms' | 'auction' | 'assembly';

interface SecretRealmsAssemblyModalProps {
  initialTab?: SecretRealmsAssemblyTab;
  initialRealmId?: SecretRealmId;
  secretRealmsState: SecretRealmsSnapshotPayload;
  auctionListings: AuctionHouseListing[];
  assemblyState: ImmortalAssemblySnapshotPayload;
  allianceTag: string;
  availableTroopsWire: string;
  busy: boolean;
  onRefresh: () => void;
  onLaunchDelve: (realmId: SecretRealmId) => Promise<SecretRealmDelveOutcome | null>;
  onCreateListing: (params: {
    vaultItemId?: string;
    itemName?: string;
    category?: AuctionItemCategory;
    rarity?: AuctionItemRarity;
    inscribedEffect?: string;
    currency: AuctionCurrency;
    priceWire: string;
  }) => Promise<boolean>;
  onBuyoutListing: (listingId: string) => Promise<boolean>;
  onContributeAssembly: (params: {
    resource: AssemblyContributionResource;
    amountWire: string;
  }) => Promise<boolean>;
  onClose: () => void;
}

const RARITY_BADGE_CLASSES: Record<AuctionItemRarity, string> = {
  rare: 'bg-sky-950/90 border-sky-500/50 text-sky-200',
  epic: 'bg-purple-950/90 border-purple-500/50 text-purple-200',
  legendary: 'bg-amber-950/90 border-amber-500/60 text-amber-200',
  mythic: 'bg-rose-950/90 border-rose-500/60 text-rose-200',
};

export const SecretRealmsAssemblyModal: React.FC<SecretRealmsAssemblyModalProps> = ({
  initialTab = 'realms',
  initialRealmId,
  secretRealmsState,
  auctionListings,
  assemblyState,
  allianceTag,
  availableTroopsWire,
  busy,
  onRefresh,
  onLaunchDelve,
  onCreateListing,
  onBuyoutListing,
  onContributeAssembly,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<SecretRealmsAssemblyTab>(initialTab);
  const [selectedRealmId, setSelectedRealmId] = useState<SecretRealmId>(
    initialRealmId ?? secretRealmsState.realms[0]?.id ?? 'realm-jade-abyss'
  );
  const [lastDelve, setLastDelve] = useState<SecretRealmDelveOutcome | null>(
    secretRealmsState.recentDelves[0] ?? null
  );

  // Auction filters & listing draft state
  const [categoryFilter, setCategoryFilter] = useState<'all' | AuctionItemCategory>('all');
  const [draftVaultItemId, setDraftVaultItemId] = useState<string>('');
  const [draftItemName, setDraftItemName] = useState<string>('Inscribed Scroll: Azure Thunder Arc');
  const [draftCategory, setDraftCategory] = useState<AuctionItemCategory>('inscribed_scroll');
  const [draftRarity, setDraftRarity] = useState<AuctionItemRarity>('epic');
  const [draftEffect, setDraftEffect] = useState<string>(
    '+16% Siege Aura Penetration & +6% Qi Recovery'
  );
  const [draftCurrency, setDraftCurrency] = useState<AuctionCurrency>('copper');
  const [draftPrice, setDraftPrice] = useState<string>('5000');

  // Immortal Assembly pledge state
  const [pledgeResource, setPledgeResource] =
    useState<AssemblyContributionResource>('spiritStones');
  const [pledgeAmount, setPledgeAmount] = useState<string>('100');

  const selectedRealm = useMemo(
    () =>
      secretRealmsState.realms.find((r) => r.id === selectedRealmId) ?? secretRealmsState.realms[0],
    [secretRealmsState.realms, selectedRealmId]
  );

  const filteredListings = useMemo(
    () =>
      auctionListings.filter(
        (l) => l.status === 'ACTIVE' && (categoryFilter === 'all' || l.category === categoryFilter)
      ),
    [auctionListings, categoryFilter]
  );

  const selectedVaultItem = useMemo(
    () => secretRealmsState.vaultItems.find((v) => v.itemId === draftVaultItemId) ?? null,
    [secretRealmsState.vaultItems, draftVaultItemId]
  );

  const activeBounds = AUCTION_PRICE_BOUNDS_BY_RARITY[selectedVaultItem?.rarity ?? draftRarity];
  const parsedDraftPrice = /^\d+$/.test(draftPrice.trim()) ? BigInt(draftPrice.trim()) : 0n;
  const previewLevy = (parsedDraftPrice * 500n) / 10_000n;
  const previewNet = parsedDraftPrice > previewLevy ? parsedDraftPrice - previewLevy : 0n;

  const maxMilestonePts =
    assemblyState.milestones[assemblyState.milestones.length - 1]?.requiredPoints ?? 400_000;
  const globalProgressPct = Math.min(
    100,
    Math.round((assemblyState.globalTributePoints / Math.max(1, maxMilestonePts)) * 100)
  );

  const handleDelveClick = async () => {
    if (!selectedRealm) return;
    const result = await onLaunchDelve(selectedRealm.id);
    if (result) {
      setLastDelve(result);
    }
  };

  const handleCreateListingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onCreateListing(
      selectedVaultItem
        ? {
            vaultItemId: selectedVaultItem.itemId,
            currency: draftCurrency,
            priceWire: draftPrice.trim(),
          }
        : {
            itemName: draftItemName.trim(),
            category: draftCategory,
            rarity: draftRarity,
            inscribedEffect: draftEffect.trim(),
            currency: draftCurrency,
            priceWire: draftPrice.trim(),
          }
    );
    if (ok && selectedVaultItem) {
      setDraftVaultItemId('');
    }
  };

  return (
    <div
      data-testid="secret-realms-assembly-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85"
    >
      <div className="relative w-full max-w-5xl max-h-[92vh] bg-slate-950 border border-emerald-500/40 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base sm:text-xl font-cinzel font-bold text-amber-200 truncate">
              Secret Realms, Auction House &amp; Immortal Assembly
            </h2>
            <p className="text-xs text-slate-400 truncate">
              Authoritative Dao Relic delves, 5% escrow scroll market &amp; cross-server world
              tribute
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              disabled={busy}
              aria-label="Refresh server state"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              data-testid="close-secret-realms-modal"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-6 py-2.5 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="sra-tab-realms"
            onClick={() => setActiveTab('realms')}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border cursor-pointer transition-colors ${
              activeTab === 'realms'
                ? 'bg-emerald-950 border-emerald-400/70 text-emerald-200'
                : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            <Compass className="w-4 h-4" />
            Secret Realms
          </button>
          <button
            type="button"
            data-testid="sra-tab-auction"
            onClick={() => setActiveTab('auction')}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border cursor-pointer transition-colors ${
              activeTab === 'auction'
                ? 'bg-amber-950 border-amber-400/70 text-amber-200'
                : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            <Gavel className="w-4 h-4" />
            Auction House
            <span className="font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-amber-300">
              {auctionListings.filter((l) => l.status === 'ACTIVE').length}
            </span>
          </button>
          <button
            type="button"
            data-testid="sra-tab-assembly"
            onClick={() => setActiveTab('assembly')}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border cursor-pointer transition-colors ${
              activeTab === 'assembly'
                ? 'bg-indigo-950 border-indigo-400/70 text-indigo-200'
                : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Immortal Assembly
            <span className="font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-emerald-300">
              +{assemblyState.activeYieldBonusPct}%
            </span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {activeTab === 'realms' && selectedRealm && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Realm Selector Cards */}
              <div className="space-y-3">
                <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
                  Obelisk Pocket Realms
                </div>
                {secretRealmsState.realms.map((realm) => {
                  const selected = realm.id === selectedRealm.id;
                  return (
                    <button
                      key={realm.id}
                      type="button"
                      onClick={() => setSelectedRealmId(realm.id)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-emerald-950/60 border-emerald-400/70'
                          : 'bg-slate-900 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-white">{realm.name}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-emerald-300 border border-slate-700">
                          {realm.tierLabel}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-slate-400">
                        Guardian: <span className="text-slate-200">{realm.bossName}</span>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
                        <span>Sector {realm.sector}</span>
                        <span>Power {realm.baseDifficultyPower.toLocaleString()}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active Delve Control & Outcome */}
              <div className="lg:col-span-2 space-y-4">
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-cinzel font-bold text-emerald-200">
                        {selectedRealm.name}
                      </h3>
                      <p className="text-xs text-slate-400">
                        5 deterministic seeded floors · Favored Weather:{' '}
                        <span className="uppercase text-cyan-300 font-mono">
                          {selectedRealm.favoredWeather}
                        </span>{' '}
                        · Garrison Ready:{' '}
                        <span className="font-mono tabular-nums text-amber-300">
                          {BigInt(availableTroopsWire).toLocaleString()}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="launch-secret-realm-delve-btn"
                      disabled={busy}
                      onClick={handleDelveClick}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors shrink-0"
                    >
                      <Compass className="w-4 h-4" />
                      {busy ? 'Delving...' : 'Enter 5-Floor Delve'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                    {selectedRealm.floors.map((floorName, idx) => {
                      const matched =
                        lastDelve && lastDelve.realmId === selectedRealm.id
                          ? lastDelve.floorBreakdown[idx]
                          : null;
                      return (
                        <div
                          key={floorName}
                          className={`p-2.5 rounded-lg border text-xs ${
                            matched
                              ? matched.cleared
                                ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-100'
                                : 'bg-rose-950/50 border-rose-500/50 text-rose-200'
                              : 'bg-slate-950 border-slate-800 text-slate-300'
                          }`}
                        >
                          <div className="font-mono text-[10px] text-slate-400">
                            Floor {idx + 1}
                          </div>
                          <div className="font-semibold leading-snug mt-0.5">{floorName}</div>
                          {matched && (
                            <div className="mt-1 text-[10px] font-mono text-amber-300 truncate">
                              {matched.hazardLabel}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {lastDelve && (
                    <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-bold text-white">
                          {lastDelve.victory ? 'Sanctum Cleared' : 'Expedition Halted'}
                        </span>{' '}
                        <span className="font-mono text-slate-400">
                          (Seed #{lastDelve.seedHex} · {lastDelve.floorsCleared}/
                          {lastDelve.totalFloors} floors)
                        </span>
                      </div>
                      <div className="font-mono tabular-nums text-emerald-300">
                        +{Number(lastDelve.rewardSpiritStonesWire).toLocaleString()} Spirit Stones ·
                        +{Number(lastDelve.rewardCopperWire).toLocaleString()} Copper · +
                        {lastDelve.rewardDiamondsWire} Diamonds
                      </div>
                      {lastDelve.relicDropped && (
                        <div className="w-full text-amber-300 font-semibold">
                          Dao Relic Acquired: {lastDelve.relicDropped.name} (
                          {lastDelve.relicDropped.inscribedEffect})
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Commander Dao Relic & Scroll Vault */}
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-mono uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                      <ScrollText className="w-4 h-4" />
                      Commander Dao Relic &amp; Scroll Vault ({secretRealmsState.vaultItems.length})
                    </h4>
                    <span className="text-[11px] text-slate-400">
                      List earned relics in the Auction House tab
                    </span>
                  </div>
                  {secretRealmsState.vaultItems.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Clear at least 3 floors of a Secret Realm to recover Dao Relics and Inscribed
                      Skill Scrolls.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {secretRealmsState.vaultItems.slice(0, 6).map((item) => (
                        <div
                          key={item.itemId}
                          className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex flex-col justify-between gap-2"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-white truncate">
                                {item.name}
                              </span>
                              <span
                                className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border ${RARITY_BADGE_CLASSES[item.rarity]}`}
                              >
                                {item.rarity}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-1">
                              {item.inscribedEffect}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setDraftVaultItemId(item.itemId);
                              setDraftPrice(
                                AUCTION_PRICE_BOUNDS_BY_RARITY[item.rarity].minPrice.toString()
                              );
                              setActiveTab('auction');
                            }}
                            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-amber-950/80 hover:bg-amber-900 border border-amber-500/50 text-amber-200 text-[11px] font-bold cursor-pointer transition-colors"
                          >
                            List on Auction House
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'auction' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Live Order Book */}
              <div className="lg:col-span-2 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        ['all', 'All Items'],
                        ['inscribed_scroll', 'Inscribed Scrolls'],
                        ['dao_relic', 'Dao Relics'],
                        ['alchemy_pill', 'Alchemy Pills'],
                      ] as const
                    ).map(([cat, label]) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                          categoryFilter === cat
                            ? 'bg-amber-950 border-amber-400/70 text-amber-200'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">
                    Escrow Levy: 5% · Anti-Wash Guard Active
                  </span>
                </div>

                {filteredListings.length === 0 ? (
                  <div className="p-6 rounded-xl bg-slate-900 border border-slate-800 text-center text-xs text-slate-400">
                    No active listings in this category. Create a new Inscribed Scroll or Dao Relic
                    listing on the right.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {filteredListings.map((listing) => (
                      <div
                        key={listing.listingId}
                        className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-white">{listing.itemName}</span>
                            <span
                              className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border ${RARITY_BADGE_CLASSES[listing.rarity]}`}
                            >
                              {listing.rarity}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">
                              PWR {listing.powerRating.toLocaleString()}
                            </span>
                          </div>
                          <p className="text-xs text-slate-300">{listing.inscribedEffect}</p>
                          <div className="text-[11px] text-slate-400">
                            Seller: <span className="text-slate-200">{listing.sellerName}</span> [
                            {listing.sellerAllianceTag}]
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                          <div className="text-right">
                            <div className="font-mono font-bold tabular-nums text-sm text-amber-300">
                              {Number(listing.priceWire).toLocaleString()}{' '}
                              {listing.currency === 'spiritStones' ? 'Spirit Stones' : 'Copper'}
                            </div>
                            <div className="text-[10px] font-mono tabular-nums text-slate-500">
                              Levy: {Number(listing.escrowLevyWire).toLocaleString()}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void onBuyoutListing(listing.listingId)}
                            className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs cursor-pointer transition-colors"
                          >
                            Instant Buyout
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Create Listing Form */}
              <form
                onSubmit={handleCreateListingSubmit}
                className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3 h-fit"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-amber-200 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    Create Escrow Listing
                  </h3>
                  <span className="text-[10px] font-mono text-slate-400">[{allianceTag}]</span>
                </div>

                {secretRealmsState.vaultItems.length > 0 && (
                  <label className="block space-y-1 text-xs">
                    <span className="text-slate-400">Source Item</span>
                    <select
                      value={draftVaultItemId}
                      onChange={(e) => setDraftVaultItemId(e.target.value)}
                      className="w-full min-h-[40px] rounded-lg bg-slate-950 border border-slate-700 px-2.5 text-xs text-white"
                    >
                      <option value="">Inscribe Custom Scroll / Pill</option>
                      {secretRealmsState.vaultItems.map((v) => (
                        <option key={v.itemId} value={v.itemId}>
                          Vault: {v.name} ({v.rarity})
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {!selectedVaultItem && (
                  <>
                    <label className="block space-y-1 text-xs">
                      <span className="text-slate-400">Item Name</span>
                      <input
                        type="text"
                        value={draftItemName}
                        onChange={(e) => setDraftItemName(e.target.value)}
                        maxLength={64}
                        required
                        className="w-full min-h-[40px] rounded-lg bg-slate-950 border border-slate-700 px-2.5 text-xs text-white"
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block space-y-1 text-xs">
                        <span className="text-slate-400">Category</span>
                        <select
                          value={draftCategory}
                          onChange={(e) => setDraftCategory(e.target.value as AuctionItemCategory)}
                          className="w-full min-h-[40px] rounded-lg bg-slate-950 border border-slate-700 px-2 text-xs text-white"
                        >
                          <option value="inscribed_scroll">Inscribed Scroll</option>
                          <option value="dao_relic">Dao Relic</option>
                          <option value="alchemy_pill">Alchemy Pill</option>
                        </select>
                      </label>
                      <label className="block space-y-1 text-xs">
                        <span className="text-slate-400">Rarity</span>
                        <select
                          value={draftRarity}
                          onChange={(e) => setDraftRarity(e.target.value as AuctionItemRarity)}
                          className="w-full min-h-[40px] rounded-lg bg-slate-950 border border-slate-700 px-2 text-xs text-white"
                        >
                          <option value="rare">Rare</option>
                          <option value="epic">Epic</option>
                          <option value="legendary">Legendary</option>
                          <option value="mythic">Mythic</option>
                        </select>
                      </label>
                    </div>
                    <label className="block space-y-1 text-xs">
                      <span className="text-slate-400">Inscribed Effect</span>
                      <input
                        type="text"
                        value={draftEffect}
                        onChange={(e) => setDraftEffect(e.target.value)}
                        maxLength={96}
                        className="w-full min-h-[40px] rounded-lg bg-slate-950 border border-slate-700 px-2.5 text-xs text-white"
                      />
                    </label>
                  </>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <label className="block space-y-1 text-xs">
                    <span className="text-slate-400">Currency</span>
                    <select
                      value={draftCurrency}
                      onChange={(e) => setDraftCurrency(e.target.value as AuctionCurrency)}
                      className="w-full min-h-[40px] rounded-lg bg-slate-950 border border-slate-700 px-2 text-xs text-white"
                    >
                      <option value="copper">Copper</option>
                      <option value="spiritStones">Spirit Stones</option>
                    </select>
                  </label>
                  <label className="block space-y-1 text-xs">
                    <span className="text-slate-400">Buyout Price</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={draftPrice}
                      onChange={(e) => setDraftPrice(e.target.value.replace(/[^\d]/g, ''))}
                      className="w-full min-h-[40px] rounded-lg bg-slate-950 border border-slate-700 px-2.5 text-xs font-mono tabular-nums text-white"
                    />
                  </label>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-mono tabular-nums space-y-1 text-slate-300">
                  <div>
                    Allowed Range: {activeBounds.minPrice.toLocaleString()} –{' '}
                    {activeBounds.maxPrice.toLocaleString()}
                  </div>
                  <div className="text-amber-300">
                    Escrow Levy (5%): {previewLevy.toLocaleString()} · Net Proceeds:{' '}
                    {previewNet.toLocaleString()}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  data-testid="submit-auction-listing-btn"
                  className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-slate-950 font-bold text-xs cursor-pointer transition-colors"
                >
                  {busy ? 'Submitting...' : 'Post Listing to Escrow'}
                </button>
              </form>
            </div>
          )}

          {activeTab === 'assembly' && (
            <div className="space-y-4">
              {/* Global Event Banner */}
              <div className="p-4 sm:p-5 rounded-xl bg-slate-900 border border-indigo-500/40 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-indigo-300">
                      Cycle {assemblyState.cycleId} · Cross-Server World Event
                    </div>
                    <h3 className="text-lg font-cinzel font-bold text-amber-200 mt-0.5">
                      {assemblyState.eventName}
                    </h3>
                    <p className="text-xs text-slate-300 mt-0.5">{assemblyState.eventSubtitle}</p>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <div className="text-xs font-mono text-slate-400">Global Tribute</div>
                    <div className="text-xl font-mono font-black tabular-nums text-amber-300">
                      {assemblyState.globalTributePoints.toLocaleString()} pts
                    </div>
                    <div className="text-xs font-mono text-emerald-300">
                      Active Realm Yield Bonus: +{assemblyState.activeYieldBonusPct}%
                    </div>
                  </div>
                </div>

                <div className="w-full h-2.5 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-amber-400 transition-all duration-300"
                    style={{ width: `${globalProgressPct}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {assemblyState.milestones.map((m) => (
                    <div
                      key={m.tier}
                      className={`p-3 rounded-lg border text-xs ${
                        m.unlocked
                          ? 'bg-emerald-950/50 border-emerald-500/60 text-emerald-100'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[10px]">
                        <span>Tier {m.tier}</span>
                        <span>+{m.realmYieldBonusPct}% Yield</span>
                      </div>
                      <div className="font-bold mt-1">{m.title}</div>
                      <div className="font-mono tabular-nums text-[10px] mt-1">
                        {m.requiredPoints.toLocaleString()} pts ·{' '}
                        {m.unlocked ? 'UNLOCKED' : 'LOCKED'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Pledge Form + Cross-Realm Standings */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                  <h4 className="text-sm font-bold text-white">Channel Tribute to Spire</h4>
                  <p className="text-xs text-slate-400">
                    Contribute resources through the server-authoritative ledger to unlock realm
                    buffs and earn personal Diamond stipends.
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        ['spiritStones', 'Spirit Stones', '5 pts / unit'],
                        ['steel', 'Steel', '1 pt / 10'],
                        ['copper', 'Copper', '1 pt / 25'],
                      ] as const
                    ).map(([resKey, label, rate]) => (
                      <button
                        key={resKey}
                        type="button"
                        onClick={() => setPledgeResource(resKey)}
                        className={`min-h-[44px] p-2 rounded-xl border text-left cursor-pointer transition-colors ${
                          pledgeResource === resKey
                            ? 'bg-indigo-950 border-indigo-400/70 text-indigo-100'
                            : 'bg-slate-950 border-slate-800 text-slate-300'
                        }`}
                      >
                        <div className="text-xs font-bold">{label}</div>
                        <div className="text-[10px] font-mono text-slate-400">{rate}</div>
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={pledgeAmount}
                      onChange={(e) => setPledgeAmount(e.target.value.replace(/[^\d]/g, ''))}
                      className="flex-1 min-w-[120px] min-h-[44px] rounded-xl bg-slate-950 border border-slate-700 px-3 text-xs font-mono tabular-nums text-white"
                      aria-label="Pledge amount"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      data-testid="submit-assembly-pledge-btn"
                      onClick={() =>
                        void onContributeAssembly({
                          resource: pledgeResource,
                          amountWire: pledgeAmount.trim() || '100',
                        })
                      }
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 text-slate-950 font-bold text-xs cursor-pointer transition-colors"
                    >
                      {busy ? 'Channeling...' : 'Pledge Tribute'}
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2.5">
                  <h4 className="text-sm font-bold text-amber-200 flex items-center gap-1.5">
                    <Trophy className="w-4 h-4 text-amber-400" />
                    Top Cross-Realm Contributors
                  </h4>
                  <div className="space-y-1.5">
                    {assemblyState.leaderboard.slice(0, 6).map((entry, idx) => (
                      <div
                        key={entry.commanderId}
                        className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono font-bold text-amber-300 w-5">#{idx + 1}</span>
                          <span className="font-semibold text-white truncate">
                            {entry.commanderName}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            [{entry.allianceTag}]
                          </span>
                        </div>
                        <span className="font-mono font-bold tabular-nums text-emerald-300 shrink-0">
                          {entry.tributePoints.toLocaleString()} pts
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
