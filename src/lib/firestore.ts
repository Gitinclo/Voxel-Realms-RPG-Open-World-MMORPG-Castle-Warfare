/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { User } from 'firebase/auth';
import {
  Unsubscribe,
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import {
  getLeaderboardRankTier,
  parseBigIntWireSafe,
  type ServerLeaderboardEntry,
} from '../game/progressionSystem';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const TAG_PATTERN = /^[A-Za-z0-9]{2,6}$/;
const WIRE_PATTERN = /^[0-9]{1,18}$/;

function sanitizeAllianceTag(raw: string): string {
  const stripped = raw
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 6)
    .toUpperCase();
  if (TAG_PATTERN.test(stripped)) return stripped;
  return 'SOL';
}

function sanitizeTroopsWire(raw: string): string {
  const cleaned = raw.trim();
  if (WIRE_PATTERN.test(cleaned)) return cleaned;
  return '0';
}

function sanitizeCommanderName(raw: string): string {
  const cleaned = raw.trim().slice(0, 48);
  return cleaned.length >= 1 ? cleaned : 'Sovereign Vanguard';
}

function sanitizeCodexIds(ids: string[]): string[] {
  return ids
    .filter((id) => typeof id === 'string')
    .map((id) =>
      id
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, '')
        .slice(0, 64)
    )
    .filter((id) => id.length >= 1)
    .slice(0, 64);
}

export interface CommanderSyncPayload {
  commanderName: string;
  allianceTag: string;
  castleLevel: number;
  cultivationRealmIndex: number;
  vipRank: number;
  karmaValue: number;
  garrisonTroopsWire: string;
  discoveredCodexIds: string[];
}

export interface FirestoreCommanderSaveData {
  ownerId: string;
  saveId: string;
  castleLevel: number;
  cultivationRealmIndex: number;
  allianceTag: string;
  garrisonTroopsWire: string;
  discoveredCodexIds: string[];
  version: number;
}

