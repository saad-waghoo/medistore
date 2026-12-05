import { Router, type Request } from 'express';
import { Types } from 'mongoose';
import {
  VITAL_META,
  VITAL_TYPES,
  amendRecordSchema,
  breakGlassByEmailSchema,
  breakGlassSchema,
  cancelPrescriptionSchema,
  createPrescriptionSchema,
  createRecordSchema,
  createVitalSchema,
  findAllergyMatches,
  listQuerySchema,
  type Chart,
  type PatientListItem,
} from '@medistore/shared';
import { z } from 'zod';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { CareLink } from '../models/CareLink.js';
import { ClinicalRecord } from '../models/ClinicalRecord.js';
import { Vital } from '../models/Vital.js';
import { Prescription } from '../models/Prescription.js';
import { Appointment } from '../models/Appointment.js';
import { AuditEvent } from '../models/AuditEvent.js';
import { conflict, forbidden, notFound } from '../lib/errors.js';
import { parse } from '../lib/validate.js';
import { rxNumber } from '../lib/rx.js';
import * as serialize from '../lib/serialize.js';
import { audit } from '../services/audit.js';
import { activeLinkFilter, currentUser, requireChartAccess, requirePermission } from '../services/access.js';

export const patientsRouter = Router();

const USER_FIELDS = 'name email role';

/* ---------- Doctor's patient list ---------- */

patientsRouter.get('/', async (req, res) => {
  const user = await requirePermission(req, 'record:create'); // doctors only
  const { q } = parse(listQuerySchema, req.query);

  const links = await CareLink.find({ doctor: user._id, ...activeLinkFilter() }).lean();
  const linkByPatient = new Map<string, (typeof links)[number]>();
  for (const l of links) {
    const prev = linkByPatient.get(String(l.patient));
    // A permanent link outranks a temporary break-glass one.
    if (!prev || (prev.expiresAt && !l.expiresAt)) linkByPatient.set(String(l.patient), l);
  }

  const filter: Record<string, unknown> = { _id: { $in: [...linkByPatient.keys()] }, role: 'patient' };
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const patients = await User.find(filter).sort({ name: 1 }).lean();

  const upcoming = await Appointment.aggregate<{ _id: Types.ObjectId; next: Date }>([
    {
      $match: {
        doctor: user._id,
        patient: { $in: patients.map((p) => p._id) },
        status: { $in: ['requested', 'confirmed'] },
        startsAt: { $gte: new Date() },
      },
    },
    { $group: { _id: '$patient', next: { $min: '$startsAt' } } },
  ]);
  const nextByPatient = new Map(upcoming.map((u) => [String(u._id), u.next]));

  const items: PatientListItem[] = patients.map((p) => {
    const link = linkByPatient.get(String(p._id))!;
    return {
      ...serialize.userSummary(p),
      dateOfBirth: p.patient?.dateOfBirth?.toISOString() ?? null,
      sex: p.patient?.sex ?? 'unspecified',
      allergyCount: p.patient?.allergies?.length ?? 0,
      access: { source: link.source as 'appointment', expiresAt: link.expiresAt?.toISOString() ?? null },
      nextAppointmentAt: nextByPatient.get(String(p._id))?.toISOString() ?? null,
    };
  });
  res.json(items);
});

/* ---------- Chart summary ---------- */

patientsRouter.get('/:patientId', async (req, res) => {
  const { patientId } = req.params;
  const access = await requireChartAccess(req, patientId, 'chart.view');
  const patient = await User.findOne({ _id: patientId, role: 'patient' }).lean();
  if (!patient) throw notFound('Patient');

  const now = new Date();
  const [records, activePrescriptions, upcomingAppointments] = await Promise.all([
    ClinicalRecord.countDocuments({ patient: patientId }),
    Prescription.countDocuments({ patient: patientId, status: 'active', expiresAt: { $gt: now } }),
    Appointment.countDocuments({ patient: patientId, status: { $in: ['requested', 'confirmed'] }, startsAt: { $gte: now } }),
  ]);

  await audit(req, { action: 'chart.view', resourceType: 'chart', resourceId: patientId, patient: patientId });
  const chart: Chart = {
    patient: { ...serialize.userSummary(patient), ...serialize.patientProfile(patient.patient) },
    access: { source: access.source, expiresAt: access.expiresAt?.toISOString() ?? null },
    counts: { records, activePrescriptions, upcomingAppointments },
  };
  res.json(chart);
});

/* ---------- Break-glass emergency access ---------- */

