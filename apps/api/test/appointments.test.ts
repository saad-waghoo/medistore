import { describe, expect, it } from 'vitest';
import { as, slot } from './helpers.js';

describe('booking', () => {
  it('prevents double-booking a doctor, even under concurrent requests', async () => {
    const doctor = await as('doctor');
    const patients = await Promise.all([as('patient'), as('patient'), as('patient')]);
    const startsAt = slot(4, 11);
    const results = await Promise.all(
      patients.map((p) => p.post('/api/v1/appointments', { doctorId: doctor.id, startsAt, reason: 'Follow-up' })),
    );
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
    expect(results.filter((r) => r.status === 409)).toHaveLength(2);
  });

  it('frees the slot again once an appointment is cancelled', async () => {
    const doctor = await as('doctor');
    const a = await as('patient');
    const b = await as('patient');
    const startsAt = slot(4, 14);
    const first = await a.post('/api/v1/appointments', { doctorId: doctor.id, startsAt, reason: 'Rash' });
    await a.patch(`/api/v1/appointments/${first.body.id}/status`, { status: 'cancelled', reason: 'Feeling better' });
    expect((await b.post('/api/v1/appointments', { doctorId: doctor.id, startsAt, reason: 'Cough' })).status).toBe(201);
  });

  it('only accepts slot-aligned future times', async () => {
    const doctor = await as('doctor');
    const patient = await as('patient');
    const book = (startsAt: string) => patient.post('/api/v1/appointments', { doctorId: doctor.id, startsAt, reason: 'Check' });
    expect((await book(slot(2, 10, 17))).status).toBe(400);
    expect((await book(new Date(Date.now() - 86_400_000).toISOString())).status).toBe(400);
  });

  it('shows other patients only that a slot is taken, never by whom', async () => {
    const doctor = await as('doctor');
    const patient = await as('patient');
    const other = await as('patient');
    const startsAt = slot(3, 9, 30);
    await patient.post('/api/v1/appointments', { doctorId: doctor.id, startsAt, reason: 'Private matter' });
    const from = new Date(Date.now()).toISOString();
    const to = new Date(Date.now() + 7 * 86_400_000).toISOString();
    const res = await other.get(`/api/v1/doctors/${doctor.id}/busy?from=${from}&to=${to}`);
    expect(res.body).toEqual([startsAt]);
  });
});

describe('status changes', () => {
  it('lets patients cancel their own appointment but not mark it completed', async () => {
    const doctor = await as('doctor');
    const patient = await as('patient');
    const appt = await patient.post('/api/v1/appointments', { doctorId: doctor.id, startsAt: slot(2), reason: 'Check' });
    const url = `/api/v1/appointments/${appt.body.id}/status`;
    expect((await patient.patch(url, { status: 'completed' })).status).toBe(403);
    expect((await patient.patch(url, { status: 'cancelled' })).status).toBe(400); // reason required
    expect((await patient.patch(url, { status: 'cancelled', reason: 'Travelling' })).body.status).toBe('cancelled');
  });

  it("hides other people's appointments", async () => {
    const doctor = await as('doctor');
    const owner = await as('patient');
    const stranger = await as('patient');
    const appt = await owner.post('/api/v1/appointments', { doctorId: doctor.id, startsAt: slot(2), reason: 'Check' });
    const res = await stranger.patch(`/api/v1/appointments/${appt.body.id}/status`, { status: 'cancelled', reason: 'ha' });
    expect(res.status).toBe(404);
  });

  it('enforces the status machine', async () => {
    const doctor = await as('doctor');
    const patient = await as('patient');
    const appt = await patient.post('/api/v1/appointments', { doctorId: doctor.id, startsAt: slot(2), reason: 'Check' });
    const url = `/api/v1/appointments/${appt.body.id}/status`;
    expect((await doctor.patch(url, { status: 'completed' })).status).toBe(409); // requested → completed not allowed
    expect((await doctor.patch(url, { status: 'confirmed' })).body.status).toBe('confirmed');
    expect((await doctor.patch(url, { status: 'completed' })).status).toBe(409); // not started yet
  });

  it("scopes each person's list to their own appointments", async () => {
    const d1 = await as('doctor');
    const d2 = await as('doctor');
    const p = await as('patient');
    await p.post('/api/v1/appointments', { doctorId: d1.id, startsAt: slot(2), reason: 'One' });
    await p.post('/api/v1/appointments', { doctorId: d2.id, startsAt: slot(3), reason: 'Two' });
    expect((await d1.get('/api/v1/appointments')).body).toHaveLength(1);
    expect((await p.get('/api/v1/appointments')).body).toHaveLength(2);
  });
});
