import { describe, expect, it } from 'vitest';
import { as, linkByBooking } from './helpers.js';

const amoxicillin = {
  medication: { name: 'Amoxicillin', strength: '500 mg', form: 'capsule' },
  sig: 'One capsule three times daily for 7 days',
  quantity: 21,
  refills: 1,
};

async function setup(allergies: object[] = []) {
  const patient = await as('patient', {
    patient: { dateOfBirth: new Date('1980-01-01'), allergies, conditions: ['Asthma'] },
  });
  const doctor = await as('doctor');
  const pharmacist = await as('pharmacist');
  await linkByBooking(patient, doctor.id);
  return { patient, doctor, pharmacist };
}

describe('prescribing', () => {
  it('stops a prescription that matches a recorded allergy until the doctor acknowledges it', async () => {
    const { patient, doctor } = await setup([{ substance: 'amoxicillin', severity: 'severe', reaction: 'Hives' }]);
    const blocked = await doctor.post(`/api/v1/patients/${patient.id}/prescriptions`, amoxicillin);
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.details.allergies[0].substance).toBe('amoxicillin');

    const overridden = await doctor.post(`/api/v1/patients/${patient.id}/prescriptions`, { ...amoxicillin, acknowledgeAllergy: true });
    expect(overridden.status).toBe(201);
    expect(overridden.body.allergyOverride).toBe(true);
  });

  it('catches allergies by drug class, not just by name', async () => {
    const { patient, doctor } = await setup([{ substance: 'Penicillin', severity: 'severe' }]);
    const res = await doctor.post(`/api/v1/patients/${patient.id}/prescriptions`, amoxicillin);
    expect(res.status).toBe(409);
    expect(res.body.error.details.allergies[0].via).toBe('penicillin');
    const unrelated = await doctor.post(`/api/v1/patients/${patient.id}/prescriptions`, {
      ...amoxicillin,
      medication: { name: 'Metformin', strength: '500 mg', form: 'tablet' },
    });
    expect(unrelated.status).toBe(201);
  });

  it('issues a readable Rx number and ignores a client-supplied prescriber', async () => {
    const { patient, doctor } = await setup();
    const other = await as('doctor');
    const res = await doctor.post(`/api/v1/patients/${patient.id}/prescriptions`, { ...amoxicillin, prescriber: other.id });
    expect(res.body.rxNumber).toMatch(/^RX-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/);
    expect(res.body.prescriber.id).toBe(doctor.id);
    expect(res.body.fillsRemaining).toBe(2);
  });

  it('only lets the prescriber cancel', async () => {
    const { patient, doctor } = await setup();
    const rx = await doctor.post(`/api/v1/patients/${patient.id}/prescriptions`, amoxicillin);
    const colleague = await as('doctor');
    await linkByBooking(patient, colleague.id, 5);
    const denied = await colleague.post(`/api/v1/patients/${patient.id}/prescriptions/${rx.body.id}/cancel`, { reason: 'Not needed' });
    expect(denied.status).toBe(403);
    const ok = await doctor.post(`/api/v1/patients/${patient.id}/prescriptions/${rx.body.id}/cancel`, { reason: 'Switched to azithromycin' });
    expect(ok.body.status).toBe('cancelled');
  });
});

describe('dispensing', () => {
  it('shows pharmacists allergies and date of birth, but nothing else from the chart', async () => {
    const { patient, doctor, pharmacist } = await setup([{ substance: 'penicillin', severity: 'severe' }]);
    const rx = await doctor.post(`/api/v1/patients/${patient.id}/prescriptions`, {
      ...amoxicillin,
      medication: { ...amoxicillin.medication, name: 'Ibuprofen' },
    });
    const res = await pharmacist.get(`/api/v1/pharmacy/prescriptions/${rx.body.rxNumber}`);
    expect(res.status).toBe(200);
    expect(res.body.patientSafety.allergies[0].substance).toBe('penicillin');
    expect(JSON.stringify(res.body)).not.toMatch(/Asthma/);
  });

  it('counts fills down and completes the prescription on the last one', async () => {
    const { patient, doctor, pharmacist } = await setup();
    const rx = await doctor.post(`/api/v1/patients/${patient.id}/prescriptions`, amoxicillin);
    const url = `/api/v1/pharmacy/prescriptions/${rx.body.rxNumber}/dispense`;
    const first = await pharmacist.post(url, { quantity: 21 });
    expect(first.body.fillsRemaining).toBe(1);
    const second = await pharmacist.post(url, { quantity: 21 });
    expect(second.body.status).toBe('completed');
    expect((await pharmacist.post(url, { quantity: 21 })).status).toBe(409);
  });

  it('never over-fills when several pharmacists dispense at the same moment', async () => {
    const { patient, doctor, pharmacist } = await setup();
    const rx = await doctor.post(`/api/v1/patients/${patient.id}/prescriptions`, { ...amoxicillin, refills: 0 });
    const url = `/api/v1/pharmacy/prescriptions/${rx.body.rxNumber}/dispense`;
    const results = await Promise.all(Array.from({ length: 5 }, () => pharmacist.post(url, { quantity: 21 })));
    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
  });

  it('refuses to dispense more than the prescribed quantity per fill', async () => {
    const { patient, doctor, pharmacist } = await setup();
    const rx = await doctor.post(`/api/v1/patients/${patient.id}/prescriptions`, amoxicillin);
    const res = await pharmacist.post(`/api/v1/pharmacy/prescriptions/${rx.body.rxNumber}/dispense`, { quantity: 500 });
    expect(res.status).toBe(409);
  });

  it('will not dispense a cancelled prescription', async () => {
    const { patient, doctor, pharmacist } = await setup();
    const rx = await doctor.post(`/api/v1/patients/${patient.id}/prescriptions`, amoxicillin);
    await doctor.post(`/api/v1/patients/${patient.id}/prescriptions/${rx.body.id}/cancel`, { reason: 'Wrong patient' });
    const res = await pharmacist.post(`/api/v1/pharmacy/prescriptions/${rx.body.rxNumber}/dispense`, { quantity: 21 });
    expect(res.status).toBe(409);
  });

  it('keeps the dispense endpoint away from doctors and patients', async () => {
    const { patient, doctor } = await setup();
    const rx = await doctor.post(`/api/v1/patients/${patient.id}/prescriptions`, amoxicillin);
    const url = `/api/v1/pharmacy/prescriptions/${rx.body.rxNumber}/dispense`;
    expect((await doctor.post(url, { quantity: 21 })).status).toBe(403);
    expect((await patient.post(url, { quantity: 21 })).status).toBe(403);
  });
});
