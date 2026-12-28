/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { User } from 'firebase/auth';
import type {
  CharacterAppearance,
  Clan,
  GameResources,
  Hero,
  PlayerTroopRoster,
  ResourceType,
  TroopType,
} from '../types/game';
import type { PersistedLoreCodexState } from '../game/loreHistory';
import type { PlayerCultivationState } from '../types/cultivation';
import { MAX_CASTLE_LEVEL } from '../game/math';
import { parseBigIntWireSafe } from '../game/progressionSystem';
import { subscribeToCommanderSave, syncUserAccountDocuments } from '../lib/firestore';

export const PRIMARY_REALM_SAVE_STORAGE_KEY = 'voxel_realms_primary_save_v1';
export const REMOTE_SYNC_COOLDOWN_MS = 5_000;
export const LOCAL_SAVE_DEBOUNCE_MS = 750;

const RESOURCE_KEYS: readonly ResourceType[] = [
  'wood',
  'steel',
  'copper',
  'diamond',
  'grain',
  'oil',
];
const TROOP_KEYS: readonly TroopType[] = ['shieldbearer', 'shooter', 'bomber'];

export interface SerializedHeroRecord extends Omit<Hero, 'power'> {
  powerWire: string;
}

export interface PrimaryRealmSaveSnapshot {
  version: number;
  castleLevel: number;
  cultivationRealmIndex: number;
  allianceTag: string;
  playerExpWire: string;
  clanCoinsWire: string;
  resources: Record<ResourceType, string>;
  troops: Record<TroopType, string>;
  playerAppearance: CharacterAppearance;
  heroes: SerializedHeroRecord[];
  savedAtIso: string;
}

export interface HydratedPrimaryRealmSave {
  version: number;
  castleLevel: number;
  cultivationRealmIndex: number;
  allianceTag: string;
  playerExp: bigint;
  clanCoins: bigint;
  resources: GameResources;
  troops: PlayerTroopRoster;
  playerAppearance: CharacterAppearance;
  heroes: Hero[];
  savedAtIso: string;
}

export interface RealmSaveSerializeInput {
  castleLevel: number;
  cultivationRealmIndex: number;
  allianceTag: string;
  playerExp: bigint;
  clanCoins: bigint;
  resources: GameResources;
  troops: PlayerTroopRoster;
  playerAppearance: CharacterAppearance;
  heroes: Hero[];
  savedAtIso?: string;
}

function clampInt(raw: unknown, min: number, max: number, fallback: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return fallback;
  return Math.max(min, Math.min(max, Math.trunc(raw)));
}

function sanitizeAllianceTagForSave(raw: unknown): string {
  if (typeof raw !== 'string') return 'SOL';
  const cleaned = raw
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 6)
    .toUpperCase();
  return cleaned.length >= 2 ? cleaned : 'SOL';
}

function parseWireBigInt(raw: unknown, fallback = 0n): bigint {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) {
    return BigInt(Math.trunc(raw));
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (/^\d+$/.test(trimmed)) {
      return parseBigIntWireSafe(trimmed);
    }
  }
  return fallback;
}

export function serializePrimaryRealmSave(input: RealmSaveSerializeInput): string {
  const resourcesWire: Record<ResourceType, string> = {
    wood: (input.resources.wood >= 0n ? input.resources.wood : 0n).toString(),
    steel: (input.resources.steel >= 0n ? input.resources.steel : 0n).toString(),
    copper: (input.resources.copper >= 0n ? input.resources.copper : 0n).toString(),
    diamond: (input.resources.diamond >= 0n ? input.resources.diamond : 0n).toString(),
    grain: (input.resources.grain >= 0n ? input.resources.grain : 0n).toString(),
    oil: (input.resources.oil >= 0n ? input.resources.oil : 0n).toString(),
  };

  const troopsWire: Record<TroopType, string> = {
    shieldbearer: (input.troops.shieldbearer >= 0n ? input.troops.shieldbearer : 0n).toString(),
    shooter: (input.troops.shooter >= 0n ? input.troops.shooter : 0n).toString(),
    bomber: (input.troops.bomber >= 0n ? input.troops.bomber : 0n).toString(),
  };

  const serializedHeroes: SerializedHeroRecord[] = input.heroes.map((hero) => {
    const { power, ...rest } = hero;
    return {
      ...rest,
      powerWire: (power >= 0n ? power : 0n).toString(),
    };
  });

  const payload: PrimaryRealmSaveSnapshot = {
    version: 1,
    castleLevel: clampInt(input.castleLevel, 0, MAX_CASTLE_LEVEL, 0),
    cultivationRealmIndex: clampInt(input.cultivationRealmIndex, 0, 59, 0),
    allianceTag: sanitizeAllianceTagForSave(input.allianceTag),
    playerExpWire: (input.playerExp >= 0n ? input.playerExp : 0n).toString(),
    clanCoinsWire: (input.clanCoins >= 0n ? input.clanCoins : 0n).toString(),
    resources: resourcesWire,
    troops: troopsWire,
    playerAppearance: {
      ...input.playerAppearance,
      clanTag: sanitizeAllianceTagForSave(input.playerAppearance.clanTag || input.allianceTag),
    },
    heroes: serializedHeroes,
    savedAtIso: input.savedAtIso || new Date().toISOString(),
  };

  return JSON.stringify(payload);
}