async function grantBreakGlass(req: Request, doctorId: Types.ObjectId, patientId: string, reason: string) {
  const expiresAt = new Date(Date.now() + env.BREAK_GLASS_HOURS * 60 * 60 * 1000);
  await CareLink.create({ doctor: doctorId, patient: patientId, source: 'break_glass', reason, createdBy: doctorId, expiresAt });
  await audit(req, { action: 'chart.break_glass', resourceType: 'chart', resourceId: patientId, patient: patientId, reason });
  return { patientId, expiresAt: expiresAt.toISOString() };
}

patientsRouter.post('/:patientId/break-glass', async (req, res) => {
  const user = await requirePermission(req, 'chart:break-glass');
  const { patientId } = req.params;
  const { reason } = parse(breakGlassSchema, req.body);
  if (!Types.ObjectId.isValid(patientId) || !(await User.exists({ _id: patientId, role: 'patient' }))) {
    throw notFound('Patient');
  }
  res.status(201).json(await grantBreakGlass(req, user._id, patientId, reason));
});

/** Emergency lookup for a patient the doctor has no link to yet. Needs the exact email. */
patientsRouter.post('/break-glass', async (req, res) => {
  const user = await requirePermission(req, 'chart:break-glass');
  const { email, reason } = parse(breakGlassByEmailSchema, req.body);
  const patient = await User.findOne({ email, role: 'patient' }).select('_id').lean();
  if (!patient) {
    await audit(req, { action: 'chart.break_glass', resourceType: 'chart', outcome: 'denied', reason: 'no patient with that email' });
    throw notFound('Patient');
  }
  res.status(201).json(await grantBreakGlass(req, user._id, String(patient._id), reason));
});

/* ---------- Clinical records ---------- */

patientsRouter.get('/:patientId/records', async (req, res) => {
  const { patientId } = req.params;
  await requireChartAccess(req, patientId, 'records.list');
  const records = await ClinicalRecord.find({ patient: patientId })
    .sort({ occurredAt: -1 })
    .populate('author', USER_FIELDS)
    .populate('amendments.amendedBy', USER_FIELDS)
    .lean();
  await audit(req, { action: 'records.list', resourceType: 'record', patient: patientId });
  res.json(records.map(serialize.record));
});

patientsRouter.post('/:patientId/records', async (req, res) => {
  const user = await requirePermission(req, 'record:create');
  const { patientId } = req.params;
  await requireChartAccess(req, patientId, 'record.create');
  const input = parse(createRecordSchema, req.body);
  const created = await ClinicalRecord.create({ ...input, patient: patientId, author: user._id });
  await audit(req, { action: 'record.create', resourceType: 'record', resourceId: created._id, patient: patientId });
  const populated = await created.populate('author', USER_FIELDS);
  res.status(201).json(serialize.record(populated.toObject()));
});

patientsRouter.post('/:patientId/records/:recordId/amendments', async (req, res) => {
  const user = await requirePermission(req, 'record:amend');
  const { patientId, recordId } = req.params;
  await requireChartAccess(req, patientId, 'record.amend');
  const input = parse(amendRecordSchema, req.body);
  if (!Types.ObjectId.isValid(recordId)) throw notFound('Record');

  const record = await ClinicalRecord.findOne({ _id: recordId, patient: patientId });
  if (!record) throw notFound('Record');
  // Only the original author may amend their entry.
  if (String(record.author) !== String(user._id)) throw forbidden('Only the author can amend this record');

  record.amendments.push({ body: input.body, reason: input.reason, amendedBy: user._id, amendedAt: new Date() });
  await record.save();
  await audit(req, {
    action: 'record.amend',
    resourceType: 'record',
    resourceId: record._id,
    patient: patientId,
    reason: input.reason,
  });
  const populated = await ClinicalRecord.findById(record._id)
    .populate('author', USER_FIELDS)
    .populate('amendments.amendedBy', USER_FIELDS)
    .lean();
  res.json(serialize.record(populated));
});

/* ---------- Vitals ---------- */

const vitalsQuery = z.object({ type: z.enum(VITAL_TYPES).optional(), days: z.coerce.number().int().min(1).max(3650).default(365) });

patientsRouter.get('/:patientId/vitals', async (req, res) => {
  const { patientId } = req.params;
  await requireChartAccess(req, patientId, 'vitals.list');
  const { type, days } = parse(vitalsQuery, req.query);
  const vitals = await Vital.find({
    patient: patientId,
    ...(type ? { type } : {}),
    measuredAt: { $gte: new Date(Date.now() - days * 86_400_000) },
  })
    .sort({ measuredAt: 1 })
    .limit(2000)
    .lean();
  await audit(req, { action: 'vitals.list', resourceType: 'vital', patient: patientId });
  res.json(vitals.map(serialize.vital));
});

