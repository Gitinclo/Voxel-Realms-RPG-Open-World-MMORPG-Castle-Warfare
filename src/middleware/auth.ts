/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { getAdminAuth } from '../lib/firebase-admin.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
}

export interface FirebaseTokenVerifier {
  verifyIdToken(token: string): Promise<DecodedIdToken>;
}

export async function verifyFirebaseBearerToken(
  authHeader: string | undefined,
  getAuthFn: () => Promise<FirebaseTokenVerifier> = getAdminAuth
): Promise<{ ok: true; decoded: DecodedIdToken } | { ok: false; error: string }> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { ok: false, error: 'Unauthorized: Missing token' };
  }

  const token = authHeader.split('Bearer ')[1]?.trim();
  if (!token) {
    return { ok: false, error: 'Unauthorized: Empty token' };
  }

  try {
    const adminAuth = await getAuthFn();
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded?.uid) {
      return { ok: false, error: 'Unauthorized: Invalid token subject' };
    }
    return { ok: true, decoded };
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return { ok: false, error: 'Unauthorized: Invalid token' };
  }
}

export function createRequireAuthMiddleware(
  getAuthFn: () => Promise<FirebaseTokenVerifier> = getAdminAuth
) {
  return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    const verified = await verifyFirebaseBearerToken(req.headers.authorization, getAuthFn);
    if (!verified.ok) {
      res.status(401).json({ ok: false, error: verified.error });
      return;
    }
    req.user = verified.decoded;
    next();
  };
}

export const requireAuth = createRequireAuthMiddleware();
