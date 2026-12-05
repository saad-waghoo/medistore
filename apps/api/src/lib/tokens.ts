import jwt from 'jsonwebtoken';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { Role } from '@medistore/shared';
import { env } from '../config/env.js';

export interface AccessClaims {
  sub: string;
  role: Role;
  sid: string;
}

const ISSUER = 'medistore';
const AUDIENCE = 'medistore-web';

export function signAccessToken(claims: AccessClaims): string {
  return jwt.sign(claims, env.JWT_ACCESS_SECRET, {
    algorithm: 'HS256',
    expiresIn: env.ACCESS_TOKEN_TTL as jwt.SignOptions['expiresIn'],
    issuer: ISSUER,
    audience: AUDIENCE,
  });
}

export function verifyAccessToken(token: string): AccessClaims {
  // Pin the algorithm so a token signed with "none" or a different alg is rejected.
  return jwt.verify(token, env.JWT_ACCESS_SECRET, {
    algorithms: ['HS256'],
    issuer: ISSUER,
    audience: AUDIENCE,
  }) as AccessClaims;
}

/** Refresh tokens are opaque random strings; only their hash is stored. */
export function newRefreshToken() {
  const token = randomBytes(48).toString('base64url');
  return { token, hash: hashRefreshToken(token) };
}

export function hashRefreshToken(token: string) {
  return createHash('sha256').update(env.JWT_REFRESH_SECRET).update(token).digest('hex');
}

export const newFamily = () => randomUUID();
