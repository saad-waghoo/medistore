import { describe, expect, it } from 'vitest';
import { Session } from '../src/models/Session.js';
import { User } from '../src/models/User.js';
import { AuditEvent } from '../src/models/AuditEvent.js';
import { api, as, login, makeUser, PASSWORD, refreshCookie } from './helpers.js';

const register = (body: object) => api().post('/api/v1/auth/register').send(body);
const validSignup = { name: 'Ada Patient', email: 'ada@test.dev', password: PASSWORD, dateOfBirth: '1988-02-03' };

describe('registration', () => {
  it('always creates a patient, even when the client asks to be an admin', async () => {
    const res = await register({ ...validSignup, role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('patient');
    expect((await User.findOne({ email: 'ada@test.dev' }))!.role).toBe('patient');
  });

  it('rejects weak passwords with a field-level message', async () => {
    const res = await register({ ...validSignup, password: 'password' });
    expect(res.status).toBe(400);
    expect(res.body.error.fields.password).toBeTruthy();
  });

  it('rejects operator injection in the email field', async () => {
    const res = await api().post('/api/v1/auth/login').send({ email: { $gt: '' }, password: { $gt: '' } });
    expect(res.status).toBe(400);
  });

  it('never returns the password hash', async () => {
    const res = await register(validSignup);
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|\$2[aby]\$/);
  });

  it('refuses duplicate emails case-insensitively', async () => {
    await register(validSignup);
    const res = await register({ ...validSignup, email: 'ADA@test.dev' });
    expect(res.status).toBe(409);
  });
});

describe('login', () => {
  it('gives the same answer for unknown emails and wrong passwords', async () => {
    const user = await makeUser('patient');
    const a = await api().post('/api/v1/auth/login').send({ email: 'nobody@test.dev', password: PASSWORD });
    const b = await api().post('/api/v1/auth/login').send({ email: user.email, password: 'Wrong-Pass-123' });
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body.error.message).toBe(b.body.error.message);
  });

  it('locks the account after five failed attempts and audits each one', async () => {
    const user = await makeUser('patient');
    for (let i = 0; i < 5; i++) {
      await api().post('/api/v1/auth/login').send({ email: user.email, password: 'Wrong-Pass-123' });
    }
    const locked = await api().post('/api/v1/auth/login').send({ email: user.email, password: PASSWORD });
    expect(locked.status).toBe(429);
    expect(await AuditEvent.countDocuments({ action: 'auth.login', outcome: 'denied' })).toBe(6);
  });

  it('sets the refresh token as an httpOnly cookie scoped to the auth routes', async () => {
    const user = await makeUser('patient');
    const res = await api().post('/api/v1/auth/login').send({ email: user.email, password: PASSWORD });
    const cookie = refreshCookie(res);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Path=\/api\/v1\/auth/);
    expect(res.body).not.toHaveProperty('refreshToken');
  });

  it('refuses disabled accounts', async () => {
    const user = await makeUser('doctor', { status: 'disabled' });
    const res = await api().post('/api/v1/auth/login').send({ email: user.email, password: PASSWORD });
    expect(res.status).toBe(401);
  });
});

describe('sessions', () => {
  const refresh = (cookie: string, csrf = true) => {
    const r = api().post('/api/v1/auth/refresh').set('Cookie', cookie);
    return csrf ? r.set('X-Requested-With', 'medistore') : r;
  };

  it('answers a refresh with no cookie as "no session" rather than an error', async () => {
    const res = await api().post('/api/v1/auth/refresh').set('X-Requested-With', 'medistore');
    expect(res.status).toBe(204);
  });

  it('requires the CSRF header to refresh', async () => {
    const user = await makeUser('patient');
    const { cookie } = await login(user.email);
    expect((await refresh(cookie, false)).status).toBe(403);
  });

  it('rotates the refresh token on every use', async () => {
    const user = await makeUser('patient');
    const { cookie } = await login(user.email);
    const res = await refresh(cookie);
    expect(res.status).toBe(200);
    const next = refreshCookie(res);
    expect(next.split(';')[0]).not.toBe(cookie);
  });

  it('revokes the whole session family when a rotated token is replayed', async () => {
    const user = await makeUser('patient');
    const { cookie, token } = await login(user.email);
    const first = await refresh(cookie);
    const newest = refreshCookie(first).split(';')[0]!;

    // Push the old token's revocation outside the grace window, then replay it.
    await Session.collection.updateMany({ revokedAt: { $ne: null } }, { $set: { revokedAt: new Date(Date.now() - 60_000) } });
    expect((await refresh(cookie)).status).toBe(401);

    // The thief's replay also kills the legitimate user's newest token and access token.
    expect((await refresh(newest)).status).toBe(401);
    expect((await api().get('/api/v1/auth/me').set('Authorization', `Bearer ${token}`)).status).toBe(401);
    expect(await AuditEvent.exists({ action: 'auth.refresh_reuse' })).toBeTruthy();
  });

  it('ends the session immediately on logout, without waiting for the JWT to expire', async () => {
    const patient = await as('patient');
    expect((await patient.get('/api/v1/auth/me')).status).toBe(200);
    await api().post('/api/v1/auth/logout').set('Cookie', patient.cookie).set('X-Requested-With', 'medistore');
    expect((await patient.get('/api/v1/auth/me')).status).toBe(401);
  });

  it('rejects tokens signed with a different secret or the "none" algorithm', async () => {
    const jwt = await import('jsonwebtoken');
    const forged = jwt.default.sign({ sub: 'x', role: 'admin', sid: 'y' }, 'not-the-secret-not-the-secret-123');
    const none = jwt.default.sign({ sub: 'x', role: 'admin', sid: 'y' }, '', { algorithm: 'none' });
    for (const t of [forged, none]) {
      expect((await api().get('/api/v1/admin/users').set('Authorization', `Bearer ${t}`)).status).toBe(401);
    }
  });
});

describe('profile', () => {
  it('ignores attempts to change role through the profile endpoint', async () => {
    const patient = await as('patient');
    const res = await patient.patch('/api/v1/auth/me', { role: 'admin', name: 'New Name' });
    expect(res.status).toBe(200);
    expect(res.body.role).toBe('patient');
    expect(res.body.name).toBe('New Name');
  });

  it('keeps the password hash stable across unrelated saves', async () => {
    // The original code re-hashed the hash on every save, locking users out.
    const patient = await as('patient');
    await patient.patch('/api/v1/auth/me', { phone: '555-0100' });
    await patient.patch('/api/v1/auth/me', { address: '1 Main St' });
    expect((await api().post('/api/v1/auth/login').send({ email: patient.user.email, password: PASSWORD })).status).toBe(200);
  });
});
