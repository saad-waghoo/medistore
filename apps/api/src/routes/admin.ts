import { Router } from 'express';
import { Types } from 'mongoose';
import { z } from 'zod';
import {
  ROLES,
  createCareLinkSchema,
  createStaffSchema,
  listQuerySchema,
  updateUserStatusSchema,
  type AdminStats,
  type Paginated,
  type Role,
} from '@medistore/shared';
import { User } from '../models/User.js';
import { Session } from '../models/Session.js';
import { CareLink } from '../models/CareLink.js';
import { Appointment } from '../models/Appointment.js';
import { Prescription } from '../models/Prescription.js';
import { AuditEvent } from '../models/AuditEvent.js';
import { badRequest, conflict, notFound } from '../lib/errors.js';
import { parse } from '../lib/validate.js';
import { hashPassword, temporaryPassword } from '../lib/password.js';
import * as serialize from '../lib/serialize.js';
import { audit } from '../services/audit.js';
import { activeLinkFilter, requirePermission } from '../services/access.js';

/**
 * Administration manages people, access and oversight. Admins deliberately have
 * no route to clinical content: least privilege, like a real hospital IT team.
 */
export const adminRouter = Router();

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/* ---------- Users ---------- */

const usersQuery = listQuerySchema.extend({
  role: z.enum(ROLES).optional(),
  status: z.enum(['active', 'disabled']).optional(),
});

