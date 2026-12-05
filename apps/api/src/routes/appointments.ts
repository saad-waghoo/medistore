import { Router } from 'express';
import { Types } from 'mongoose';
import { z } from 'zod';
import {
  APPOINTMENT_TRANSITIONS,
  SLOT_MINUTES,
  bookAppointmentSchema,
  busyQuerySchema,
  updateAppointmentStatusSchema,
  type AppointmentStatus,
  type DoctorDirectoryEntry,
} from '@medistore/shared';
import { Appointment } from '../models/Appointment.js';
import { CareLink } from '../models/CareLink.js';
import { User } from '../models/User.js';
import { badRequest, conflict, forbidden, notFound } from '../lib/errors.js';
import { parse } from '../lib/validate.js';
import * as serialize from '../lib/serialize.js';
import { audit } from '../services/audit.js';
import { currentUser, requireChartAccess, requirePermission } from '../services/access.js';

const ACTIVE: AppointmentStatus[] = ['requested', 'confirmed'];
const MAX_DAYS_AHEAD = 90;

/* ---------- Doctor directory (for booking) ---------- */

export const doctorsRouter = Router();

doctorsRouter.get('/', async (_req, res) => {
  const doctors = await User.find({ role: 'doctor', status: 'active' }).sort({ name: 1 }).lean();
  const items: DoctorDirectoryEntry[] = doctors.map((d) => ({
    id: String(d._id),
    name: d.name,
    specialty: d.staff?.specialty ?? 'General practice',
  }));
  res.json(items);
});

doctorsRouter.get('/:doctorId/busy', async (req, res) => {
  const { doctorId } = req.params;
  const { from, to } = parse(busyQuerySchema, req.query);
  if (!Types.ObjectId.isValid(doctorId)) throw notFound('Doctor');
  const taken = await Appointment.find({
    doctor: doctorId,
    status: { $in: ACTIVE },
    startsAt: { $gte: from, $lt: to },
  })
    .select('startsAt')
    .lean();
  // Only times, never who or why.
  res.json(taken.map((a) => a.startsAt.toISOString()));
});

/* ---------- Appointments ---------- */

export const appointmentsRouter = Router();

const listQuery = z.object({
  when: z.enum(['upcoming', 'past', 'all']).default('upcoming'),
  status: z.enum(['requested', 'confirmed', 'completed', 'cancelled', 'no_show']).optional(),
});

const populateAll = <T>(q: T) =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (q as any).populate('patient', 'name email role').populate('doctor', 'name email role staff');

appointmentsRouter.get('/', async (req, res) => {
  const user = await requirePermission(req, 'appointment:read');
  const { when, status } = parse(listQuery, req.query);

  const filter: Record<string, unknown> = {};
  if (user.role === 'patient') filter.patient = user._id;
  if (user.role === 'doctor') filter.doctor = user._id;
  if (status) filter.status = status;
  if (when === 'upcoming') filter.startsAt = { $gte: new Date(Date.now() - SLOT_MINUTES * 60_000) };
  if (when === 'past') filter.startsAt = { $lt: new Date() };

  const items = await populateAll(
    Appointment.find(filter)
      .sort({ startsAt: when === 'past' ? -1 : 1 })
      .limit(500),
  ).lean();
  res.json(items.map(serialize.appointment));
});

