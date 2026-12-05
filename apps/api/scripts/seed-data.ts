/**
 * Demo dataset: four roles, realistic charts, six months of vitals with real
 * trends, prescriptions mid-way through their refills, and an access history.
 * Every account uses DEMO_PASSWORD.
 */
import mongoose from 'mongoose';
import { VITAL_META, type VitalType } from '@medistore/shared';
import { User } from '../src/models/User.js';
import { CareLink } from '../src/models/CareLink.js';
import { Appointment } from '../src/models/Appointment.js';
import { ClinicalRecord } from '../src/models/ClinicalRecord.js';
import { Vital } from '../src/models/Vital.js';
import { Prescription } from '../src/models/Prescription.js';
import { AuditEvent } from '../src/models/AuditEvent.js';
import { hashPassword } from '../src/lib/password.js';
import { rxNumber } from '../src/lib/rx.js';

export const DEMO_PASSWORD = 'MediStore-Demo1';

const DAY = 86_400_000;
// Clinic hours are in the server's local time zone (yours, when running locally).
const onWeekday = (d: Date, direction: 1 | -1) => {
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + direction);
  return d;
};
const daysAgo = (n: number, hour = 10) => {
  const d = new Date(Date.now() - n * DAY);
  d.setHours(hour, 0, 0, 0);
  return onWeekday(d, -1);
};
const daysAhead = (n: number, hour = 10, minute = 0) => {
  const d = new Date(Date.now() + n * DAY);
  d.setHours(hour, minute, 0, 0);
  return onWeekday(d, 1);
};
/** Today at a given time, so the doctor's "Today" view always has a list to demo. */
const todayAt = (hour: number, minute = 0) => {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return d;
};

/** Deterministic noise so the demo looks the same on every run. */
function noise(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x) - 0.5;
}