adminRouter.get('/users', async (req, res) => {
  await requirePermission(req, 'user:manage');
  const { q, page, pageSize, role, status } = parse(usersQuery, req.query);
  const filter: Record<string, unknown> = {};
  if (role) filter.role = role;
  if (status) filter.status = status;
  if (q) filter.$or = [{ name: new RegExp(escape(q), 'i') }, { email: new RegExp(escape(q), 'i') }];

  const [items, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    User.countDocuments(filter),
  ]);
  const body: Paginated<ReturnType<typeof adminUser>> = { items: items.map(adminUser), page, pageSize, total };
  res.json(body);
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function adminUser(u: any) {
  // Admin view of a user: account metadata only, no clinical fields.
  return {
    ...serialize.userSummary(u),
    status: u.status as 'active' | 'disabled',
    mustChangePassword: Boolean(u.mustChangePassword),
    specialty: u.staff?.specialty ?? null,
    licenseNumber: u.staff?.licenseNumber ?? null,
    createdAt: new Date(u.createdAt).toISOString(),
    lastLoginAt: u.lastLoginAt ? new Date(u.lastLoginAt).toISOString() : null,
  };
}
export type AdminUser = ReturnType<typeof adminUser>;

adminRouter.post('/users', async (req, res) => {
  await requirePermission(req, 'user:manage');
  const input = parse(createStaffSchema, req.body);
  if (await User.exists({ email: input.email })) throw conflict('An account with this email already exists');

  const tempPassword = temporaryPassword();
  const user = await User.create({
    name: input.name,
    email: input.email,
    role: input.role,
    passwordHash: await hashPassword(tempPassword),
    mustChangePassword: true,
    staff: { specialty: input.specialty, licenseNumber: input.licenseNumber },
  });
  await audit(req, { action: 'user.create', resourceType: 'user', resourceId: user._id, reason: `role ${input.role}` });
  // The temporary password is shown exactly once; only its hash is stored.
  res.status(201).json({ user: adminUser(user.toObject()), temporaryPassword: tempPassword });
});

adminRouter.patch('/users/:id/status', async (req, res) => {
  const admin = await requirePermission(req, 'user:manage');
  const { id } = req.params;
  const { status } = parse(updateUserStatusSchema, req.body);
  if (!Types.ObjectId.isValid(id)) throw notFound('User');
  if (id === String(admin._id)) throw badRequest('You cannot disable your own account');

  const user = await User.findByIdAndUpdate(id, { status }, { new: true }).lean();
  if (!user) throw notFound('User');
  if (status === 'disabled') {
    await Session.updateMany({ user: user._id, revokedAt: null }, { revokedAt: new Date() });
  }
  await audit(req, { action: `user.${status === 'disabled' ? 'disable' : 'enable'}`, resourceType: 'user', resourceId: id });
  res.json(adminUser(user));
});

adminRouter.post('/users/:id/reset-password', async (req, res) => {
  await requirePermission(req, 'user:manage');
  const { id } = req.params;
  if (!Types.ObjectId.isValid(id)) throw notFound('User');
  const tempPassword = temporaryPassword();
  const user = await User.findByIdAndUpdate(
    id,
    { passwordHash: await hashPassword(tempPassword), mustChangePassword: true, failedLoginCount: 0, lockedUntil: null },
    { new: true },
  ).lean();
  if (!user) throw notFound('User');
  await Session.updateMany({ user: user._id, revokedAt: null }, { revokedAt: new Date() });
  await audit(req, { action: 'user.reset_password', resourceType: 'user', resourceId: id });
  res.json({ user: adminUser(user), temporaryPassword: tempPassword });
});

/* ---------- Care links ---------- */

adminRouter.get('/care-links', async (req, res) => {
  await requirePermission(req, 'care-link:manage');
  const links = await CareLink.find(activeLinkFilter())
    .sort({ createdAt: -1 })
    .limit(500)
    .populate('patient', 'name email role')
    .populate('doctor', 'name email role')
    .lean();
  res.json(
    links.map((l) => ({
      id: String(l._id),
      patient: serialize.userSummary(l.patient),
      doctor: serialize.userSummary(l.doctor),
      source: l.source,
      reason: l.reason ?? null,
      expiresAt: l.expiresAt?.toISOString() ?? null,
      createdAt: l.createdAt.toISOString(),
    })),
  );
});

adminRouter.post('/care-links', async (req, res) => {
  await requirePermission(req, 'care-link:manage');
  const { patientId, doctorId } = parse(createCareLinkSchema, req.body);
  const [patient, doctor] = await Promise.all([
    User.exists({ _id: patientId, role: 'patient' }),
    User.exists({ _id: doctorId, role: 'doctor', status: 'active' }),
  ]);
  if (!patient) throw notFound('Patient');
  if (!doctor) throw notFound('Doctor');
  await CareLink.updateOne(
    { patient: patientId, doctor: doctorId, source: 'admin' },
    { $set: { revokedAt: null, expiresAt: null, createdBy: req.auth!.user._id } },
    { upsert: true },
  );
  await audit(req, { action: 'care_link.create', resourceType: 'care_link', patient: patientId, reason: `doctor ${doctorId}` });
  res.status(201).json({ ok: true });
});

adminRouter.delete('/care-links/:id', async (req, res) => {
  await requirePermission(req, 'care-link:manage');
  const { id } = req.params;
  if (!Types.ObjectId.isValid(id)) throw notFound('Care link');
  const link = await CareLink.findOneAndUpdate({ _id: id, revokedAt: null }, { revokedAt: new Date() });
  if (!link) throw notFound('Care link');
  await audit(req, { action: 'care_link.revoke', resourceType: 'care_link', resourceId: id, patient: link.patient });
  res.status(204).end();
});

/* ---------- Oversight ---------- */

adminRouter.get('/stats', async (req, res) => {
  await requirePermission(req, 'stats:read');
  const now = Date.now();
  const startOfWeek = new Date(now - 7 * 86_400_000);
  const endOfWeek = new Date(now + 7 * 86_400_000);

  const [byRole, disabledUsers, appointmentsThisWeek, activePrescriptions, breakGlassLast30d, deniedLast24h, signups] =
    await Promise.all([
      User.aggregate<{ _id: Role; n: number }>([{ $group: { _id: '$role', n: { $sum: 1 } } }]),
      User.countDocuments({ status: 'disabled' }),
      Appointment.countDocuments({ startsAt: { $gte: startOfWeek, $lt: endOfWeek }, status: { $ne: 'cancelled' } }),
      Prescription.countDocuments({ status: 'active', expiresAt: { $gt: new Date() } }),
      AuditEvent.countDocuments({ action: 'chart.break_glass', at: { $gte: new Date(now - 30 * 86_400_000) } }),
      AuditEvent.countDocuments({ outcome: 'denied', at: { $gte: new Date(now - 86_400_000) } }),
      User.aggregate<{ _id: string; count: number }>([
        { $match: { createdAt: { $gte: new Date(now - 30 * 86_400_000) } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
    ]);

  const users = Object.fromEntries(ROLES.map((r) => [r, 0])) as Record<Role, number>;
  for (const r of byRole) users[r._id] = r.n;

  const counts = new Map(signups.map((s) => [s._id, s.count]));
  const signupsByDay = Array.from({ length: 30 }, (_, i) => {
    const date = new Date(now - (29 - i) * 86_400_000).toISOString().slice(0, 10);
    return { date, count: counts.get(date) ?? 0 };
  });

  const stats: AdminStats = {
    users,
    disabledUsers,
    appointmentsThisWeek,
    activePrescriptions,
    breakGlassLast30d,
    deniedLast24h,
    signupsByDay,
  };
  res.json(stats);
});

const auditQuery = z.object({
  outcome: z.enum(['success', 'denied']).optional(),
  action: z.string().trim().max(60).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
});

adminRouter.get('/audit', async (req, res) => {
  await requirePermission(req, 'audit:read:all');
  const { outcome, action, page, pageSize } = parse(auditQuery, req.query);
  const filter: Record<string, unknown> = {};
  if (outcome) filter.outcome = outcome;
  if (action) filter.action = new RegExp(`^${escape(action)}`);
  const [items, total] = await Promise.all([
    AuditEvent.find(filter)
      .sort({ at: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .populate('actor', 'name email role')
      .lean(),
    AuditEvent.countDocuments(filter),
  ]);
  res.json({ items: items.map(serialize.audit), page, pageSize, total });
});
