import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateUser } from '../db/users.ts';
import { ROLE_PERMISSIONS_MAP, type AuthenticatedActor, type UserRole } from '../shared/types.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  authActor?: AuthenticatedActor;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing bearer token.', code: 'AUTH_MISSING' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty bearer token.', code: 'AUTH_EMPTY' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;

    const dbUser = await getOrCreateUser({
      uid: decoded.uid,
      email: decoded.email ?? '',
      name: typeof decoded.name === 'string' ? decoded.name : undefined,
      roleCode: 'citizen',
    });

    const role = (dbUser.roleCode in ROLE_PERMISSIONS_MAP ? dbUser.roleCode : 'citizen') as UserRole;
    req.authActor = {
      uid: decoded.uid,
      email: dbUser.email,
      name: dbUser.name,
      role,
      provider: 'firebase',
      permissions: ROLE_PERMISSIONS_MAP[role],
      dbUserId: dbUser.id,
    };
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid or expired token.', code: 'AUTH_INVALID' });
  }
};

export const requireRole = (...allowedRoles: UserRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    const actor = req.authActor;
    if (!actor) {
      res.status(401).json({ error: 'Authentication required.', code: 'AUTH_REQUIRED' });
      return;
    }
    if (!allowedRoles.includes(actor.role)) {
      res.status(403).json({
        error: 'Forbidden: Your role does not have permission for this action.',
        code: 'ROLE_FORBIDDEN',
      });
      return;
    }
    next();
  };
};

export const requirePermission = (permission: string) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    const actor = req.authActor;
    if (!actor) {
      res.status(401).json({ error: 'Authentication required.', code: 'AUTH_REQUIRED' });
      return;
    }
    if (!actor.permissions.includes(permission)) {
      res.status(403).json({
        error: `Forbidden: Missing required permission "${permission}".`,
        code: 'PERMISSION_DENIED',
      });
      return;
    }
    next();
  };
};