appointmentsRouter.post('/', async (req, res) => {
  const user = await requirePermission(req, 'appointment:book');
  const input = parse(bookAppointmentSchema, req.body);

  // Who is the appointment for, and with whom? Derived from the caller, not trusted from the body.
  let patientId: string;
  if (user.role === 'patient') {
    patientId = String(user._id);
  } else {
    if (input.doctorId !== String(user._id)) throw forbidden('Doctors can only book into their own schedule');
    if (!input.patientId) throw badRequest('Choose a patient', { fields: { patientId: 'Required' } });
    await requireChartAccess(req, input.patientId, 'appointment.book');
    patientId = input.patientId;
  }

  const doctor = await User.findOne({ _id: input.doctorId, role: 'doctor', status: 'active' }).lean();
  if (!doctor) throw notFound('Doctor');

  const start = input.startsAt;
  if (start.getUTCSeconds() !== 0 || start.getUTCMilliseconds() !== 0 || start.getUTCMinutes() % SLOT_MINUTES !== 0) {
    throw badRequest(`Appointments start on ${SLOT_MINUTES}-minute boundaries`);
  }
  if (start.getTime() > Date.now() + MAX_DAYS_AHEAD * 86_400_000) {
    throw badRequest(`You can book up to ${MAX_DAYS_AHEAD} days ahead`);
  }
  const end = new Date(start.getTime() + SLOT_MINUTES * 60_000);

  const clash = await Appointment.exists({ patient: patientId, status: { $in: ACTIVE }, startsAt: start });
  if (clash) throw conflict('You already have an appointment at that time');

  let created;
  try {
    created = await Appointment.create({
      patient: patientId,
      doctor: doctor._id,
      startsAt: start,
      endsAt: end,
      reason: input.reason,
      // A doctor scheduling their own patient needs no confirmation step.
      status: user.role === 'doctor' ? 'confirmed' : 'requested',
      bookedBy: user._id,
    });
  } catch (err) {
    if ((err as { code?: number }).code === 11000) throw conflict('That slot was just taken. Pick another time.');
    throw err;
  }

  // Booking is what gives the doctor access to the chart.
  await CareLink.updateOne(
    { doctor: doctor._id, patient: patientId, source: 'appointment' },
    { $setOnInsert: { createdBy: user._id, expiresAt: null }, $set: { revokedAt: null } },
    { upsert: true },
  );

  await audit(req, { action: 'appointment.book', resourceType: 'appointment', resourceId: created._id, patient: patientId });
  const populated = await populateAll(Appointment.findById(created._id)).lean();
  res.status(201).json(serialize.appointment(populated));
});

appointmentsRouter.patch('/:id/status', async (req, res) => {
  const user = currentUser(req);
  const { id } = req.params;
  const { status, reason } = parse(updateAppointmentStatusSchema, req.body);
  if (!Types.ObjectId.isValid(id)) throw notFound('Appointment');

  const appt = await Appointment.findById(id);
  if (!appt) throw notFound('Appointment');

  const isPatient = user.role === 'patient' && String(appt.patient) === String(user._id);
  const isDoctor = user.role === 'doctor' && String(appt.doctor) === String(user._id);
  const isAdmin = user.role === 'admin';
  if (!isPatient && !isDoctor && !isAdmin) {
    await audit(req, { action: 'appointment.update', resourceType: 'appointment', resourceId: id, outcome: 'denied' });
    throw notFound('Appointment');
  }
  // Patients and admins can only cancel; outcomes are the doctor's call.
  if ((isPatient || isAdmin) && !isDoctor && status !== 'cancelled') {
    throw forbidden('Only the doctor can change this appointment to that status');
  }

  const current = appt.status as AppointmentStatus;
  if (!APPOINTMENT_TRANSITIONS[current].includes(status)) {
    throw conflict(`A ${current.replace('_', ' ')} appointment cannot be marked ${status.replace('_', ' ')}`);
  }
  if ((status === 'completed' || status === 'no_show') && appt.startsAt.getTime() > Date.now()) {
    throw conflict('This appointment has not started yet');
  }
  if (status === 'cancelled' && !reason) {
    throw badRequest('Give a reason for cancelling', { fields: { reason: 'Required' } });
  }

  appt.status = status;
  if (status === 'cancelled') appt.cancelReason = reason;
  await appt.save();
  await audit(req, {
    action: `appointment.${status}`,
    resourceType: 'appointment',
    resourceId: appt._id,
    patient: appt.patient,
    ...(reason ? { reason } : {}),
  });
  const populated = await populateAll(Appointment.findById(appt._id)).lean();
  res.json(serialize.appointment(populated));
});