patientsRouter.post('/:patientId/vitals', async (req, res) => {
  const user = await requirePermission(req, 'vital:create');
  const { patientId } = req.params;
  await requireChartAccess(req, patientId, 'vital.create');
  const input = parse(createVitalSchema, req.body);
  const created = await Vital.create({
    patient: patientId,
    recordedBy: user._id,
    source: user.role === 'patient' ? 'patient' : 'clinician',
    type: input.type,
    value: input.value,
    value2: input.type === 'blood_pressure' ? input.value2 : undefined,
    unit: VITAL_META[input.type].unit,
    measuredAt: input.measuredAt ?? new Date(),
  });
  await audit(req, { action: 'vital.create', resourceType: 'vital', resourceId: created._id, patient: patientId });
  res.status(201).json(serialize.vital(created.toObject()));
});

/* ---------- Prescriptions ---------- */

patientsRouter.get('/:patientId/prescriptions', async (req, res) => {
  const { patientId } = req.params;
  await requireChartAccess(req, patientId, 'prescriptions.list');
  const items = await Prescription.find({ patient: patientId })
    .sort({ createdAt: -1 })
    .populate('patient', USER_FIELDS)
    .populate('prescriber', USER_FIELDS)
    .populate('dispenses.pharmacist', USER_FIELDS)
    .lean();
  await audit(req, { action: 'prescriptions.list', resourceType: 'prescription', patient: patientId });
  res.json(items.map(serialize.prescription));
});

patientsRouter.post('/:patientId/prescriptions', async (req, res) => {
  const user = await requirePermission(req, 'prescription:create');
  const { patientId } = req.params;
  await requireChartAccess(req, patientId, 'prescription.create');
  const input = parse(createPrescriptionSchema, req.body);

  const patient = await User.findById(patientId).lean();
  const matches = findAllergyMatches(input.medication.name, serialize.patientProfile(patient?.patient).allergies);
  if (matches.length && !input.acknowledgeAllergy) {
    const list = matches.map((m) => (m.via === 'name' ? m.substance : `${m.substance} (${m.via} class)`)).join(', ');
    throw conflict(`${patient?.name} has a recorded allergy to ${list}`, {
      allergies: matches,
    });
  }

  const created = await Prescription.create({
    rxNumber: rxNumber(),
    patient: patientId,
    prescriber: user._id,
    medication: input.medication,
    sig: input.sig,
    quantity: input.quantity,
    refills: input.refills,
    allergyOverride: matches.length > 0,
    expiresAt: new Date(Date.now() + input.daysValid * 86_400_000),
  });
  await audit(req, {
    action: 'prescription.create',
    resourceType: 'prescription',
    resourceId: created._id,
    patient: patientId,
    ...(matches.length ? { reason: `allergy override: ${matches.map((m) => m.substance).join(', ')}` } : {}),
  });
  const populated = await Prescription.findById(created._id)
    .populate('patient', USER_FIELDS)
    .populate('prescriber', USER_FIELDS)
    .lean();
  res.status(201).json(serialize.prescription(populated));
});

patientsRouter.post('/:patientId/prescriptions/:rxId/cancel', async (req, res) => {
  const user = await requirePermission(req, 'prescription:cancel');
  const { patientId, rxId } = req.params;
  await requireChartAccess(req, patientId, 'prescription.cancel');
  const { reason } = parse(cancelPrescriptionSchema, req.body);
  if (!Types.ObjectId.isValid(rxId)) throw notFound('Prescription');

  const rx = await Prescription.findOne({ _id: rxId, patient: patientId });
  if (!rx) throw notFound('Prescription');
  if (String(rx.prescriber) !== String(user._id)) throw forbidden('Only the prescriber can cancel this');
  if (rx.status !== 'active') throw conflict(`This prescription is already ${rx.status}`);

  rx.status = 'cancelled';
  rx.cancelReason = reason;
  await rx.save();
  await audit(req, { action: 'prescription.cancel', resourceType: 'prescription', resourceId: rx._id, patient: patientId, reason });
  const populated = await Prescription.findById(rx._id)
    .populate('patient', USER_FIELDS)
    .populate('prescriber', USER_FIELDS)
    .populate('dispenses.pharmacist', USER_FIELDS)
    .lean();
  res.json(serialize.prescription(populated));
});

/* ---------- Patient's own access log ---------- */

patientsRouter.get('/:patientId/access-log', async (req, res) => {
  const user = currentUser(req);
  const { patientId } = req.params;
  // Only the patient themselves: "who has looked at my records?"
  if (user.role !== 'patient' || String(user._id) !== patientId) throw notFound('Patient');
  const events = await AuditEvent.find({
    patient: patientId,
    actor: { $ne: user._id },
    outcome: 'success',
  })
    .sort({ at: -1 })
    .limit(200)
    .populate('actor', USER_FIELDS)
    .lean();
  // Staff IP addresses are for administrators, not patients.
  res.json(events.map((e) => ({ ...serialize.audit(e), ip: undefined })));
});