export async function seed() {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.syncIndexes();
  const passwordHash = await hashPassword(DEMO_PASSWORD);

  const staff = (name: string, email: string, role: 'doctor' | 'pharmacist' | 'admin', extra = {}) =>
    User.create({ name, email, role, passwordHash, lastLoginAt: daysAgo(1), staff: extra });

  const admin = await staff('Priya Raman', 'admin@medistore.dev', 'admin');
  const drChen = await staff('Dr. Elena Chen', 'dr.chen@medistore.dev', 'doctor', {
    specialty: 'Primary care',
    licenseNumber: 'MD-48213',
  });
  const drOkafor = await staff('Dr. Tobi Okafor', 'dr.okafor@medistore.dev', 'doctor', {
    specialty: 'Cardiology',
    licenseNumber: 'MD-55190',
  });
  const drSilva = await staff('Dr. Marco Silva', 'dr.silva@medistore.dev', 'doctor', {
    specialty: 'Pulmonology',
    licenseNumber: 'MD-60127',
  });
  // One doctor per specialty the symptom triage can recommend.
  const specialists: [string, string, string][] = [
    ['Dr. Amara Nwosu', 'dr.nwosu@medistore.dev', 'Dermatology'],
    ['Dr. Kenji Watanabe', 'dr.watanabe@medistore.dev', 'Gastroenterology'],
    ['Dr. Leila Haddad', 'dr.haddad@medistore.dev', 'Neurology'],
    ['Dr. Sofia Marin', 'dr.marin@medistore.dev', 'Endocrinology'],
    ['Dr. Ravi Menon', 'dr.menon@medistore.dev', 'Orthopedics'],
    ['Dr. Ines Rossi', 'dr.rossi@medistore.dev', 'Infectious disease'],
    ['Dr. Felix Berg', 'dr.berg@medistore.dev', 'Urology'],
    ['Dr. Hana Kim', 'dr.kim@medistore.dev', 'Allergy and immunology'],
  ];
  for (const [name, email, specialty] of specialists) {
    await staff(name, email, 'doctor', { specialty, licenseNumber: `MD-${60200 + specialists.findIndex((s) => s[1] === email)}` });
  }
  const pharmacist = await staff('Sam Rivera', 'pharmacy@medistore.dev', 'pharmacist', {
    licenseNumber: 'RPH-20931',
  });

  const patient = (name: string, email: string, profile: object, createdDaysAgo: number) =>
    User.create({
      name,
      email,
      role: 'patient',
      passwordHash,
      patient: profile,
      lastLoginAt: daysAgo(0),
      createdAt: daysAgo(createdDaysAgo),
    });

  const maya = await patient(
    'Maya Patel',
    'maya@medistore.dev',
    {
      dateOfBirth: new Date('1979-08-14'),
      sex: 'female',
      bloodType: 'B+',
      phone: '(415) 555-0142',
      address: '1820 Valencia St, San Francisco, CA',
      allergies: [
        { substance: 'Penicillin', reaction: 'Hives and facial swelling', severity: 'severe' },
        { substance: 'Sulfamethoxazole', reaction: 'Rash', severity: 'moderate' },
      ],
      conditions: ['Type 2 diabetes', 'Hypertension'],
      emergencyContact: { name: 'Arjun Patel', relationship: 'Spouse', phone: '(415) 555-0177' },
    },
    200,
  );
  const james = await patient(
    'James Whitaker',
    'james@medistore.dev',
    {
      dateOfBirth: new Date('1994-03-02'),
      sex: 'male',
      bloodType: 'O-',
      phone: '(628) 555-0119',
      allergies: [{ substance: 'Ibuprofen', reaction: 'Bronchospasm', severity: 'severe' }],
      conditions: ['Moderate persistent asthma'],
      emergencyContact: { name: 'Claire Whitaker', relationship: 'Sister', phone: '(628) 555-0150' },
    },
    120,
  );
  const rosa = await patient(
    'Rosa Delgado',
    'rosa@medistore.dev',
    {
      dateOfBirth: new Date('1958-11-21'),
      sex: 'female',
      bloodType: 'A+',
      phone: '(510) 555-0163',
      allergies: [],
      conditions: ['Atrial fibrillation', 'Osteoarthritis'],
      emergencyContact: { name: 'Luis Delgado', relationship: 'Son', phone: '(510) 555-0108' },
    },
    60,
  );
  // A handful of quieter accounts so lists and stats aren't empty.
  const extras = await Promise.all(
    [
      ['Noah Fischer', 'noah@medistore.dev', 25],
      ['Aiko Tanaka', 'aiko@medistore.dev', 14],
      ['Daniel Mensah', 'daniel@medistore.dev', 6],
      ['Grace Kim', 'grace@medistore.dev', 2],
    ].map(([name, email, d]) =>
      patient(String(name), String(email), { dateOfBirth: new Date('1990-01-01'), sex: 'unspecified' }, Number(d)),
    ),
  );

  /* Care links */
  await CareLink.insertMany([
    { patient: maya._id, doctor: drChen._id, source: 'appointment' },
    { patient: maya._id, doctor: drOkafor._id, source: 'admin', createdBy: admin._id },
    { patient: james._id, doctor: drSilva._id, source: 'appointment' },
    { patient: james._id, doctor: drChen._id, source: 'appointment' },
    { patient: rosa._id, doctor: drOkafor._id, source: 'appointment' },
    { patient: rosa._id, doctor: drChen._id, source: 'appointment' },
  ]);

  /* Appointments */
  const appt = (p: typeof maya, d: typeof drChen, startsAt: Date, reason: string, status: string, cancelReason?: string) => ({
    patient: p._id,
    doctor: d._id,
    startsAt,
    endsAt: new Date(startsAt.getTime() + 30 * 60_000),
    reason,
    status,
    cancelReason,
    bookedBy: p._id,
  });
  await Appointment.insertMany([
    appt(maya, drChen, daysAgo(150, 9), 'New patient visit', 'completed'),
    appt(maya, drChen, daysAgo(90, 11), 'Diabetes follow-up', 'completed'),
    appt(maya, drOkafor, daysAgo(45, 14), 'Blood pressure review', 'completed'),
    appt(maya, drChen, daysAgo(21, 10), 'Quarterly diabetes check', 'no_show'),
    appt(maya, drChen, daysAhead(2, 10, 30), 'Quarterly diabetes check (rescheduled)', 'confirmed'),
    appt(maya, drOkafor, daysAhead(9, 15, 30), 'Echocardiogram results', 'requested'),
    appt(james, drSilva, daysAgo(60, 13), 'Asthma flare after a cold', 'completed'),
    appt(james, drChen, daysAgo(10, 11), 'Annual physical', 'cancelled', 'Work travel'),
    appt(james, drSilva, daysAhead(1, 9), 'Spirometry recheck', 'confirmed'),
    appt(james, drChen, daysAhead(5, 14), 'Annual physical', 'requested'),
    appt(james, drChen, todayAt(9, 30), 'Wheeze worse at night', 'confirmed'),
    appt(rosa, drChen, todayAt(11), 'Knee pain, review X-ray', 'confirmed'),
    appt(maya, drChen, todayAt(15, 30), 'Foot check (diabetes)', 'confirmed'),
    appt(rosa, drOkafor, daysAgo(30, 15), 'Palpitations', 'completed'),
    appt(rosa, drOkafor, daysAhead(3, 16), 'Anticoagulation review', 'confirmed'),
  ]);

  /* Clinical records */
  const rec = (p: typeof maya, author: typeof drChen, d: number, kind: string, title: string, body: string, code?: string) => ({
    patient: p._id,
    author: author._id,
    kind,
    title,
    body,
    code,
    occurredAt: daysAgo(d, 16),
    createdAt: daysAgo(d, 16),
  });
  const records = await ClinicalRecord.insertMany([
    rec(maya, drChen, 150, 'diagnosis', 'Type 2 diabetes mellitus', 'HbA1c 8.1% on two occasions. Fasting glucose 168 mg/dL. Starting metformin and lifestyle program; dietitian referral placed.', 'E11.9'),
    rec(maya, drChen, 150, 'diagnosis', 'Essential hypertension', 'Average home BP 148/94 over two weeks. No end-organ damage on exam. Start lisinopril 10 mg.', 'I10'),
    rec(maya, drChen, 149, 'lab_result', 'Comprehensive metabolic panel', 'Na 139, K 4.3, Cr 0.8, eGFR >90. LFTs within normal limits. Lipids: LDL 131, HDL 46, TG 190.'),
    rec(maya, drChen, 90, 'visit_note', 'Diabetes follow-up', 'Tolerating metformin with mild GI upset in week one, now resolved. Walking 30 min most days. Weight down 2.4 kg. HbA1c 7.4%. Continue current plan.'),
    rec(maya, drOkafor, 45, 'imaging', 'Transthoracic echocardiogram', 'Normal LV size and function, EF 60%. Mild concentric LVH consistent with hypertension. No significant valvular disease.'),
    rec(maya, drOkafor, 45, 'visit_note', 'Cardiology consult', 'BP improved to 132/84 on lisinopril. Mild LVH on echo. Target <130/80; increase lisinopril to 20 mg. Recheck in 3 months.'),
    rec(maya, drChen, 30, 'immunization', 'Influenza vaccine', 'Quadrivalent inactivated, 0.5 mL IM left deltoid. Lot FL4821. No immediate reaction.'),
    rec(james, drSilva, 60, 'diagnosis', 'Moderate persistent asthma', 'Symptoms 3–4 days/week, night waking twice monthly. FEV1 72% predicted, 14% reversibility. Step up to ICS/LABA.', 'J45.40'),
    rec(james, drSilva, 60, 'procedure', 'Spirometry', 'Pre-bronchodilator FEV1 2.91 L (72%), post 3.32 L. FEV1/FVC 0.68. Consistent with reversible obstruction.'),
    rec(rosa, drOkafor, 30, 'diagnosis', 'Paroxysmal atrial fibrillation', 'Holter shows 6% AF burden. CHA2DS2-VASc 3. Starting apixaban 5 mg BID and metoprolol for rate control.', 'I48.0'),
    rec(rosa, drOkafor, 30, 'lab_result', 'Thyroid and renal function', 'TSH 2.1. Creatinine 0.9, eGFR 68. CBC normal. Safe to start apixaban at standard dose.'),
  ]);
  // One amended record, to show the append-only history.
  const echo = records[5]!;
  await ClinicalRecord.updateOne(
    { _id: echo._id },
    {
      $push: {
        amendments: {
          body: 'BP improved to 132/84 on lisinopril. Mild LVH on echo. Target <130/80; increase lisinopril to 20 mg daily. Recheck BP and potassium in 3 months.',
          reason: 'Added potassium monitoring to plan',
          amendedBy: drOkafor._id,
          amendedAt: daysAgo(44, 9),
        },
      },
    },
  );

  /* Vitals: weekly readings over six months, with the trends the notes describe */
  const vitals: object[] = [];
  const add = (p: typeof maya, type: VitalType, d: number, value: number, value2?: number, source = 'patient') =>
    vitals.push({
      patient: p._id,
      recordedBy: source === 'patient' ? p._id : drChen._id,
      source,
      type,
      value: Math.round(value * 10) / 10,
      ...(value2 !== undefined ? { value2: Math.round(value2) } : {}),
      unit: VITAL_META[type].unit,
      measuredAt: daysAgo(d, 8),
    });
  for (let w = 26; w >= 0; w--) {
    const d = w * 7;
    const progress = (26 - w) / 26; // 0 → 1 over six months
    add(maya, 'blood_pressure', d, 149 - 21 * progress + noise(w) * 6, 95 - 13 * progress + noise(w + 50) * 4);
    add(maya, 'glucose', d, 172 - 54 * progress + noise(w + 100) * 14);
    add(maya, 'weight', d, 84.6 - 4.8 * progress + noise(w + 150) * 0.5);
    add(maya, 'heart_rate', d, 81 - 7 * progress + noise(w + 200) * 4);
    add(james, 'spo2', d, 95 + 3 * progress + noise(w + 250) * 1.2);
    add(james, 'heart_rate', d, 74 + noise(w + 300) * 6);
    add(rosa, 'heart_rate', d, (w > 4 ? 96 : 72) + noise(w + 350) * (w > 4 ? 14 : 5));
    add(rosa, 'blood_pressure', d, 138 + noise(w + 400) * 8, 84 + noise(w + 450) * 5);
  }
  await Vital.insertMany(vitals);

  /* Prescriptions */
  const rx = (
    p: typeof maya,
    by: typeof drChen,
    d: number,
    medication: object,
    sig: string,
    quantity: number,
    refills: number,
    fills: number,
    extra: object = {},
  ) => ({
    rxNumber: rxNumber(),
    patient: p._id,
    prescriber: by._id,
    medication,
    sig,
    quantity,
    refills,
    fillsUsed: fills,
    status: fills >= refills + 1 ? 'completed' : 'active',
    expiresAt: new Date(daysAgo(d).getTime() + 365 * DAY),
    dispenses: Array.from({ length: fills }, (_, i) => ({
      pharmacist: pharmacist._id,
      quantity,
      dispensedAt: daysAgo(d - i * 30, 12),
    })),
    createdAt: daysAgo(d, 16),
    ...extra,
  });
  await Prescription.insertMany([
    rx(maya, drChen, 150, { name: 'Metformin', strength: '500 mg', form: 'tablet' }, 'Take 1 tablet by mouth twice daily with meals', 60, 5, 5),
    rx(maya, drOkafor, 45, { name: 'Lisinopril', strength: '20 mg', form: 'tablet' }, 'Take 1 tablet by mouth once daily in the morning', 30, 5, 2),
    rx(maya, drChen, 150, { name: 'Lisinopril', strength: '10 mg', form: 'tablet' }, 'Take 1 tablet by mouth once daily', 30, 3, 3, {
      status: 'cancelled',
      cancelReason: 'Dose increased to 20 mg by cardiology',
    }),
    rx(maya, drChen, 90, { name: 'Atorvastatin', strength: '20 mg', form: 'tablet' }, 'Take 1 tablet by mouth at bedtime', 30, 11, 0),
    rx(james, drSilva, 60, { name: 'Budesonide/formoterol', strength: '160/4.5 mcg', form: 'inhaler' }, 'Inhale 2 puffs twice daily. Rinse mouth after use.', 1, 5, 2),
    rx(james, drSilva, 60, { name: 'Albuterol', strength: '90 mcg', form: 'inhaler' }, 'Inhale 2 puffs every 4–6 hours as needed for wheeze', 1, 2, 1),
    rx(rosa, drOkafor, 30, { name: 'Apixaban', strength: '5 mg', form: 'tablet' }, 'Take 1 tablet by mouth twice daily. Do not skip doses.', 60, 5, 1),
    rx(rosa, drOkafor, 30, { name: 'Metoprolol succinate', strength: '25 mg', form: 'tablet' }, 'Take 1 tablet by mouth once daily', 30, 5, 0),
  ]);

  /* Access history, so the audit views have something to show */
  const ev = (actor: typeof maya | null, actorRole: string, action: string, patientId: unknown, d: number, extra: object = {}) => ({
    actor: actor?._id ?? null,
    actorRole,
    action,
    resourceType: action.split('.')[0],
    patient: patientId,
    outcome: 'success',
    ip: '10.0.4.' + Math.floor(20 + Math.abs(noise(d)) * 200),
    at: new Date(Date.now() - d * DAY),
    ...extra,
  });
  await AuditEvent.insertMany([
    ev(drChen, 'doctor', 'chart.view', maya._id, 90.1),
    ev(drChen, 'doctor', 'records.list', maya._id, 90.09),
    ev(drOkafor, 'doctor', 'chart.view', maya._id, 45.2),
    ev(drOkafor, 'doctor', 'record.create', maya._id, 45.18),
    ev(drOkafor, 'doctor', 'record.amend', maya._id, 44.3, { reason: 'Added potassium monitoring to plan' }),
    ev(pharmacist, 'pharmacist', 'prescription.dispense', maya._id, 15.2, { reason: 'qty 30' }),
    ev(drSilva, 'doctor', 'chart.break_glass', rosa._id, 8.4, {
      reason: 'Rosa presented to ED with chest pain; needed anticoagulant history before procedure',
    }),
    ev(drSilva, 'doctor', 'chart.view', rosa._id, 8.39),
    ev(drOkafor, 'doctor', 'records.list', james._id, 0.9, { outcome: 'denied', reason: 'no active care link' }),
    ev(null, 'anonymous', 'auth.login', null, 0.3, { outcome: 'denied', reason: 'unknown email', resourceType: 'session' }),
    ev(null, 'anonymous', 'auth.login', null, 0.29, { outcome: 'denied', reason: 'unknown email', resourceType: 'session' }),
  ]);

  const imported = await importSynthea(drChen._id, passwordHash);

  return {
    users: 5 + specialists.length + 3 + extras.length + imported,
    password: DEMO_PASSWORD,
    accounts: {
      admin: admin.email,
      doctor: drChen.email,
      cardiologist: drOkafor.email,
      pharmacist: pharmacist.email,
      patient: maya.email,
    },
  };
}

