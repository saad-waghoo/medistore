import { describe, expect, it } from 'vitest';
import { AuditEvent } from '../src/models/AuditEvent.js';
import { CareLink } from '../src/models/CareLink.js';
import { as, linkByBooking } from './helpers.js';

const record = { kind: 'visit_note', title: 'Annual physical', body: 'Patient well. BP normal.' };

describe('chart access', () => {
  it('hides a chart from a doctor with no care relationship, and audits the attempt', async () => {
    const patient = await as('patient');
    const doctor = await as('doctor');
    const res = await doctor.get(`/api/v1/patients/${patient.id}/records`);
    expect(res.status).toBe(404);
    expect(await AuditEvent.exists({ actor: doctor.user._id, outcome: 'denied', patient: patient.user._id })).toBeTruthy();
  });

  it('opens the chart once the patient books with that doctor', async () => {
    const patient = await as('patient');
    const doctor = await as('doctor');
    await linkByBooking(patient, doctor.id);
    expect((await doctor.get(`/api/v1/patients/${patient.id}`)).status).toBe(200);
    expect((await doctor.post(`/api/v1/patients/${patient.id}/records`, record)).status).toBe(201);
  });

  it('never lets one patient read another patient', async () => {
    const alice = await as('patient');
    const bob = await as('patient');
    for (const path of ['', '/records', '/vitals', '/prescriptions', '/access-log']) {
      expect((await alice.get(`/api/v1/patients/${bob.id}${path}`)).status).toBe(404);
    }
  });

  it('gives pharmacists and admins no route into the clinical chart', async () => {
    const patient = await as('patient');
    for (const role of ['pharmacist', 'admin'] as const) {
      const staff = await as(role);
      expect((await staff.get(`/api/v1/patients/${patient.id}/records`)).status).toBe(404);
    }
  });

  it('only lists a doctor\'s own linked patients', async () => {
    const mine = await as('patient');
    const notMine = await as('patient');
    const doctor = await as('doctor');
    await linkByBooking(mine, doctor.id);
    const res = await doctor.get('/api/v1/patients');
    expect(res.body.map((p: { id: string }) => p.id)).toEqual([mine.id]);
    expect(res.body.map((p: { id: string }) => p.id)).not.toContain(notMine.id);
  });
});

describe('break-glass', () => {
  it('grants temporary, audited access with a reason', async () => {
    const patient = await as('patient');
    const doctor = await as('doctor');
    const res = await doctor.post(`/api/v1/patients/${patient.id}/break-glass`, {
      reason: 'Unconscious patient in ED, need allergy list',
    });
    expect(res.status).toBe(201);
    const chart = await doctor.get(`/api/v1/patients/${patient.id}`);
    expect(chart.status).toBe(200);
    expect(chart.body.access.source).toBe('break_glass');
    expect(await AuditEvent.exists({ action: 'chart.break_glass', reason: /Unconscious/ })).toBeTruthy();
  });

  it('can find a patient by exact email in an emergency', async () => {
    const patient = await as('patient');
    const doctor = await as('doctor');
    const res = await doctor.post('/api/v1/patients/break-glass', {
      email: patient.user.email.toUpperCase(),
      reason: 'Patient collapsed in waiting room, no ID',
    });
    expect(res.status).toBe(201);
    expect(res.body.patientId).toBe(patient.id);
    expect((await doctor.get(`/api/v1/patients/${patient.id}`)).status).toBe(200);
  });

  it('stops working once it expires', async () => {
    const patient = await as('patient');
    const doctor = await as('doctor');
    await doctor.post(`/api/v1/patients/${patient.id}/break-glass`, { reason: 'Emergency department, unresponsive' });
    await CareLink.updateMany({}, { expiresAt: new Date(Date.now() - 1000) });
    expect((await doctor.get(`/api/v1/patients/${patient.id}`)).status).toBe(404);
  });

  it('requires a real reason', async () => {
    const patient = await as('patient');
    const doctor = await as('doctor');
    expect((await doctor.post(`/api/v1/patients/${patient.id}/break-glass`, { reason: 'need it' })).status).toBe(400);
  });

  it('lets the patient see who opened their chart', async () => {
    const patient = await as('patient');
    const doctor = await as('doctor');
    await doctor.post(`/api/v1/patients/${patient.id}/break-glass`, { reason: 'Emergency department, unresponsive' });
    await doctor.get(`/api/v1/patients/${patient.id}/records`);
    const log = await patient.get(`/api/v1/patients/${patient.id}/access-log`);
    expect(log.status).toBe(200);
    expect(log.body.some((e: { action: string }) => e.action === 'chart.break_glass')).toBe(true);
    expect(log.body.every((e: { ip?: string }) => e.ip === undefined)).toBe(true);
  });
});

describe('clinical records', () => {
  it('takes the author from the session, not the request body', async () => {
    const patient = await as('patient');
    const doctor = await as('doctor');
    const other = await as('doctor');
    await linkByBooking(patient, doctor.id);
    const res = await doctor.post(`/api/v1/patients/${patient.id}/records`, { ...record, author: other.id, patient: other.id });
    expect(res.body.author.id).toBe(doctor.id);
    expect(res.body.patientId).toBe(patient.id);
  });

  it('keeps the original text when a record is amended', async () => {
    const patient = await as('patient');
    const doctor = await as('doctor');
    await linkByBooking(patient, doctor.id);
    const created = await doctor.post(`/api/v1/patients/${patient.id}/records`, record);
    const amended = await doctor.post(`/api/v1/patients/${patient.id}/records/${created.body.id}/amendments`, {
      reason: 'Corrected blood pressure value',
      body: 'Patient well. BP 142/91, recheck in 2 weeks.',
    });
    expect(amended.status).toBe(200);
    expect(amended.body.body).toMatch(/142\/91/);
    expect(amended.body.amendments).toHaveLength(1);
    expect(amended.body.originalBody).toBe(record.body);
    const { ClinicalRecord } = await import('../src/models/ClinicalRecord.js');
    expect((await ClinicalRecord.findById(created.body.id))!.body).toBe(record.body);
  });

  it('only lets the author amend', async () => {
    const patient = await as('patient');
    const author = await as('doctor');
    const colleague = await as('doctor');
    await linkByBooking(patient, author.id, 3);
    await linkByBooking(patient, colleague.id, 4);
    const created = await author.post(`/api/v1/patients/${patient.id}/records`, record);
    const res = await colleague.post(`/api/v1/patients/${patient.id}/records/${created.body.id}/amendments`, {
      reason: 'I disagree with this',
      body: 'Changed',
    });
    expect(res.status).toBe(403);
  });

  it('does not let patients write clinical records', async () => {
    const patient = await as('patient');
    expect((await patient.post(`/api/v1/patients/${patient.id}/records`, record)).status).toBe(403);
  });
});

describe('vitals', () => {
  it('lets patients log their own readings and rejects implausible values', async () => {
    const patient = await as('patient');
    const ok = await patient.post(`/api/v1/patients/${patient.id}/vitals`, { type: 'blood_pressure', value: 128, value2: 82 });
    expect(ok.status).toBe(201);
    expect(ok.body.source).toBe('patient');
    expect(ok.body.unit).toBe('mmHg');
    const typo = await patient.post(`/api/v1/patients/${patient.id}/vitals`, { type: 'heart_rate', value: 720 });
    expect(typo.status).toBe(400);
    const inverted = await patient.post(`/api/v1/patients/${patient.id}/vitals`, { type: 'blood_pressure', value: 80, value2: 120 });
    expect(inverted.status).toBe(400);
  });
});
