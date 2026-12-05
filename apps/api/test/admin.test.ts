import { describe, expect, it } from 'vitest';
import { AuditEvent } from '../src/models/AuditEvent.js';
import { api, as, login } from './helpers.js';

describe('administration', () => {
  it('is closed to every other role', async () => {
    for (const role of ['patient', 'doctor', 'pharmacist'] as const) {
      const u = await as(role);
      expect((await u.get('/api/v1/admin/users')).status).toBe(403);
      expect((await u.post('/api/v1/admin/users', { name: 'X Y', email: 'x@y.dev', role: 'admin' })).status).toBe(403);
    }
  });

  it('issues staff a one-time temporary password they must change before doing anything else', async () => {
    const admin = await as('admin');
    const created = await admin.post('/api/v1/admin/users', {
      name: 'Dr Grace Hopper',
      email: 'grace@clinic.dev',
      role: 'doctor',
      specialty: 'Cardiology',
    });
    expect(created.status).toBe(201);
    const { temporaryPassword } = created.body;

    const session = await login('grace@clinic.dev', temporaryPassword);
    expect(session.user.mustChangePassword).toBe(true);
    const auth = { Authorization: `Bearer ${session.token}` };
    expect((await api().get('/api/v1/appointments').set(auth)).status).toBe(403);

    const changed = await api()
      .post('/api/v1/auth/password')
      .set(auth)
      .send({ currentPassword: temporaryPassword, newPassword: 'Brand-New-Pass-42' });
    expect(changed.status).toBe(200);
    expect((await api().get('/api/v1/appointments').set(auth)).status).toBe(200);
  });

  it('signs a user out everywhere when their account is disabled', async () => {
    const admin = await as('admin');
    const doctor = await as('doctor');
    expect((await doctor.get('/api/v1/appointments')).status).toBe(200);
    await admin.patch(`/api/v1/admin/users/${doctor.id}/status`, { status: 'disabled' });
    expect((await doctor.get('/api/v1/appointments')).status).toBe(401);
  });

  it('cannot disable itself', async () => {
    const admin = await as('admin');
    expect((await admin.patch(`/api/v1/admin/users/${admin.id}/status`, { status: 'disabled' })).status).toBe(400);
  });

  it('can assign a doctor to a patient', async () => {
    const admin = await as('admin');
    const doctor = await as('doctor');
    const patient = await as('patient');
    expect((await doctor.get(`/api/v1/patients/${patient.id}`)).status).toBe(404);
    await admin.post('/api/v1/admin/care-links', { patientId: patient.id, doctorId: doctor.id });
    expect((await doctor.get(`/api/v1/patients/${patient.id}`)).status).toBe(200);
  });

  it('returns system statistics', async () => {
    const admin = await as('admin');
    await as('patient');
    const res = await admin.get('/api/v1/admin/stats');
    expect(res.body.users.patient).toBe(1);
    expect(res.body.signupsByDay).toHaveLength(30);
  });
});

describe('audit log', () => {
  it('cannot be edited or deleted through the application', async () => {
    await as('patient');
    const event = await AuditEvent.findOne();
    await expect(AuditEvent.updateOne({ _id: event!._id }, { action: 'tampered' })).rejects.toThrow(/immutable/);
    await expect(AuditEvent.deleteMany({})).rejects.toThrow(/immutable/);
  });

  it('records denied access for administrators to review', async () => {
    const admin = await as('admin');
    const patient = await as('patient');
    const doctor = await as('doctor');
    await doctor.get(`/api/v1/patients/${patient.id}/records`);
    const res = await admin.get('/api/v1/admin/audit?outcome=denied');
    expect(res.body.items.some((e: { actor: { id: string } }) => e.actor?.id === doctor.id)).toBe(true);
  });
});

describe('hardening', () => {
  it('sets security headers and no-store caching on API responses', async () => {
    const res = await api().get('/api/v1/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('rejects oversized bodies', async () => {
    const res = await api().post('/api/v1/auth/login').send({ email: 'a@b.dev', password: 'x'.repeat(200_000) });
    expect(res.status).toBe(413);
  });

  it('does not reflect untrusted CORS origins', async () => {
    const res = await api().get('/api/v1/health').set('Origin', 'https://evil.example');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('does not reveal which API routes exist to anonymous callers', async () => {
    expect((await api().get('/api/v1/nope')).status).toBe(401);
  });

  it('returns JSON errors without stack traces', async () => {
    const patient = await as('patient');
    const res = await patient.get('/api/v1/nope');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: { code: 'not_found', message: expect.any(String) } });
  });
});