export function deserializePrimaryRealmSave(raw: string | null): HydratedPrimaryRealmSave | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = JSON.parse(raw) as Partial<PrimaryRealmSaveSnapshot>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (typeof parsed.castleLevel !== 'number' || !parsed.resources || !parsed.troops) {
      return null;
    }

    const resourcesRaw = parsed.resources as Partial<Record<ResourceType, unknown>>;
    for (const key of RESOURCE_KEYS) {
      if (typeof resourcesRaw[key] !== 'string' && typeof resourcesRaw[key] !== 'number') {
        return null;
      }
    }

    const troopsRaw = parsed.troops as Partial<Record<TroopType, unknown>>;
    for (const key of TROOP_KEYS) {
      if (typeof troopsRaw[key] !== 'string' && typeof troopsRaw[key] !== 'number') {
        return null;
      }
    }

    const parsedAppearance = parsed.playerAppearance;
    if (
      !parsedAppearance ||
      typeof parsedAppearance !== 'object' ||
      typeof parsedAppearance.name !== 'string'
    ) {
      return null;
    }

    const parsedHeroes: Hero[] = Array.isArray(parsed.heroes)
      ? parsed.heroes
          .filter(
            (h): h is SerializedHeroRecord =>
              Boolean(h) &&
              typeof h === 'object' &&
              typeof h.id === 'string' &&
              typeof h.name === 'string' &&
              typeof h.powerWire === 'string'
          )
          .map((h) => {
            const { powerWire, ...rest } = h;
            return {
              ...rest,
              power: parseWireBigInt(powerWire, 0n),
            };
          })
      : [];

    if (parsedHeroes.length === 0) return null;

    return {
      version: clampInt(parsed.version, 1, 100, 1),
      castleLevel: clampInt(parsed.castleLevel, 0, MAX_CASTLE_LEVEL, 0),
      cultivationRealmIndex: clampInt(parsed.cultivationRealmIndex, 0, 59, 0),
      allianceTag: sanitizeAllianceTagForSave(parsed.allianceTag),
      playerExp: parseWireBigInt(parsed.playerExpWire, 0n),
      clanCoins: parseWireBigInt(parsed.clanCoinsWire, 0n),
      resources: {
        wood: parseWireBigInt(resourcesRaw.wood, 0n),
        steel: parseWireBigInt(resourcesRaw.steel, 0n),
        copper: parseWireBigInt(resourcesRaw.copper, 0n),
        diamond: parseWireBigInt(resourcesRaw.diamond, 0n),
        grain: parseWireBigInt(resourcesRaw.grain, 0n),
        oil: parseWireBigInt(resourcesRaw.oil, 0n),
      },
      troops: {
        shieldbearer: parseWireBigInt(troopsRaw.shieldbearer, 0n),
        shooter: parseWireBigInt(troopsRaw.shooter, 0n),
        bomber: parseWireBigInt(troopsRaw.bomber, 0n),
      },
      playerAppearance: parsedAppearance,
      heroes: parsedHeroes,
      savedAtIso: typeof parsed.savedAtIso === 'string' ? parsed.savedAtIso : '',
    };
  } catch {
    return null;
  }
}

export function loadInitialRealmSaveFromStorage(): HydratedPrimaryRealmSave | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PRIMARY_REALM_SAVE_STORAGE_KEY);
    return deserializePrimaryRealmSave(raw);
  } catch {
    return null;
  }
}

export function shouldApplyRemoteSave(params: {
  localCastleLevel: number;
  remoteCastleLevel: number;
}): boolean {
  return params.remoteCastleLevel > params.localCastleLevel;
}

