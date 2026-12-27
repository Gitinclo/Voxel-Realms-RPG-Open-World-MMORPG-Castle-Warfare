/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Express } from 'express';
import {
  ALLOWED_ASSEMBLY_RESOURCES,
  ALLOWED_AUCTION_CATEGORIES,
  ALLOWED_AUCTION_CURRENCIES,
  ALLOWED_AUCTION_RARITIES,
  ASSEMBLY_PLEDGE_COOLDOWN_MS,
  CANONICAL_SECRET_REALMS,
  IMMORTAL_ASSEMBLY_LANDMARK,
  MAX_AUCTION_LISTINGS,
  MAX_DELVE_HISTORY,
  MAX_SRA_IDEMPOTENCY_KEYS,
  MAX_VAULT_ITEMS_PER_COMMANDER,
  SECRET_REALM_DELVE_COOLDOWN_MS,
  type AssemblyContributionResource,
  type AuctionCurrency,
  type AuctionHouseListing,
  type AuctionItemCategory,
  type AuctionItemRarity,
  type CommanderVaultItem,
  type PersistedSecretRealmAuctionState,
  computeAssemblyMilestones,
  computeAssemblyTributePoints,
  computeAuctionEscrowSettlement,
  createInitialSecretRealmAuctionState,
  getSecretRealmById,
  resolveSecretRealmDelve,
  sortAssemblyContributors,
  validateAuctionPriceForRarity,
} from '../../game/secretRealmsAuctionSystem';
import { parseNonNegativeBigIntWire, sanitizeAllianceTag } from '../../game/guildWarSystem';
import { SiegeNetOpcode } from '../../game/siegeNetProtocol';
import {
  type CommanderEconomyAccount,
  type EconomyLedgerEntry,
  type LedgerResourceKey,
  type LedgerTxReason,
  applyAuthoritativeEconomyTransaction,
} from '../../game/economyLedger';
import { createAuditEntry } from '../../game/serverAuth';
import type { WeatherType } from '../../game/weather';
import type { ServerContext } from '../types';

const ALLOWED_WEATHERS: readonly WeatherType[] = ['clear', 'rain', 'snow', 'storm'];
const MAX_TROOPS_DELVE_COMMIT = 100_000_000n;
const MAX_ASSEMBLY_PLEDGE_AMOUNT = 10_000_000n;

function ensureSecretRealmAuctionState(ctx: ServerContext): PersistedSecretRealmAuctionState {
  if (
    !ctx.store.secretRealmAuctionState ||
    !Array.isArray(ctx.store.secretRealmAuctionState.auctionListings)
  ) {
    ctx.store.secretRealmAuctionState = createInitialSecretRealmAuctionState();
  }
  if (!Array.isArray(ctx.store.secretRealmAuctionState.processedIdempotencyKeys)) {
    ctx.store.secretRealmAuctionState.processedIdempotencyKeys = [];
  }
  if (!ctx.store.secretRealmAuctionState.vaultByCommander) {
    ctx.store.secretRealmAuctionState.vaultByCommander = {};
  }
  return ctx.store.secretRealmAuctionState;
}

function rememberSraIdempotencyKey(state: PersistedSecretRealmAuctionState, key: string): void {
  state.processedIdempotencyKeys = [
    key,
    ...state.processedIdempotencyKeys.filter((k) => k !== key),
  ].slice(0, MAX_SRA_IDEMPOTENCY_KEYS);
}

function creditAuthoritativeRewards(
  account: CommanderEconomyAccount,
  idempotencyPrefix: string,
  reason: LedgerTxReason,
  isPrivilegedStaff: boolean,
  credits: ReadonlyArray<{ resource: LedgerResourceKey; amount: bigint }>
): {
  ok: true;
  replayed: boolean;
  account: CommanderEconomyAccount;
  newEntries: EconomyLedgerEntry[];
  result: Record<LedgerResourceKey, string>;
} {
  const prevLen = account.ledger.length;
  let current = account;
  for (const item of credits) {
    if (item.amount <= 0n) continue;
    const tx = applyAuthoritativeEconomyTransaction(current, {
      idempotencyKey: `${idempotencyPrefix}_${item.resource}`,
      resource: item.resource,
      direction: 'credit',
      amountWire: item.amount.toString(),
      reason,
      isPrivilegedStaff,
      serverAuthorizedCredit: true,
    });
    if (tx.ok) {
      current = tx.account;
    }
  }
  return {
    ok: true,
    replayed: false,
    account: current,
    newEntries: current.ledger.slice(prevLen),
    result: current.balances,
  };
}

