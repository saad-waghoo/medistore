import request from 'supertest';
import type { Role } from '@medistore/shared';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { hashPassword } from '../src/lib/password.js';

export const app = createApp();
export const api = () => request(app);
export const PASSWORD = 'Correct-Horse-9';

let n = 0;

export async function makeUser(role: Role, overrides: Record<string, unknown> = {}) {
  n += 1;
  const user = await User.create({
    name: `${role} ${n}`,
    email: `${role}${n}@test.dev`,
    role,
    passwordHash: await hashPassword(PASSWORD),
    ...(role === 'patient' ? { patient: { dateOfBirth: new Date('1990-05-01'), allergies: [] } } : {}),
    ...(role === 'doctor' ? { staff: { specialty: 'Internal medicine' } } : {}),
    ...overrides,
  });
  return user;
}

/** The `name=value` part of the refresh cookie a response set. */
export function refreshCookie(res: { headers: Record<string, unknown> }): string {
  const raw = res.headers['set-cookie'];
  const all = Array.isArray(raw) ? (raw as string[]) : typeof raw === 'string' ? [raw] : [];
  const found = all.find((c) => c.startsWith('ms_rt='));
  if (!found) throw new Error('no refresh cookie set');
  return found;
}

/** Signs in through the real endpoint; returns the access token and refresh cookie. */
export async function login(email: string, password = PASSWORD) {
  const res = await api().post('/api/v1/auth/login').send({ email, password });
  if (res.status !== 200) throw new Error(`login failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { token: res.body.accessToken as string, cookie: refreshCookie(res).split(';')[0]!, user: res.body.user };
}

export async function as(role: Role, overrides: Record<string, unknown> = {}) {
  const user = await makeUser(role, overrides);
  const session = await login(user.email);
  const auth = (r: request.Test) => r.set('Authorization', `Bearer ${session.token}`);
  return {
    user,
    id: String(user._id),
    token: session.token,
    cookie: session.cookie,
    get: (url: string) => auth(api().get(url)),
    post: (url: string, body?: object) => auth(api().post(url)).send(body ?? {}),
    patch: (url: string, body?: object) => auth(api().patch(url)).send(body ?? {}),
    del: (url: string) => auth(api().delete(url)),
  };
}

/** Next weekday 10:00 UTC, n days out, on a slot boundary. */
export function slot(daysAhead = 2, hour = 10, minute = 0) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysAhead);
  d.setUTCHours(hour, minute, 0, 0);
  return d.toISOString();
}

/** Patient books with doctor, which creates the care link. */
export async function linkByBooking(patient: Awaited<ReturnType<typeof as>>, doctorId: string, daysAhead = 3) {
  const res = await patient.post('/api/v1/appointments', { doctorId, startsAt: slot(daysAhead), reason: 'Check-up' });
  if (res.status !== 201) throw new Error(`booking failed: ${JSON.stringify(res.body)}`);
  return res.body;
}
