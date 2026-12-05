import type { NextFunction, Request, Response } from 'express';
import { User } from '../models/User.js';
import { Session } from '../models/Session.js';
import { verifyAccessToken } from '../lib/tokens.js';
import { forbidden, unauthorized } from '../lib/errors.js';

/**
 * Requires a valid access token whose session is still live and whose user is
 * still active, so sign-out, account disabling and token-theft revocation all
 * take effect immediately rather than when the JWT expires.
 */
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.get('authorization');
  const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
  if (!token) throw unauthorized();

  let claims;
  try {
    claims = verifyAccessToken(token);
  } catch {
    throw unauthorized('Your session has expired');
  }

  const [user, live] = await Promise.all([
    User.findById(claims.sub),
    Session.exists({ family: claims.sid, revokedAt: null, expiresAt: { $gt: new Date() } }),
  ]);
  if (!user || !live) throw unauthorized('Your session has ended');
  if (user.status !== 'active') throw forbidden('This account has been disabled');

  req.auth = { user, sessionFamily: claims.sid };
  next();
}

/** Staff on a temporary password may only change it until they do. */
export function requirePasswordChanged(req: Request, _res: Response, next: NextFunction) {
  if (req.auth?.user.mustChangePassword) {
    throw forbidden('Set a new password before continuing');
  }
  next();
}
