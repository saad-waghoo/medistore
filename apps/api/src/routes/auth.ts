import { Router, type CookieOptions, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  updatePatientProfileSchema,
  updateStaffProfileSchema,
  type AuthResponse,
} from '@medistore/shared';
import { env, isProd } from '../config/env.js';
import { User, type UserDoc } from '../models/User.js';
import { Session } from '../models/Session.js';
import { authenticate } from '../middleware/authenticate.js';
import { conflict, forbidden, HttpError, unauthorized } from '../lib/errors.js';
import { fakeVerify, hashPassword, verifyPassword } from '../lib/password.js';
import { hashRefreshToken, newFamily, newRefreshToken, signAccessToken } from '../lib/tokens.js';
import { parse } from '../lib/validate.js';
import * as serialize from '../lib/serialize.js';
import { audit } from '../services/audit.js';
import { currentUser } from '../services/access.js';

export const REFRESH_COOKIE = 'ms_rt';
const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;
/** Two tabs refreshing at the same moment is not theft; allow a short overlap. */
const ROTATION_GRACE_MS = 15_000;

const cookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: isProd,
  // The web app and API live on different sites in production (Vercel + Railway).
  sameSite: isProd ? 'none' : 'lax',
  path: '/api/v1/auth',
  maxAge: env.REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000,
});

async function issueSession(req: Request, res: Response, user: UserDoc, family: string = newFamily()): Promise<AuthResponse> {
  const { token, hash } = newRefreshToken();
  await Session.create({
    user: user._id,
    family,
    tokenHash: hash,
    expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000),
    userAgent: req.get('user-agent')?.slice(0, 300),
    ip: req.ip,
  });
  res.cookie(REFRESH_COOKIE, token, cookieOptions());
  return {
    accessToken: signAccessToken({ sub: String(user._id), role: user.role, sid: family }),
    user: serialize.me(user),
  };
}

/**
 * Cookie-authenticated endpoints require a custom header. Browsers can't add one
 * cross-site without a CORS preflight, which our allowlist rejects: CSRF is closed.
 */
function requireCsrfHeader(req: Request) {
  if (req.get('x-requested-with') !== 'medistore') throw forbidden('Missing request header');
}

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === 'test' ? 1000 : 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { code: 'rate_limited', message: 'Too many attempts. Try again in a few minutes.' } },
});

export const authRouter = Router();

authRouter.post('/register', loginLimiter, async (req, res) => {
  const input = parse(registerSchema, req.body);
  if (await User.exists({ email: input.email })) {
    throw conflict('An account with this email already exists');
  }
  const user = await User.create({
    name: input.name,
    email: input.email,
    passwordHash: await hashPassword(input.password),
    // Public sign-up can only ever create a patient, whatever the client sends.
    role: 'patient',
    patient: { dateOfBirth: input.dateOfBirth, sex: input.sex, phone: input.phone },
  });
  req.auth = { user, sessionFamily: '' };
  await audit(req, { action: 'auth.register', resourceType: 'user', resourceId: user._id, patient: user._id });
  res.status(201).json(await issueSession(req, res, user));
});

authRouter.post('/login', loginLimiter, async (req, res) => {
  const { email, password } = parse(loginSchema, req.body);
  const user = await User.findOne({ email }).select('+passwordHash +failedLoginCount +lockedUntil');

  const fail = async (reason: string, actor: UserDoc | null = null) => {
    await audit(req, {
      action: 'auth.login',
      resourceType: 'session',
      outcome: 'denied',
      reason,
      actor: actor ? { id: actor._id, role: actor.role } : null,
    });
    return unauthorized('Email or password is incorrect');
  };

  if (!user) {
    await fakeVerify(password);
    throw await fail(`unknown email`);
  }

  if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
    await audit(req, {
      action: 'auth.login',
      resourceType: 'session',
      outcome: 'denied',
      reason: 'account locked',
      actor: { id: user._id, role: user.role },
    });
    const minutes = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000);
    throw new HttpError(429, 'locked', `Too many failed attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`);
  }

  if (!(await verifyPassword(password, user.passwordHash))) {
    const failed = (user.failedLoginCount ?? 0) + 1;
    await User.updateOne(
      { _id: user._id },
      failed >= MAX_FAILED_LOGINS
        ? { failedLoginCount: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) }
        : { failedLoginCount: failed },
    );
    throw await fail('wrong password', user);
  }

  if (user.status !== 'active') throw await fail('account disabled', user);

  user.failedLoginCount = 0;
  user.lockedUntil = null;
  user.lastLoginAt = new Date();
  await user.save();

  req.auth = { user, sessionFamily: '' };
  await audit(req, { action: 'auth.login', resourceType: 'session' });
  res.json(await issueSession(req, res, user));
});

