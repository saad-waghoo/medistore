import { createServer, type Server } from 'node:http';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AuditEvent } from '../src/models/AuditEvent.js';
import { User } from '../src/models/User.js';
import { api, as, linkByBooking } from './helpers.js';

/** A stand-in ML service that records every request the API makes to it. */
let server: Server;
let calls: { path: string; token: string | undefined; body: unknown; contentType: string | undefined }[] = [];

beforeAll(async () => {
  server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const raw = Buffer.concat(chunks);
      const ct = req.headers['content-type'];
      const body = ct === 'application/json' ? JSON.parse(raw.toString()) : raw.length;
      calls.push({ path: req.url!, token: req.headers['x-internal-token'] as string, body, contentType: ct });
      res.setHeader('content-type', 'application/json');
      if (req.url === '/triage') {
        res.end(JSON.stringify({ redFlags: [], suggestions: [{ specialty: 'Dermatology', probability: 0.9 }], recommended: 'Dermatology', abstained: false }));
      } else if (req.url === '/search') {
        const b = body as { patients: { id: string }[] };
        // Echo every patient it was given as a match, so the test can see who was sent.
        res.end(JSON.stringify({ interpretation: ['on metformin'], unmatched: [], matches: b.patients.map((p) => ({ id: p.id, evidence: ['metformin'] })) }));
      } else if (req.url === '/summarize') {
        res.end(JSON.stringify({ facts: { problems: [], medications: [], allergies: [], vitals: {} }, narrative: 'Stable.', droppedSentences: 0, model: 'test', seconds: 0.1 }));
      } else if (req.url === '/ocr/prescription') {
        res.end(JSON.stringify({ fields: { patient: 'Maya Patel', drug: 'Metformin' }, confidence: {}, seconds: 0.2, pageFound: true }));
      } else {
        res.statusCode = 404;
        res.end('{}');
      }
    });
  });
  await new Promise<void>((r) => server.listen(4599, '127.0.0.1', r));
});
afterAll(() => new Promise<void>((r) => server.close(() => r())));
beforeEach(() => {
  calls = [];
});

describe('AI features', () => {
  it('authenticates to the ML service with the shared token', async () => {
    const patient = await as('patient');
    await patient.post('/api/v1/triage', { symptoms: 'itchy red scaly patches on my elbows' });
    expect(calls[0]!.token).toBe(process.env.ML_SERVICE_TOKEN);
  });

  it('suggests bookable doctors for the triaged specialty, and never logs the symptoms', async () => {
    await User.create({ name: 'Dr Skin', email: 'skin@test.dev', role: 'doctor', passwordHash: 'x', staff: { specialty: 'Dermatology' } });
    const patient = await as('patient');
    const res = await patient.post('/api/v1/triage', { symptoms: 'itchy red scaly patches on my elbows' });
    expect(res.status).toBe(200);
    expect(res.body.doctors.map((d: { specialty: string }) => d.specialty)).toEqual(['Dermatology']);
    const logged = await AuditEvent.findOne({ action: 'triage.suggest' }).lean();
    expect(logged?.reason).toBe('suggested Dermatology');
    expect(JSON.stringify(logged)).not.toMatch(/elbows/);
  });

  it('only sends a doctor’s own patients to search, without names', async () => {
    const doctor = await as('doctor');
    const mine = await as('patient');
    const notMine = await as('patient');
    await linkByBooking(mine, doctor.id);
    const res = await doctor.post('/api/v1/patients/search', { query: 'patients on metformin' });
    expect(res.status).toBe(200);
    const sent = (calls.find((c) => c.path === '/search')!.body as { patients: { id: string; name: string }[] }).patients;
    expect(sent.map((p) => p.id)).toEqual([mine.id]);
    expect(sent.every((p) => p.name === '')).toBe(true);
    expect(res.body.matches.map((m: { patient: { id: string } }) => m.patient.id)).not.toContain(notMine.id);
  });

  it('keeps search away from pharmacists, admins and patients', async () => {
    for (const role of ['pharmacist', 'admin', 'patient'] as const) {
      const u = await as(role);
      expect((await u.post('/api/v1/patients/search', { query: 'patients on metformin' })).status).toBe(403);
    }
    expect(calls).toHaveLength(0);
  });

  it('requires chart access to summarise, and audits the summary', async () => {
    const doctor = await as('doctor');
    const patient = await as('patient');
    expect((await doctor.post(`/api/v1/patients/${patient.id}/summary`)).status).toBe(404);
    expect(calls).toHaveLength(0);
    await linkByBooking(patient, doctor.id);
    const ok = await doctor.post(`/api/v1/patients/${patient.id}/summary`);
    expect(ok.status).toBe(200);
    expect(ok.body.narrative).toBe('Stable.');
    expect(await AuditEvent.exists({ action: 'chart.summarize', patient: patient.user._id })).toBeTruthy();
  });

  it('forwards prescription photos to OCR as raw image bytes and refuses other files', async () => {
    const pharmacist = await as('pharmacist');
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
    const res = await api()
      .post('/api/v1/ocr/prescription')
      .set('Authorization', `Bearer ${pharmacist.token}`)
      .set('Content-Type', 'image/jpeg')
      .send(jpeg);
    expect(res.status).toBe(200);
    expect(calls[0]).toMatchObject({ path: '/ocr/prescription', contentType: 'image/jpeg', body: jpeg.length });
    const pdf = await api().post('/api/v1/ocr/prescription').set('Authorization', `Bearer ${pharmacist.token}`).set('Content-Type', 'application/pdf').send('x');
    expect(pdf.status).toBe(415);
    const patient = await as('patient');
    const denied = await api().post('/api/v1/ocr/prescription').set('Authorization', `Bearer ${patient.token}`).set('Content-Type', 'image/jpeg').send(jpeg);
    expect(denied.status).toBe(403);
  });

  it('answers 503 rather than hanging when the ML service is down', async () => {
    server.close();
    const patient = await as('patient');
    const res = await patient.post('/api/v1/triage', { symptoms: 'itchy red scaly patches on my elbows' });
    expect(res.status).toBe(503);
    await new Promise<void>((r) => server.listen(4599, '127.0.0.1', r));
  });
});