/* ---------------------------------------------------------------- Synthea import */

interface SyntheaPatient {
  name: string;
  sex: 'female' | 'male';
  birthDate: string;
  conditions: string[];
  allergies: string[];
  medications: { name: string; strength: string; form: string; daysAgo: number }[];
  vitals: Record<string, { daysAgo: number; value: number }[]>;
  notes: { daysAgo: number; title: string; text: string }[];
}

/**
 * Bring in synthetic Synthea patients (exported by ml/scripts/export_demo_patients.py)
 * as Dr. Chen's panel, so plain-English search has a realistic population to search.
 */
async function importSynthea(doctorId: mongoose.Types.ObjectId, passwordHash: string): Promise<number> {
  const { readFile } = await import('node:fs/promises');
  const { fileURLToPath } = await import('node:url');
  let data: { patients: SyntheaPatient[] };
  try {
    data = JSON.parse(await readFile(fileURLToPath(new URL('./synthea-demo.json', import.meta.url)), 'utf8'));
  } catch {
    return 0; // optional: the demo works without it
  }
  const ago = (days: number, hour = 10) => {
    const d = new Date(Date.now() - days * DAY);
    d.setHours(hour, 0, 0, 0);
    return d;
  };
  let n = 0;
  for (const p of data.patients) {
    n += 1;
    const slug = p.name.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '');
    const user = await User.create({
      name: p.name,
      email: `${slug}.${n}@synthea.example`,
      role: 'patient',
      passwordHash,
      patient: {
        dateOfBirth: new Date(p.birthDate),
        sex: p.sex,
        conditions: p.conditions.map((c) => c[0]!.toUpperCase() + c.slice(1)),
        allergies: p.allergies.map((substance) => ({ substance, reaction: '', severity: 'moderate' })),
      },
      createdAt: ago(400 + n),
    });
    await CareLink.create({ patient: user._id, doctor: doctorId, source: 'admin' });

    const vitals: object[] = [];
    const bp = new Map<number, { s?: number; d?: number }>();
    for (const r of p.vitals.systolic ?? []) bp.set(r.daysAgo, { ...bp.get(r.daysAgo), s: r.value });
    for (const r of p.vitals.diastolic ?? []) bp.set(r.daysAgo, { ...bp.get(r.daysAgo), d: r.value });
    for (const [daysAgo, v] of bp) {
      if (v.s && v.d) vitals.push({ patient: user._id, recordedBy: doctorId, source: 'clinician', type: 'blood_pressure', value: v.s, value2: v.d, unit: 'mmHg', measuredAt: ago(daysAgo) });
    }
    for (const [key, type] of [['glucose', 'glucose'], ['weight', 'weight'], ['heart_rate', 'heart_rate']] as const) {
      for (const r of p.vitals[key] ?? []) {
        vitals.push({ patient: user._id, recordedBy: doctorId, source: 'clinician', type, value: r.value, unit: VITAL_META[type].unit, measuredAt: ago(r.daysAgo) });
      }
    }
    if (vitals.length) await Vital.insertMany(vitals);

    if (p.medications.length) {
      await Prescription.insertMany(
        p.medications.map((m) => ({
          rxNumber: rxNumber(),
          patient: user._id,
          prescriber: doctorId,
          medication: { name: m.name, strength: m.strength, form: m.form },
          sig: 'Take as directed',
          quantity: 30,
          refills: 5,
          fillsUsed: 1,
          expiresAt: new Date(Date.now() + 200 * DAY),
          createdAt: ago(Math.min(m.daysAgo, 300)),
        })),
      );
    }
    if (p.notes.length) {
      await ClinicalRecord.insertMany(
        p.notes.map((note) => ({ patient: user._id, author: doctorId, kind: 'visit_note', title: note.title, body: note.text, occurredAt: ago(note.daysAgo, 11), createdAt: ago(note.daysAgo, 11) })),
      );
    }
  }
  return n;
}