authRouter.post('/refresh', async (req, res) => {
  requireCsrfHeader(req);
  const token: string | undefined = req.cookies?.[REFRESH_COOKIE];
  // Not signed in is a normal state for a visitor, not an error: answer with no content.
  if (!token) {
    res.status(204).end();
    return;
  }

  const session = await Session.findOne({ tokenHash: hashRefreshToken(token) });
  if (!session || session.expiresAt.getTime() < Date.now()) {
    res.clearCookie(REFRESH_COOKIE, { ...cookieOptions(), maxAge: undefined });
    throw unauthorized('Your session has expired');
  }

  if (session.revokedAt) {
    const withinGrace = session.replacedBy && Date.now() - session.revokedAt.getTime() < ROTATION_GRACE_MS;
    if (!withinGrace) {
      // A rotated token came back: someone else holds a copy. Kill every token in the family.
      await Session.updateMany({ family: session.family, revokedAt: null }, { revokedAt: new Date() });
      await audit(req, {
        action: 'auth.refresh_reuse',
        resourceType: 'session',
        outcome: 'denied',
        reason: 'revoked refresh token presented; session family revoked',
        actor: { id: session.user, role: 'unknown' },
      });
      res.clearCookie(REFRESH_COOKIE, { ...cookieOptions(), maxAge: undefined });
      throw unauthorized('Your session has ended. Please sign in again.');
    }
  }

  const user = await User.findById(session.user);
  if (!user || user.status !== 'active') throw unauthorized('Your session has ended');

  const result = await issueSession(req, res, user, session.family);
  if (!session.revokedAt) {
    const next = await Session.findOne({ family: session.family }).sort({ createdAt: -1 }).select('_id');
    session.revokedAt = new Date();
    session.replacedBy = next?._id ?? null;
    await session.save();
  }
  res.json(result);
});

authRouter.post('/logout', async (req, res) => {
  requireCsrfHeader(req);
  const token: string | undefined = req.cookies?.[REFRESH_COOKIE];
  if (token) {
    const session = await Session.findOne({ tokenHash: hashRefreshToken(token) });
    if (session) {
      await Session.updateMany({ family: session.family, revokedAt: null }, { revokedAt: new Date() });
      await audit(req, { action: 'auth.logout', resourceType: 'session', actor: { id: session.user, role: 'user' } });
    }
  }
  res.clearCookie(REFRESH_COOKIE, { ...cookieOptions(), maxAge: undefined });
  res.status(204).end();
});

/* ---------- Authenticated self-service ---------- */

authRouter.get('/me', authenticate, async (req, res) => {
  res.json(serialize.me(currentUser(req)));
});

authRouter.patch('/me', authenticate, async (req, res) => {
  const user = currentUser(req);
  if (user.mustChangePassword) throw forbidden('Set a new password before continuing');

  if (user.role === 'patient') {
    const input = parse(updatePatientProfileSchema, req.body);
    const { name, ...profile } = input;
    if (name) user.name = name;
    for (const [key, value] of Object.entries(profile)) {
      user.set(`patient.${key}`, value);
    }
    await user.save();
    await audit(req, { action: 'profile.update', resourceType: 'user', resourceId: user._id, patient: user._id });
  } else {
    const input = parse(updateStaffProfileSchema, req.body);
    if (input.name) user.name = input.name;
    if (input.phone !== undefined) user.set('staff.phone', input.phone);
    await user.save();
    await audit(req, { action: 'profile.update', resourceType: 'user', resourceId: user._id });
  }
  res.json(serialize.me(user));
});

authRouter.post('/password', authenticate, async (req, res) => {
  const { currentPassword, newPassword } = parse(changePasswordSchema, req.body);
  const user = await User.findById(currentUser(req)._id).select('+passwordHash');
  if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) {
    throw unauthorized('Current password is incorrect');
  }
  if (currentPassword === newPassword) {
    throw new HttpError(400, 'bad_request', 'Choose a password you have not used here', {
      fields: { newPassword: 'Must differ from your current password' },
    });
  }
  user.passwordHash = await hashPassword(newPassword);
  user.mustChangePassword = false;
  await user.save();

  // Sign out every other device; keep this one.
  await Session.updateMany(
    { user: user._id, family: { $ne: req.auth!.sessionFamily }, revokedAt: null },
    { revokedAt: new Date() },
  );
  await audit(req, { action: 'auth.password_change', resourceType: 'user', resourceId: user._id });
  res.json(serialize.me(user));
});