export function buildSaveStateFingerprint(
  input: Omit<RealmSaveSerializeInput, 'savedAtIso'>
): string {
  const totalTroops = input.troops.shieldbearer + input.troops.shooter + input.troops.bomber;
  return [
    input.castleLevel,
    input.cultivationRealmIndex,
    input.allianceTag,
    input.playerExp.toString(),
    input.clanCoins.toString(),
    input.resources.wood.toString(),
    input.resources.steel.toString(),
    input.resources.copper.toString(),
    input.resources.diamond.toString(),
    input.resources.grain.toString(),
    input.resources.oil.toString(),
    totalTroops.toString(),
    input.playerAppearance.name,
    input.playerAppearance.armorTier,
    input.heroes.length,
  ].join('|');
}

export interface UsePersistentRealmSaveParams {
  authUser: User | null;
  authLoading: boolean;
  hasServerSession: boolean;
  serverSessionEmail?: string | null;
  isChargeSafeLocked: boolean;
  getFreshIdToken: () => Promise<string | null>;
  authorizedFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  castleLevel: number;
  resources: GameResources;
  troops: PlayerTroopRoster;
  heroes: Hero[];
  playerExp: bigint;
  clanCoins: bigint;
  clanTag: string;
  playerAppearance: CharacterAppearance;
  cultivation: PlayerCultivationState;
  vipRank: number;
  loreCodexState: PersistedLoreCodexState;
  setCastleLevel: Dispatch<SetStateAction<number>>;
  setClan: Dispatch<SetStateAction<Clan>>;
  setActiveAccountEmail: Dispatch<SetStateAction<string>>;
  setIsSyncingAccount: Dispatch<SetStateAction<boolean>>;
  setToastMessage: Dispatch<SetStateAction<string | null>>;
}

