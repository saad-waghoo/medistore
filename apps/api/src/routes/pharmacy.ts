import { Router } from 'express';
import { z } from 'zod';
import { dispenseSchema, type PharmacyPrescription } from '@medistore/shared';
import { Prescription } from '../models/Prescription.js';
import { User } from '../models/User.js';
import { conflict, notFound } from '../lib/errors.js';
import { parse } from '../lib/validate.js';
import * as serialize from '../lib/serialize.js';
import { audit } from '../services/audit.js';
import { requirePermission } from '../services/access.js';

/**
 * Pharmacists work from prescriptions, not charts. They see the order plus the
 * two patient facts they need to dispense safely (date of birth for identity,
 * allergies for safety) and nothing else from the medical record.
 */
export const pharmacyRouter = Router();

const USER_FIELDS = 'name email role';
const RX_PATTERN = /^RX-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function withSafety(rx: any): PharmacyPrescription {
  return {
    ...serialize.prescription(rx),
    patientSafety: {
      dateOfBirth: rx.patient?.patient?.dateOfBirth ? new Date(rx.patient.patient.dateOfBirth).toISOString() : null,
      allergies: serialize.patientProfile(rx.patient?.patient).allergies,
    },
  };
}

const findByRx = (rxNumber: string) =>
  Prescription.findOne({ rxNumber })
    .populate('patient', 'name email role patient.dateOfBirth patient.allergies')
    .populate('prescriber', USER_FIELDS)
    .populate('dispenses.pharmacist', USER_FIELDS);

const queueQuery = z.object({ q: z.string().trim().max(100).optional() });

pharmacyRouter.get('/queue', async (req, res) => {
  await requirePermission(req, 'pharmacy:queue');
  const { q } = parse(queueQuery, req.query);

  const filter: Record<string, unknown> = {
    status: 'active',
    expiresAt: { $gt: new Date() },
    $expr: { $lt: ['$fillsUsed', { $add: ['$refills', 1] }] },
  };
  if (q) {
    const upper = q.toUpperCase();
    if (RX_PATTERN.test(upper)) {
      filter.rxNumber = upper;
    } else {
      const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      const patients = await User.find({ role: 'patient', name: rx }).select('_id').limit(50).lean();
      filter.patient = { $in: patients.map((p) => p._id) };
    }
  }

  const items = await Prescription.find(filter)
    .sort({ createdAt: 1 })
    .limit(100)
    .populate('patient', 'name email role patient.dateOfBirth patient.allergies')
    .populate('prescriber', USER_FIELDS)
    .populate('dispenses.pharmacist', USER_FIELDS)
    .lean();
  await audit(req, { action: 'pharmacy.queue', resourceType: 'prescription', ...(q ? { reason: `search: ${q}` } : {}) });
  res.json(items.map(withSafety));
});

pharmacyRouter.get('/prescriptions/:rxNumber', async (req, res) => {
  await requirePermission(req, 'pharmacy:queue');
  const rxNumber = req.params.rxNumber.toUpperCase();
  if (!RX_PATTERN.test(rxNumber)) throw notFound('Prescription');
  const rx = await findByRx(rxNumber).lean();
  if (!rx) throw notFound('Prescription');
  await audit(req, { action: 'prescription.view', resourceType: 'prescription', resourceId: rx._id, patient: rx.patient?._id });
  res.json(withSafety(rx));
});

pharmacyRouter.post('/prescriptions/:rxNumber/dispense', async (req, res) => {
  const user = await requirePermission(req, 'prescription:dispense');
  const rxNumber = req.params.rxNumber.toUpperCase();
  const { quantity, notes } = parse(dispenseSchema, req.body);
  if (!RX_PATTERN.test(rxNumber)) throw notFound('Prescription');

  const existing = await Prescription.findOne({ rxNumber }).lean();
  if (!existing) throw notFound('Prescription');
  if (existing.status !== 'active') throw conflict(`This prescription is ${existing.status}`);
  if (existing.expiresAt.getTime() < Date.now()) throw conflict('This prescription has expired');
  if (quantity > existing.quantity) throw conflict(`Each fill is at most ${existing.quantity} units`);

  // Atomic: the fill counter is checked and incremented in one operation, so two
  // pharmacists clicking "dispense" at once can never over-fill a prescription.
  const updated = await Prescription.findOneAndUpdate(
    {
      _id: existing._id,
      status: 'active',
      expiresAt: { $gt: new Date() },
      $expr: { $lt: ['$fillsUsed', { $add: ['$refills', 1] }] },
    },
    {
      $inc: { fillsUsed: 1 },
      $push: { dispenses: { pharmacist: user._id, quantity, notes, dispensedAt: new Date() } },
    },
    { new: true },
  );
  if (!updated) throw conflict('No fills remain on this prescription');
  if (updated.fillsUsed >= updated.refills + 1) {
    updated.status = 'completed';
    await updated.save();
  }

  await audit(req, {
    action: 'prescription.dispense',
    resourceType: 'prescription',
    resourceId: updated._id,
    patient: updated.patient,
    reason: `qty ${quantity}`,
  });
  const populated = await findByRx(rxNumber).lean();
  res.json(withSafety(populated));
});