export async function syncUserAccountDocuments(
  user: User,
  payload: CommanderSyncPayload
): Promise<void> {
  if (!ID_PATTERN.test(user.uid) || user.uid.length > 128) {
    throw new Error('Invalid authenticated user identifier.');
  }
  if (!user.emailVerified || !user.email) {
    throw new Error('A verified Google account email is required to sync progress.');
  }

  const commanderName = sanitizeCommanderName(payload.commanderName);
  const allianceTag = sanitizeAllianceTag(payload.allianceTag);
  const castleLevel = Math.max(0, Math.min(100, Math.trunc(payload.castleLevel)));
  const cultivationRealmIndex = Math.max(
    0,
    Math.min(59, Math.trunc(payload.cultivationRealmIndex))
  );
  const karmaValue = Math.max(-100000, Math.min(100000, Math.trunc(payload.karmaValue)));
  const garrisonTroopsWire = sanitizeTroopsWire(payload.garrisonTroopsWire);
  const discoveredCodexIds = sanitizeCodexIds(payload.discoveredCodexIds);

  const normalizedEmail = user.email.slice(0, 254);
  const privatePath = `users/${user.uid}/private/account`;
  const privateRef = doc(db, 'users', user.uid, 'private', 'account');
  try {
    const existingPrivate = await getDoc(privateRef);
    if (!existingPrivate.exists()) {
      await setDoc(privateRef, {
        uid: user.uid,
        email: normalizedEmail,
        role: 'player',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (existingPrivate.data()?.email !== normalizedEmail) {
      await updateDoc(privateRef, {
        email: normalizedEmail,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }

  const publicPath = `users/${user.uid}/public/profile`;
  const publicRef = doc(db, 'users', user.uid, 'public', 'profile');
  try {
    const existingPublic = await getDoc(publicRef);
    if (!existingPublic.exists()) {
      // Server/admin entitlement pipeline owns vipRank elevation; client create initializes at 0.
      await setDoc(publicRef, {
        uid: user.uid,
        commanderName,
        allianceTag,
        castleLevel,
        cultivationRealmIndex,
        vipRank: 0,
        karmaValue,
        garrisonTroopsWire,
        discoveredCodexCount: discoveredCodexIds.length,
        updatedAt: serverTimestamp(),
      });
    } else {
      // Omit vipRank on update so client profile sync never touches the immutable entitlement field.
      await updateDoc(publicRef, {
        commanderName,
        allianceTag,
        castleLevel,
        cultivationRealmIndex,
        karmaValue,
        garrisonTroopsWire,
        discoveredCodexCount: discoveredCodexIds.length,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, publicPath);
  }

  const savePath = `users/${user.uid}/saves/primary`;
  const saveRef = doc(db, 'users', user.uid, 'saves', 'primary');
  try {
    const existingSave = await getDoc(saveRef);
    if (!existingSave.exists()) {
      await setDoc(saveRef, {
        ownerId: user.uid,
        saveId: 'primary',
        castleLevel,
        cultivationRealmIndex,
        allianceTag,
        garrisonTroopsWire,
        discoveredCodexIds,
        version: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const currentVersion =
        typeof existingSave.data()?.version === 'number' ? existingSave.data()!.version : 1;
      await updateDoc(saveRef, {
        castleLevel,
        cultivationRealmIndex,
        allianceTag,
        garrisonTroopsWire,
        discoveredCodexIds,
        version: currentVersion + 1,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, savePath);
  }
}

export function subscribeToCommanderSave(
  uid: string,
  onSave: (save: FirestoreCommanderSaveData | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const savePath = `users/${uid}/saves/primary`;
  const saveRef = doc(db, 'users', uid, 'saves', 'primary');
  return onSnapshot(
    saveRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onSave(null);
        return;
      }
      const data = snapshot.data();
      onSave({
        ownerId: String(data.ownerId ?? uid),
        saveId: String(data.saveId ?? 'primary'),
        castleLevel: typeof data.castleLevel === 'number' ? data.castleLevel : 1,
        cultivationRealmIndex:
          typeof data.cultivationRealmIndex === 'number' ? data.cultivationRealmIndex : 0,
        allianceTag: typeof data.allianceTag === 'string' ? data.allianceTag : 'SOL',
        garrisonTroopsWire:
          typeof data.garrisonTroopsWire === 'string' ? data.garrisonTroopsWire : '0',
        discoveredCodexIds: Array.isArray(data.discoveredCodexIds)
          ? data.discoveredCodexIds.map(String)
          : [],
        version: typeof data.version === 'number' ? data.version : 1,
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, savePath);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function createSupportTicketDocument(
  user: User,
  input: {
    category: string;
    subject: string;
    message: string;
  }
): Promise<string> {
  if (!ID_PATTERN.test(user.uid) || user.uid.length > 128) {
    throw new Error('Invalid authenticated user identifier.');
  }
  if (!user.emailVerified) {
    throw new Error('A verified Google account email is required to submit a cloud ticket.');
  }

  const allowedCategories = new Set(['general', 'bug', 'abuse', 'billing']);
  const mappedCategory = allowedCategories.has(input.category)
    ? input.category
    : input.category === 'moderation_report'
      ? 'abuse'
      : input.category === 'security_disclosure'
        ? 'bug'
        : 'general';

  const cleanSubject = input.subject.trim().slice(0, 120);
  const cleanMessage = input.message.trim().slice(0, 2000);
  if (cleanSubject.length < 3 || cleanMessage.length < 5) {
    throw new Error('Ticket subject (>=3 chars) and details (>=5 chars) are required.');
  }

  const rawId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/[^a-zA-Z0-9_-]/g, '')
      : `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const ticketId = `tkt_${rawId.slice(0, 32)}`;
  const ticketPath = `supportTickets/${ticketId}`;
  const ticketRef = doc(db, 'supportTickets', ticketId);

  try {
    await setDoc(ticketRef, {
      ticketId,
      ownerId: user.uid,
      category: mappedCategory,
      subject: cleanSubject,
      message: cleanMessage,
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ticketId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, ticketPath);
  }
}

export async function publishGlobalLeaderboardEntry(
  user: User,
  input: {
    commanderName: string;
    clanTag: string;
    castleLevel: number;
    powerWire: string;
    monstersSlain: number;
  }
): Promise<void> {
  if (!ID_PATTERN.test(user.uid) || user.uid.length > 128 || !user.emailVerified) {
    return;
  }

  // Standard players synchronize leaderboards authoritatively via /api/online/leaderboard/sync.
  // Skip direct Firestore writes for non-admin accounts so client sync never wastes read/write
  // quota on guaranteed permission-denied rule evaluations.
  const isBootstrappedAdmin = user.email?.toLowerCase() === 'creatergame31@gmail.com';
  if (!isBootstrappedAdmin) {
    return;
  }

  const commanderName = sanitizeCommanderName(input.commanderName);
  const clanTag = sanitizeAllianceTag(input.clanTag);
  const castleLevel = Math.max(0, Math.min(100, Math.trunc(input.castleLevel)));
  const powerWire = /^\d{1,30}$/.test(input.powerWire) ? input.powerWire : '0';
  const monstersSlain = Math.max(0, Math.min(10_000_000, Math.trunc(input.monstersSlain)));
  const rankTier = getLeaderboardRankTier(castleLevel, parseBigIntWireSafe(powerWire));

  const path = `leaderboards/${user.uid}`;
  const ref = doc(db, 'leaderboards', user.uid);
  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        commanderId: user.uid,
        commanderName,
        clanTag,
        castleLevel,
        powerWire,
        monstersSlain,
        rankTier,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        commanderName,
        clanTag,
        castleLevel,
        powerWire,
        monstersSlain,
        rankTier,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    // Non-admin clients sync leaderboards authoritatively via /api/online/leaderboard/sync;
    // Firestore leaderboards/{commanderId} direct writes are restricted to admin/server writers.
    const message = error instanceof Error ? error.message : String(error);
    if (
      message.includes('permission-denied') ||
      message.includes('Missing or insufficient permissions')
    ) {
      return;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToGlobalLeaderboard(
  onEntries: (entries: ServerLeaderboardEntry[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'leaderboards';
  const q = query(collection(db, 'leaderboards'), orderBy('castleLevel', 'desc'), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const entries: ServerLeaderboardEntry[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const castleLevel = typeof data.castleLevel === 'number' ? data.castleLevel : 0;
        const powerWire = typeof data.powerWire === 'string' ? data.powerWire : '0';
        entries.push({
          commanderId: String(data.commanderId ?? docSnap.id),
          commanderName: String(data.commanderName ?? 'Commander'),
          clanTag: String(data.clanTag ?? 'SOL'),
          castleLevel,
          powerWire,
          monstersSlain: typeof data.monstersSlain === 'number' ? data.monstersSlain : 0,
          rankTier: getLeaderboardRankTier(castleLevel, parseBigIntWireSafe(powerWire)),
          updatedAtIso: new Date().toISOString(),
        });
      });
      onEntries(entries);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}