export function usePersistentRealmSave({
  authUser,
  authLoading,
  hasServerSession,
  serverSessionEmail,
  isChargeSafeLocked,
  getFreshIdToken,
  authorizedFetch,
  castleLevel,
  resources,
  troops,
  heroes,
  playerExp,
  clanCoins,
  clanTag,
  playerAppearance,
  cultivation,
  vipRank,
  loreCodexState,
  setCastleLevel,
  setClan,
  setActiveAccountEmail,
  setIsSyncingAccount,
  setToastMessage,
}: UsePersistentRealmSaveParams) {
  const latestStateRef = useRef<RealmSaveSerializeInput>({
    castleLevel,
    cultivationRealmIndex: cultivation.currentRealmIndex,
    allianceTag: clanTag || 'SOL',
    playerExp,
    clanCoins,
    resources,
    troops,
    playerAppearance,
    heroes,
  });

  latestStateRef.current = {
    castleLevel,
    cultivationRealmIndex: cultivation.currentRealmIndex,
    allianceTag: clanTag || 'SOL',
    playerExp,
    clanCoins,
    resources,
    troops,
    playerAppearance,
    heroes,
  };

  const stateFingerprint = useMemo(
    () =>
      buildSaveStateFingerprint({
        castleLevel,
        cultivationRealmIndex: cultivation.currentRealmIndex,
        allianceTag: clanTag || 'SOL',
        playerExp,
        clanCoins,
        resources,
        troops,
        playerAppearance,
        heroes,
      }),
    [
      castleLevel,
      cultivation.currentRealmIndex,
      clanTag,
      playerExp,
      clanCoins,
      resources,
      troops,
      playerAppearance,
      heroes,
    ]
  );

  const lastLocalFingerprintRef = useRef<string>('');
  const lastRemoteFingerprintRef = useRef<string>('');
  const lastRemoteSyncMsRef = useRef<number>(0);

  const flushLocalStorageNow = useCallback(() => {
    if (typeof window === 'undefined') return;
    const snapshot = latestStateRef.current;
    const serialized = serializePrimaryRealmSave(snapshot);
    try {
      window.localStorage.setItem(PRIMARY_REALM_SAVE_STORAGE_KEY, serialized);
      lastLocalFingerprintRef.current = buildSaveStateFingerprint(snapshot);
    } catch {
      // Ignore storage quota / private-browsing exceptions gracefully
    }
  }, []);

  // Automatic debounced localStorage save + unmount/pagehide flush
  useEffect(() => {
    if (stateFingerprint === lastLocalFingerprintRef.current) return;
    const timer = window.setTimeout(() => {
      flushLocalStorageNow();
    }, LOCAL_SAVE_DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [stateFingerprint, flushLocalStorageNow]);

  useEffect(() => {
    const handleUnload = () => {
      flushLocalStorageNow();
    };
    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pagehide', handleUnload);
    return () => {
      window.removeEventListener('beforeunload', handleUnload);
      window.removeEventListener('pagehide', handleUnload);
    };
  }, [flushLocalStorageNow]);

  const performRemoteSave = useCallback(
    async (manualTrigger: boolean): Promise<void> => {
      if (isChargeSafeLocked) {
        if (manualTrigger) {
          setToastMessage('🛡️ Charge-Safe Lock active: cloud save writes are frozen.');
        }
        return;
      }

      const token = await getFreshIdToken();
      if (!token && !hasServerSession) {
        if (manualTrigger) {
          setToastMessage('Sign in with Google to save and sync your commander profile.');
        }
        return;
      }

      if (manualTrigger) {
        setIsSyncingAccount(true);
      }
      try {
        const snapshot = latestStateRef.current;
        const totalTroops =
          snapshot.troops.shieldbearer + snapshot.troops.shooter + snapshot.troops.bomber;
        const discoveredIds = Object.keys(loreCodexState.discoveredRecords);
        const discoveredCodexCount = discoveredIds.length;
        const commanderName =
          authUser?.displayName || snapshot.playerAppearance.name || 'Sovereign Vanguard';

        if (authUser?.emailVerified) {
          await syncUserAccountDocuments(authUser, {
            commanderName,
            allianceTag: snapshot.allianceTag,
            castleLevel: snapshot.castleLevel,
            cultivationRealmIndex: snapshot.cultivationRealmIndex,
            vipRank,
            karmaValue: cultivation.karma?.karmaValue ?? 0,
            garrisonTroopsWire: totalTroops.toString(),
            discoveredCodexIds: discoveredIds,
          });
        }

        const profileRes = await authorizedFetch('/api/db/profile', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            commanderName,
            allianceTag: snapshot.allianceTag,
            castleLevel: snapshot.castleLevel,
            cultivationRealmIndex: snapshot.cultivationRealmIndex,
            vipTier: vipRank,
            karma: cultivation.karma?.karmaValue ?? 0,
            garrisonTroopsWire: totalTroops.toString(),
            discoveredCodexCount,
          }),
        });

        if (manualTrigger && !profileRes.ok && profileRes.status !== 503) {
          const errPayload = (await profileRes.json().catch(() => ({}))) as { error?: string };
          throw new Error(errPayload.error || 'Unable to sync commander profile.');
        }

        const saveRes = await authorizedFetch('/api/db/save', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            version: 1,
            snapshot: {
              castleLevel: snapshot.castleLevel,
              cultivationRealmIndex: snapshot.cultivationRealmIndex,
              allianceTag: snapshot.allianceTag,
              garrisonTroopsWire: totalTroops.toString(),
              savedAtIso: new Date().toISOString(),
            },
          }),
        });

        if (manualTrigger && !saveRes.ok && saveRes.status !== 503) {
          const errPayload = (await saveRes.json().catch(() => ({}))) as { error?: string };
          throw new Error(errPayload.error || 'Unable to save realm snapshot.');
        }

        lastRemoteFingerprintRef.current = buildSaveStateFingerprint(snapshot);
        lastRemoteSyncMsRef.current = Date.now();

        if (manualTrigger) {
          setToastMessage(`Commander progress synced for ${authUser?.email || 'your account'}.`);
        }
      } catch (err) {
        if (manualTrigger) {
          const msg =
            err instanceof Error ? err.message : 'Unable to sync commander progress right now.';
          if (msg.includes('Quota exceeded')) {
            setToastMessage('Daily storage quota exceeded. Free tier quota resets tomorrow.');
          } else {
            setToastMessage(msg);
          }
        }
      } finally {
        if (manualTrigger) {
          setIsSyncingAccount(false);
        }
      }
    },
    [
      authUser,
      authorizedFetch,
      cultivation.karma?.karmaValue,
      getFreshIdToken,
      hasServerSession,
      isChargeSafeLocked,
      loreCodexState.discoveredRecords,
      setIsSyncingAccount,
      setToastMessage,
      vipRank,
    ]
  );

  // Automatic throttled remote Firestore + Cloud SQL persistence when authenticated
  useEffect(() => {
    if (authLoading || isChargeSafeLocked) return;
    if (!authUser?.emailVerified && !hasServerSession) return;
    if (stateFingerprint === lastRemoteFingerprintRef.current) return;

    const elapsed = Date.now() - lastRemoteSyncMsRef.current;
    const waitMs = Math.max(LOCAL_SAVE_DEBOUNCE_MS, REMOTE_SYNC_COOLDOWN_MS - elapsed);
    const timer = window.setTimeout(() => {
      void performRemoteSave(false);
    }, waitMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    authLoading,
    authUser?.emailVerified,
    hasServerSession,
    isChargeSafeLocked,
    stateFingerprint,
    performRemoteSave,
  ]);

  // Keep activeAccountEmail aligned with verified session
  useEffect(() => {
    if (serverSessionEmail && serverSessionEmail !== 'guest@voxelrealms.example') {
      setActiveAccountEmail(serverSessionEmail);
    } else if (!authLoading && authUser?.email) {
      setActiveAccountEmail(authUser.email);
    }
  }, [authLoading, authUser, serverSessionEmail, setActiveAccountEmail]);

  // Hydrate authenticated Firestore + Cloud SQL state on sign-in
  useEffect(() => {
    let cancelled = false;
    if (authLoading || !authUser) return;

    const unsubscribeSave = subscribeToCommanderSave(
      authUser.uid,
      (save) => {
        if (!save || cancelled) return;
        setCastleLevel((prev) =>
          shouldApplyRemoteSave({ localCastleLevel: prev, remoteCastleLevel: save.castleLevel })
            ? save.castleLevel
            : prev
        );
        if (save.allianceTag) {
          setClan((prev) => ({ ...prev, tag: save.allianceTag || prev.tag }));
        }
      },
      (err) => {
        if (!cancelled && err.message.includes('Quota exceeded')) {
          setToastMessage('Daily storage quota exceeded. Free tier quota resets tomorrow.');
        }
      }
    );

    const loadAuthenticatedProfile = async () => {
      const token = await getFreshIdToken();
      if (!token || cancelled) return;
      try {
        const [profileRes, saveRes] = await Promise.all([
          authorizedFetch('/api/db/profile'),
          authorizedFetch('/api/db/save'),
        ]);

        if (profileRes.ok && !cancelled) {
          const data = (await profileRes.json()) as {
            ok?: boolean;
            user?: { email?: string };
            profile?: { castleLevel?: number; allianceTag?: string } | null;
          };
          if (data.user?.email && !cancelled) {
            setActiveAccountEmail(data.user.email);
          }
          if (data.profile && typeof data.profile.castleLevel === 'number' && !cancelled) {
            const remoteLevel = data.profile.castleLevel;
            setCastleLevel((prev) =>
              shouldApplyRemoteSave({ localCastleLevel: prev, remoteCastleLevel: remoteLevel })
                ? remoteLevel
                : prev
            );
          }
          if (data.profile?.allianceTag && !cancelled) {
            setClan((prev) => ({ ...prev, tag: data.profile?.allianceTag || prev.tag }));
          }
        }

        if (saveRes.ok && !cancelled) {
          const saveData = (await saveRes.json()) as {
            ok?: boolean;
            exists?: boolean;
            snapshot?: { castleLevel?: number; allianceTag?: string } | null;
          };
          if (
            saveData.exists &&
            saveData.snapshot &&
            typeof saveData.snapshot.castleLevel === 'number' &&
            !cancelled
          ) {
            const remoteLevel = saveData.snapshot.castleLevel;
            setCastleLevel((prev) =>
              shouldApplyRemoteSave({ localCastleLevel: prev, remoteCastleLevel: remoteLevel })
                ? remoteLevel
                : prev
            );
          }
          if (saveData.exists && saveData.snapshot?.allianceTag && !cancelled) {
            setClan((prev) => ({ ...prev, tag: saveData.snapshot?.allianceTag || prev.tag }));
          }
        }
      } catch (err) {
        console.error('Failed to load authenticated profile:', err);
      }
    };

    void loadAuthenticatedProfile();
    return () => {
      cancelled = true;
      unsubscribeSave();
    };
  }, [
    authLoading,
    authUser,
    authorizedFetch,
    getFreshIdToken,
    setActiveAccountEmail,
    setCastleLevel,
    setClan,
    setToastMessage,
  ]);

  const handleSyncCloudAccount = useCallback(async () => {
    flushLocalStorageNow();
    await performRemoteSave(true);
  }, [flushLocalStorageNow, performRemoteSave]);

  return {
    handleSyncCloudAccount,
    flushLocalStorageNow,
  };
}
