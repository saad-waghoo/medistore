import type { Request } from 'express';
import { Types } from 'mongoose';
import { can, type Permission } from '@medistore/shared';
import { CareLink } from '../models/CareLink.js';
import { User } from '../models/User.js';
import { forbidden, notFound, unauthorized } from '../lib/errors.js';
import { audit } from './audit.js';

export function currentUser(req: Request) {
  const user = req.auth?.user;
  if (!user) throw unauthorized();
  return user;
}

export async function requirePermission(req: Request, permission: Permission) {
  const user = currentUser(req);
  if (!can(user.role, permission)) {
    await audit(req, { action: permission, resourceType: 'permission', outcome: 'denied' });
    throw forbidden();
  }
  return user;
}

export const activeLinkFilter = () => ({
  revokedAt: null,
  $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
});

export type ChartAccess = { source: 'self' | 'appointment' | 'admin' | 'break_glass'; expiresAt: Date | null };

/**
 * The one gate in front of every patient chart. Patients see themselves; doctors
 * see patients they have an active care link with. Everyone else gets a 404, so
 * the response doesn't even confirm the patient exists. Denials are audited.
 */
export async function requireChartAccess(req: Request, patientId: string, action: string): Promise<ChartAccess> {
  const user = currentUser(req);
  const deny = async (reason: string) => {
    await audit(req, {
      action,
      resourceType: 'chart',
      resourceId: patientId,
      patient: Types.ObjectId.isValid(patientId) ? patientId : null,
      outcome: 'denied',
      reason,
    });
    return notFound('Patient');
  };

  if (!Types.ObjectId.isValid(patientId)) throw notFound('Patient');

  if (user.role === 'patient') {
    if (String(user._id) === patientId) return { source: 'self', expiresAt: null };
    throw await deny('patient accessing another chart');
  }

  if (user.role !== 'doctor') throw await deny(`${user.role} has no clinical access`);

  const patient = await User.exists({ _id: patientId, role: 'patient' });
  if (!patient) throw notFound('Patient');

  const links = await CareLink.find({ doctor: user._id, patient: patientId, ...activeLinkFilter() })
    .sort({ expiresAt: 1 })
    .lean();
  // Prefer a permanent link over a time-limited break-glass one.
  const link = links.find((l) => l.expiresAt === null) ?? links[0];
  if (!link) throw await deny('no active care link');
  return { source: link.source as ChartAccess['source'], expiresAt: link.expiresAt ?? null };
}