function sanitizeDisplayText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

function buildSecretRealmsSnapshot(state: PersistedSecretRealmAuctionState, commanderId?: string) {
  return {
    realms: CANONICAL_SECRET_REALMS,
    recentDelves: state.recentDelves,
    vaultItems: commanderId ? (state.vaultByCommander[commanderId] ?? []) : [],
    updatedAtIso: state.updatedAtIso,
  };
}

function buildAssemblySnapshot(state: PersistedSecretRealmAuctionState) {
  return {
    landmark: IMMORTAL_ASSEMBLY_LANDMARK,
    cycleId: state.assembly.cycleId,
    eventName: state.assembly.eventName,
    eventSubtitle: state.assembly.eventSubtitle,
    globalTributePoints: state.assembly.globalTributePoints,
    activeYieldBonusPct: state.assembly.activeYieldBonusPct,
    milestones: state.assembly.milestones,
    leaderboard: sortAssemblyContributors(state.assembly.contributors),
    updatedAtIso: state.assembly.updatedAtIso,
  };
}

export function registerSecretRealmsAuctionRoutes(app: Express, ctx: ServerContext): void {
  // 1. Read-only Procedural Secret Realms catalog, recent delves, and commander Dao Relic vault
  app.get('/api/online/secret-realms/state', (req, res) => {
    const state = ensureSecretRealmAuctionState(ctx);
    const session = ctx.resolveRequestSession(req);
    res.json({
      ok: true,
      activeSector: ctx.store.activeSector,
      secretRealms: buildSecretRealmsSnapshot(state, session?.commanderId),
    });
  });

  // 2. Server-authoritative Procedural Secret Realm 5-floor delve resolver
  app.post('/api/online/secret-realms/delve', async (req, res) => {
    const session = ctx.requireAuthenticatedSession(req, res);
    if (!session) return;
    if (!ctx.requireChargeSafeUnlocked(req, res, session.commanderId)) return;

    const body = (req.body || {}) as {
      idempotencyKey?: unknown;
      realmId?: unknown;
      weather?: unknown;
      allianceTag?: unknown;
      heroAttackBonusPct?: unknown;
      troopsCommitted?: unknown;
      cultivationRealmIndex?: unknown;
    };

    const idempotencyKey =
      typeof body.idempotencyKey === 'string' ? body.idempotencyKey.trim().slice(0, 96) : '';
    if (!idempotencyKey || idempotencyKey.length < 4) {
      res.status(400).json({
        ok: false,
        error: 'idempotencyKey (>= 4 chars) is required for Secret Realm delves.',
      });
      return;
    }

    const realmId = typeof body.realmId === 'string' ? body.realmId.trim() : '';
    const realm = getSecretRealmById(realmId);
    if (!realm) {
      res.status(400).json({
        ok: false,
        error: 'Invalid realmId. Choose a canonical Secret Realm obelisk.',
      });
      return;
    }

    const troopsCommitted = parseNonNegativeBigIntWire(
      body.troopsCommitted,
      MAX_TROOPS_DELVE_COMMIT
    );
    if (troopsCommitted <= 0n) {
      res.status(400).json({
        ok: false,
        error: 'troopsCommitted must be greater than zero to delve into a Secret Realm.',
      });
      return;
    }

    const weather: WeatherType =
      typeof body.weather === 'string' &&
      (ALLOWED_WEATHERS as readonly string[]).includes(body.weather)
        ? (body.weather as WeatherType)
        : 'clear';
    const scopedKey = `delve:${session.commanderId}:${idempotencyKey}`;

    try {
      const outcome = await ctx.withCommanderLock(session.commanderId, async () => {
        const state = ensureSecretRealmAuctionState(ctx);
        if (state.processedIdempotencyKeys.includes(scopedKey)) {
          const existing = state.recentDelves.find(
            (d) => d.commanderId === session.commanderId && d.id === idempotencyKey
          );
          const account = await ctx.economyService.getAccount(session.commanderId);
          return {
            status: 200,
            payload: {
              ok: true,
              replayed: true,
              delve: existing ?? state.recentDelves[0] ?? null,
              balances: account.balances,
              secretRealms: buildSecretRealmsSnapshot(state, session.commanderId),
            },
          };
        }

        const nowMs = Date.now();
        const lastDelveMs = state.lastDelveByCommanderMs[session.commanderId] ?? 0;
        if (lastDelveMs > 0 && nowMs - lastDelveMs < SECRET_REALM_DELVE_COOLDOWN_MS) {
          const remainingSec = Math.ceil(
            (SECRET_REALM_DELVE_COOLDOWN_MS - (nowMs - lastDelveMs)) / 1000
          );
          return {
            status: 429,
            payload: {
              ok: false,
              error: `Secret Realm rift is stabilizing (${remainingSec}s remaining).`,
            },
          };
        }

        const commanderSnapshot = ctx.store.commanders[session.commanderId];
        const cultivationRealmIndex = Math.max(
          0,
          Math.min(
            22,
            typeof body.cultivationRealmIndex === 'number' &&
              Number.isFinite(body.cultivationRealmIndex)
              ? Math.trunc(body.cultivationRealmIndex)
              : (commanderSnapshot?.cultivationRealmIndex ?? 2)
          )
        );
        if (cultivationRealmIndex < realm.minCultivationRealmIndex) {
          return {
            status: 400,
            payload: {
              ok: false,
              error: `${realm.name} requires Cultivation Realm Tier ${realm.minCultivationRealmIndex}+ (${realm.tierLabel}).`,
            },
          };
        }

        const allianceTag = sanitizeAllianceTag(
          body.allianceTag ?? commanderSnapshot?.allianceTag ?? 'SOL'
        );
        const nowIso = new Date(nowMs).toISOString();

        const delve = resolveSecretRealmDelve({
          delveId: idempotencyKey,
          realm,
          cultivationRealmIndex,
          castleLevel: commanderSnapshot?.castleLevel ?? 12,
          heroAttackBonusPct:
            typeof body.heroAttackBonusPct === 'number' && Number.isFinite(body.heroAttackBonusPct)
              ? body.heroAttackBonusPct
              : 50,
          troopsCommitted,
          weather,
          commanderId: session.commanderId,
          commanderName: session.displayName,
          allianceTag,
          nowIso,
        });

        const mutation = await ctx.economyService.mutateAccount({
          commanderId: session.commanderId,
          mutate: (account) =>
            creditAuthoritativeRewards(
              account,
              `secret-delve-${idempotencyKey}`,
              'MONSTER_LOOT',
              session.permissions.canUseGodmodeAndCheats,
              [
                { resource: 'spiritStones', amount: BigInt(delve.rewardSpiritStonesWire) },
                { resource: 'copper', amount: BigInt(delve.rewardCopperWire) },
                { resource: 'diamonds', amount: BigInt(delve.rewardDiamondsWire) },
              ]
            ),
        });

        if (delve.relicDropped) {
          const prevVault = state.vaultByCommander[session.commanderId] ?? [];
          state.vaultByCommander[session.commanderId] = [
            delve.relicDropped,
            ...prevVault.filter((v) => v.itemId !== delve.relicDropped?.itemId),
          ].slice(0, MAX_VAULT_ITEMS_PER_COMMANDER);
        }

        state.recentDelves = [delve, ...state.recentDelves].slice(0, MAX_DELVE_HISTORY);
        state.lastDelveByCommanderMs[session.commanderId] = nowMs;
        state.updatedAtIso = nowIso;
        rememberSraIdempotencyKey(state, scopedKey);

        ctx.persistStoreToDisk(ctx.store);
        ctx.appendAuditEntry(
          createAuditEntry({
            eventType: 'SECRET_REALM_DELVE',
            actorEmail: session.email,
            actorRole: session.role,
            outcome: 'allowed',
            detail: `Secret Realm ${delve.realmName} (seed=${delve.seedHex}, floors=${delve.floorsCleared}/${delve.totalFloors}, relic=${delve.relicDropped?.name ?? 'none'})`,
          })
        );

        const sectorState = ctx.store.sectors[realm.sector];
        ctx.broadcastToSector(realm.sector, {
          opcode: SiegeNetOpcode.S2C_RALLY_STATUS_SYNC,
          serverTick: sectorState?.serverTick ?? 0,
          ackClientSeq: 0,
          sector: realm.sector,
          stateHash: sectorState?.stateHash ?? 0,
          payload: {
            kind: 'SECRET_REALM_DELVE_RESOLVED',
            delve,
            secretRealms: buildSecretRealmsSnapshot(state),
          },
        });

        return {
          status: 200,
          payload: {
            ok: true,
            replayed: false,
            delve,
            balances: mutation.result,
            secretRealms: buildSecretRealmsSnapshot(state, session.commanderId),
          },
        };
      });

      res.status(outcome.status).json(outcome.payload);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to resolve Secret Realm delve.',
      });
    }
  });

  // 3. Read-only Live Player Auction House listings
  app.get('/api/online/auction/listings', (req, res) => {
    const state = ensureSecretRealmAuctionState(ctx);
    const session = ctx.resolveRequestSession(req);
    const categoryFilter =
      typeof req.query.category === 'string' &&
      (ALLOWED_AUCTION_CATEGORIES as readonly string[]).includes(req.query.category)
        ? (req.query.category as AuctionItemCategory)
        : null;
    const activeOnly = req.query.includeSettled !== 'true';
    const listings = state.auctionListings.filter((item) => {
      if (activeOnly && item.status !== 'ACTIVE') return false;
      if (categoryFilter && item.category !== categoryFilter) return false;
      return true;
    });

    res.json({
      ok: true,
      escrowLevyBps: 500,
      listings,
      vaultItems: session ? (state.vaultByCommander[session.commanderId] ?? []) : [],
      updatedAtIso: state.updatedAtIso,
    });
  });

  // 4. Server-authoritative Auction House item listing creation with price-floor guardrails
  app.post('/api/online/auction/list', async (req, res) => {
    const session = ctx.requireAuthenticatedSession(req, res);
    if (!session) return;
    if (!ctx.requireChargeSafeUnlocked(req, res, session.commanderId)) return;

    const body = (req.body || {}) as {
      idempotencyKey?: unknown;
      vaultItemId?: unknown;
      itemName?: unknown;
      category?: unknown;
      rarity?: unknown;
      inscribedEffect?: unknown;
      currency?: unknown;
      priceWire?: unknown;
      allianceTag?: unknown;
    };

    const idempotencyKey =
      typeof body.idempotencyKey === 'string' ? body.idempotencyKey.trim().slice(0, 96) : '';
    if (!idempotencyKey || idempotencyKey.length < 4) {
      res.status(400).json({
        ok: false,
        error: 'idempotencyKey (>= 4 chars) is required to create an auction listing.',
      });
      return;
    }

    const currency: AuctionCurrency | null =
      typeof body.currency === 'string' &&
      (ALLOWED_AUCTION_CURRENCIES as readonly string[]).includes(body.currency)
        ? (body.currency as AuctionCurrency)
        : null;
    if (!currency) {
      res.status(400).json({
        ok: false,
        error: 'currency must be "copper" or "spiritStones".',
      });
      return;
    }

    const price = parseNonNegativeBigIntWire(body.priceWire, 5_000_000n);
    if (price <= 0n) {
      res.status(400).json({
        ok: false,
        error: 'priceWire must be a positive integer string.',
      });
      return;
    }

    const scopedKey = `auction-list:${session.commanderId}:${idempotencyKey}`;

    try {
      const outcome = await ctx.withCommanderLock(session.commanderId, async () => {
        const state = ensureSecretRealmAuctionState(ctx);
        if (state.processedIdempotencyKeys.includes(scopedKey)) {
          const existing = state.auctionListings.find((l) => l.listingId === idempotencyKey);
          return {
            status: 200,
            payload: {
              ok: true,
              replayed: true,
              listing: existing ?? state.auctionListings[0] ?? null,
              listings: state.auctionListings.filter((l) => l.status === 'ACTIVE'),
              vaultItems: state.vaultByCommander[session.commanderId] ?? [],
            },
          };
        }

        const vault = state.vaultByCommander[session.commanderId] ?? [];
        let resolvedItem: CommanderVaultItem | null = null;
        const vaultItemId =
          typeof body.vaultItemId === 'string' ? body.vaultItemId.trim().slice(0, 96) : '';

        if (vaultItemId) {
          const idx = vault.findIndex((v) => v.itemId === vaultItemId);
          if (idx === -1) {
            return {
              status: 404,
              payload: {
                ok: false,
                error: 'Selected Dao Relic or Inscribed Scroll was not found in your vault.',
              },
            };
          }
          resolvedItem = vault[idx];
          state.vaultByCommander[session.commanderId] = vault.filter((_, i) => i !== idx);
        } else {
          const itemName = sanitizeDisplayText(body.itemName, 64);
          const category =
            typeof body.category === 'string' &&
            (ALLOWED_AUCTION_CATEGORIES as readonly string[]).includes(body.category)
              ? (body.category as AuctionItemCategory)
              : null;
          const rarity =
            typeof body.rarity === 'string' &&
            (ALLOWED_AUCTION_RARITIES as readonly string[]).includes(body.rarity)
              ? (body.rarity as AuctionItemRarity)
              : null;
          if (!itemName || itemName.length < 3 || !category || !rarity) {
            return {
              status: 400,
              payload: {
                ok: false,
                error:
                  'Provide either a valid vaultItemId or itemName (>= 3 chars), category, and rarity.',
              },
            };
          }
          const inscribedEffect =
            sanitizeDisplayText(body.inscribedEffect, 96) || 'Inscribed Realm Combat Enhancement';
          const basePowerByRarity: Record<AuctionItemRarity, number> = {
            rare: 1800,
            epic: 3800,
            legendary: 8800,
            mythic: 16500,
          };
          resolvedItem = {
            itemId: `crafted-${idempotencyKey}`,
            name: itemName,
            category,
            rarity,
            inscribedEffect,
            powerRating: basePowerByRarity[rarity],
            acquiredFrom: 'Commander Inscription Desk',
            acquiredAtIso: new Date().toISOString(),
          };
        }

        const boundsCheck = validateAuctionPriceForRarity(resolvedItem.rarity, price);
        if (!boundsCheck.ok) {
          // Restore vault item if validation failed
          if (vaultItemId) {
            state.vaultByCommander[session.commanderId] = vault;
          }
          return {
            status: 400,
            payload: { ok: false, error: boundsCheck.error },
          };
        }

        const settlement = computeAuctionEscrowSettlement({
          grossPrice: price,
          sellerExemptFromLevy: session.isRootOwner,
        });
        const nowIso = new Date().toISOString();
        const commanderSnapshot = ctx.store.commanders[session.commanderId];
        const listing: AuctionHouseListing = {
          listingId: idempotencyKey,
          itemId: resolvedItem.itemId,
          itemName: resolvedItem.name,
          category: resolvedItem.category,
          rarity: resolvedItem.rarity,
          inscribedEffect: resolvedItem.inscribedEffect,
          powerRating: resolvedItem.powerRating,
          currency,
          priceWire: settlement.grossPrice.toString(),
          escrowLevyWire: settlement.escrowLevy.toString(),
          netSellerProceedsWire: settlement.netSellerProceeds.toString(),
          sellerCommanderId: session.commanderId,
          sellerName: session.displayName.slice(0, 64),
          sellerAllianceTag: sanitizeAllianceTag(
            body.allianceTag ?? commanderSnapshot?.allianceTag ?? 'SOL'
          ),
          status: 'ACTIVE',
          createdAtIso: nowIso,
        };

        state.auctionListings = [listing, ...state.auctionListings].slice(0, MAX_AUCTION_LISTINGS);
        state.updatedAtIso = nowIso;
        rememberSraIdempotencyKey(state, scopedKey);

        ctx.persistStoreToDisk(ctx.store);
        ctx.appendAuditEntry(
          createAuditEntry({
            eventType: 'AUCTION_HOUSE_TX',
            actorEmail: session.email,
            actorRole: session.role,
            outcome: 'allowed',
            detail: `Listed ${listing.itemName} (${listing.rarity}) for ${listing.priceWire} ${listing.currency}`,
          })
        );

        const activeListings = state.auctionListings.filter((l) => l.status === 'ACTIVE');
        const sector = ctx.store.activeSector;
        const sectorState = ctx.store.sectors[sector];
        ctx.broadcastToSector(sector, {
          opcode: SiegeNetOpcode.S2C_RALLY_STATUS_SYNC,
          serverTick: sectorState?.serverTick ?? 0,
          ackClientSeq: 0,
          sector,
          stateHash: sectorState?.stateHash ?? 0,
          payload: {
            kind: 'AUCTION_HOUSE_UPDATED',
            action: 'LISTED',
            listing,
            listings: activeListings,
          },
        });

        return {
          status: 200,
          payload: {
            ok: true,
            replayed: false,
            listing,
            listings: activeListings,
            vaultItems: state.vaultByCommander[session.commanderId] ?? [],
          },
        };
      });

      res.status(outcome.status).json(outcome.payload);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to create auction listing.',
      });
    }
  });

  // 5. Server-authoritative atomic Auction House buyout with self-buyout rejection & ACID ledger settlement
  app.post('/api/online/auction/buyout', async (req, res) => {
    const session = ctx.requireAuthenticatedSession(req, res);
    if (!session) return;
    if (!ctx.requireChargeSafeUnlocked(req, res, session.commanderId)) return;

    const body = (req.body || {}) as {
      idempotencyKey?: unknown;
      listingId?: unknown;
    };

    const idempotencyKey =
      typeof body.idempotencyKey === 'string' ? body.idempotencyKey.trim().slice(0, 96) : '';
    if (!idempotencyKey || idempotencyKey.length < 4) {
      res.status(400).json({
        ok: false,
        error: 'idempotencyKey (>= 4 chars) is required for auction buyouts.',
      });
      return;
    }

    const listingId = typeof body.listingId === 'string' ? body.listingId.trim().slice(0, 96) : '';
    if (!listingId) {
      res.status(400).json({
        ok: false,
        error: 'listingId is required for auction buyouts.',
      });
      return;
    }

    const scopedKey = `auction-buy:${session.commanderId}:${idempotencyKey}`;

    try {
      const outcome = await ctx.withCommanderLock(session.commanderId, async () => {
        const state = ensureSecretRealmAuctionState(ctx);
        if (state.processedIdempotencyKeys.includes(scopedKey)) {
          const existing = state.auctionListings.find((l) => l.listingId === listingId);
          const account = await ctx.economyService.getAccount(session.commanderId);
          return {
            status: 200,
            payload: {
              ok: true,
              replayed: true,
              listing: existing ?? null,
              balances: account.balances,
              listings: state.auctionListings.filter((l) => l.status === 'ACTIVE'),
              vaultItems: state.vaultByCommander[session.commanderId] ?? [],
            },
          };
        }

        const listing = state.auctionListings.find((l) => l.listingId === listingId);
        if (!listing) {
          return {
            status: 404,
            payload: { ok: false, error: 'Auction listing not found.' },
          };
        }
        if (listing.status !== 'ACTIVE') {
          return {
            status: 409,
            payload: { ok: false, error: 'Auction listing has already been settled.' },
          };
        }
        if (listing.sellerCommanderId === session.commanderId) {
          return {
            status: 400,
            payload: {
              ok: false,
              error: 'Self-buyout is blocked to prevent wash-trading manipulation.',
            },
          };
        }

        const buyerMutation = await ctx.economyService.mutateAccount<
          | { ok: true; balances: CommanderEconomyAccount['balances'] }
          | { ok: false; status: number; error: string }
        >({
          commanderId: session.commanderId,
          mutate: (account) => {
            const prevLen = account.ledger.length;
            const debitTx = applyAuthoritativeEconomyTransaction(account, {
              idempotencyKey: `auction-buy-debit-${idempotencyKey}`,
              resource: listing.currency,
              direction: 'debit',
              amountWire: listing.priceWire,
              reason: 'MARKET_TRADE',
              isPrivilegedStaff: session.permissions.canUseGodmodeAndCheats,
            });
            if (!debitTx.ok) {
              return {
                ok: false,
                result: { ok: false, status: 400, error: debitTx.error },
              };
            }
            return {
              ok: true,
              replayed: debitTx.replayed,
              account: debitTx.account,
              newEntries: debitTx.account.ledger.slice(prevLen),
              result: { ok: true, balances: debitTx.account.balances },
            };
          },
        });

        if (!buyerMutation.result.ok) {
          return {
            status: buyerMutation.result.status,
            payload: { ok: false, error: buyerMutation.result.error },
          };
        }

        // Credit seller's net escrow proceeds (after 5% levy)
        const netProceeds = BigInt(listing.netSellerProceedsWire);
        if (netProceeds > 0n) {
          await ctx.economyService.mutateAccount({
            commanderId: listing.sellerCommanderId,
            mutate: (sellerAccount) =>
              creditAuthoritativeRewards(
                sellerAccount,
                `auction-sell-credit-${idempotencyKey}`,
                'MARKET_TRADE',
                false,
                [{ resource: listing.currency, amount: netProceeds }]
              ),
          });
        }

        const nowIso = new Date().toISOString();
        listing.status = 'SOLD';
        listing.buyerCommanderId = session.commanderId;
        listing.buyerName = session.displayName.slice(0, 64);
        listing.settledAtIso = nowIso;

        const acquiredItem: CommanderVaultItem = {
          itemId: listing.itemId,
          name: listing.itemName,
          category: listing.category,
          rarity: listing.rarity,
          inscribedEffect: listing.inscribedEffect,
          powerRating: listing.powerRating,
          acquiredFrom: `Auction House (${listing.sellerName})`,
          acquiredAtIso: nowIso,
        };
        const prevBuyerVault = state.vaultByCommander[session.commanderId] ?? [];
        state.vaultByCommander[session.commanderId] = [
          acquiredItem,
          ...prevBuyerVault.filter((v) => v.itemId !== acquiredItem.itemId),
        ].slice(0, MAX_VAULT_ITEMS_PER_COMMANDER);

        state.updatedAtIso = nowIso;
        rememberSraIdempotencyKey(state, scopedKey);

        ctx.persistStoreToDisk(ctx.store);
        ctx.appendAuditEntry(
          createAuditEntry({
            eventType: 'AUCTION_HOUSE_TX',
            actorEmail: session.email,
            actorRole: session.role,
            outcome: 'allowed',
            detail: `Buyout ${listing.itemName} from ${listing.sellerName} for ${listing.priceWire} ${listing.currency} (levy=${listing.escrowLevyWire})`,
          })
        );

        const activeListings = state.auctionListings.filter((l) => l.status === 'ACTIVE');
        const sector = ctx.store.activeSector;
        const sectorState = ctx.store.sectors[sector];
        ctx.broadcastToSector(sector, {
          opcode: SiegeNetOpcode.S2C_RALLY_STATUS_SYNC,
          serverTick: sectorState?.serverTick ?? 0,
          ackClientSeq: 0,
          sector,
          stateHash: sectorState?.stateHash ?? 0,
          payload: {
            kind: 'AUCTION_HOUSE_UPDATED',
            action: 'SOLD',
            listing,
            listings: activeListings,
          },
        });

        return {
          status: 200,
          payload: {
            ok: true,
            replayed: false,
            listing,
            acquiredItem,
            balances: buyerMutation.result.balances,
            listings: activeListings,
            vaultItems: state.vaultByCommander[session.commanderId] ?? [],
          },
        };
      });

      res.status(outcome.status).json(outcome.payload);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to settle auction buyout.',
      });
    }
  });

  // 6. Read-only Cross-Server Immortal Assembly global world event state & leaderboard
  app.get('/api/online/assembly/state', (_req, res) => {
    const state = ensureSecretRealmAuctionState(ctx);
    res.json({
      ok: true,
      assembly: buildAssemblySnapshot(state),
    });
  });

  // 7. Server-authoritative Cross-Server Immortal Assembly pledge contribution
  app.post('/api/online/assembly/contribute', async (req, res) => {
    const session = ctx.requireAuthenticatedSession(req, res);
    if (!session) return;
    if (!ctx.requireChargeSafeUnlocked(req, res, session.commanderId)) return;

    const body = (req.body || {}) as {
      idempotencyKey?: unknown;
      resource?: unknown;
      amountWire?: unknown;
      allianceTag?: unknown;
    };

    const idempotencyKey =
      typeof body.idempotencyKey === 'string' ? body.idempotencyKey.trim().slice(0, 96) : '';
    if (!idempotencyKey || idempotencyKey.length < 4) {
      res.status(400).json({
        ok: false,
        error: 'idempotencyKey (>= 4 chars) is required for Immortal Assembly pledges.',
      });
      return;
    }

    const resource: AssemblyContributionResource | null =
      typeof body.resource === 'string' &&
      (ALLOWED_ASSEMBLY_RESOURCES as readonly string[]).includes(body.resource)
        ? (body.resource as AssemblyContributionResource)
        : null;
    if (!resource) {
      res.status(400).json({
        ok: false,
        error: 'resource must be "spiritStones", "steel", or "copper".',
      });
      return;
    }

    const amount = parseNonNegativeBigIntWire(body.amountWire, MAX_ASSEMBLY_PLEDGE_AMOUNT);
    if (amount <= 0n) {
      res.status(400).json({
        ok: false,
        error: 'amountWire must be a positive integer string.',
      });
      return;
    }

    const scopedKey = `assembly:${session.commanderId}:${idempotencyKey}`;

    try {
      const outcome = await ctx.withCommanderLock(session.commanderId, async () => {
        const state = ensureSecretRealmAuctionState(ctx);
        if (state.processedIdempotencyKeys.includes(scopedKey)) {
          const account = await ctx.economyService.getAccount(session.commanderId);
          return {
            status: 200,
            payload: {
              ok: true,
              replayed: true,
              tributePointsAdded: 0,
              rewardDiamondsWire: '0',
              balances: account.balances,
              assembly: buildAssemblySnapshot(state),
            },
          };
        }

        const nowMs = Date.now();
        const lastPledgeAt = state.lastPledgeByCommanderMs[session.commanderId] ?? 0;
        if (lastPledgeAt > 0 && nowMs - lastPledgeAt < ASSEMBLY_PLEDGE_COOLDOWN_MS) {
          const remainingSec = Math.ceil(
            (ASSEMBLY_PLEDGE_COOLDOWN_MS - (nowMs - lastPledgeAt)) / 1000
          );
          return {
            status: 429,
            payload: {
              ok: false,
              error: `Immortal Assembly Spire is channeling (${remainingSec}s remaining).`,
            },
          };
        }

        const tributePointsAdded = computeAssemblyTributePoints(resource, amount);
        const rewardDiamonds = BigInt(
          Math.max(4, Math.min(120, Math.trunc(tributePointsAdded / 50)))
        );

        const mutation = await ctx.economyService.mutateAccount<
          | { ok: true; balances: CommanderEconomyAccount['balances'] }
          | { ok: false; status: number; error: string }
        >({
          commanderId: session.commanderId,
          mutate: (account) => {
            const prevLen = account.ledger.length;
            const debitTx = applyAuthoritativeEconomyTransaction(account, {
              idempotencyKey: `assembly-debit-${idempotencyKey}`,
              resource,
              direction: 'debit',
              amountWire: amount.toString(),
              reason: 'QUEST_REWARD',
              isPrivilegedStaff: session.permissions.canUseGodmodeAndCheats,
            });
            if (!debitTx.ok) {
              return {
                ok: false,
                result: { ok: false, status: 400, error: debitTx.error },
              };
            }
            const creditTx = applyAuthoritativeEconomyTransaction(debitTx.account, {
              idempotencyKey: `assembly-reward-${idempotencyKey}`,
              resource: 'diamonds',
              direction: 'credit',
              amountWire: rewardDiamonds.toString(),
              reason: 'QUEST_REWARD',
              isPrivilegedStaff: session.permissions.canUseGodmodeAndCheats,
              serverAuthorizedCredit: true,
            });
            const finalAccount = creditTx.ok ? creditTx.account : debitTx.account;
            return {
              ok: true,
              replayed: false,
              account: finalAccount,
              newEntries: finalAccount.ledger.slice(prevLen),
              result: { ok: true, balances: finalAccount.balances },
            };
          },
        });

        if (!mutation.result.ok) {
          return {
            status: mutation.result.status,
            payload: { ok: false, error: mutation.result.error },
          };
        }

        const nowIso = new Date(nowMs).toISOString();
        const commanderSnapshot = ctx.store.commanders[session.commanderId];
        const allianceTag = sanitizeAllianceTag(
          body.allianceTag ?? commanderSnapshot?.allianceTag ?? 'SOL'
        );

        state.assembly.globalTributePoints += tributePointsAdded;
        const { milestones, activeYieldBonusPct } = computeAssemblyMilestones(
          state.assembly.globalTributePoints
        );
        state.assembly.milestones = milestones;
        state.assembly.activeYieldBonusPct = activeYieldBonusPct;

        const prevEntry = state.assembly.contributors[session.commanderId];
        state.assembly.contributors[session.commanderId] = {
          commanderId: session.commanderId,
          commanderName: session.displayName.slice(0, 64),
          allianceTag,
          tributePoints: (prevEntry?.tributePoints ?? 0) + tributePointsAdded,
          pledgesCount: (prevEntry?.pledgesCount ?? 0) + 1,
          updatedAtIso: nowIso,
        };
        state.assembly.updatedAtIso = nowIso;
        state.lastPledgeByCommanderMs[session.commanderId] = nowMs;
        state.updatedAtIso = nowIso;
        rememberSraIdempotencyKey(state, scopedKey);

        ctx.persistStoreToDisk(ctx.store);
        ctx.appendAuditEntry(
          createAuditEntry({
            eventType: 'IMMORTAL_ASSEMBLY_PLEDGE',
            actorEmail: session.email,
            actorRole: session.role,
            outcome: 'allowed',
            detail: `Immortal Assembly pledge: ${amount.toString()} ${resource} (+${tributePointsAdded} tribute pts)`,
          })
        );

        const assemblySnapshot = buildAssemblySnapshot(state);
        const sector = IMMORTAL_ASSEMBLY_LANDMARK.sector;
        const sectorState = ctx.store.sectors[sector];
        ctx.broadcastToSector(sector, {
          opcode: SiegeNetOpcode.S2C_RALLY_STATUS_SYNC,
          serverTick: sectorState?.serverTick ?? 0,
          ackClientSeq: 0,
          sector,
          stateHash: sectorState?.stateHash ?? 0,
          payload: {
            kind: 'IMMORTAL_ASSEMBLY_UPDATED',
            tributePointsAdded,
            assembly: assemblySnapshot,
          },
        });

        return {
          status: 200,
          payload: {
            ok: true,
            replayed: false,
            tributePointsAdded,
            rewardDiamondsWire: rewardDiamonds.toString(),
            balances: mutation.result.balances,
            assembly: assemblySnapshot,
          },
        };
      });

      res.status(outcome.status).json(outcome.payload);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to record Immortal Assembly pledge.',
      });
    }
  });
}
