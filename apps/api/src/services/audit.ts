import type { Request } from 'express';
import type { Types } from 'mongoose';
import { AuditEvent } from '../models/AuditEvent.js';

export interface AuditInput {
  action: string;
  resourceType: string;
  resourceId?: string | Types.ObjectId;
  patient?: string | Types.ObjectId | null;
  outcome?: 'success' | 'denied';
  reason?: string;
  /** For events before authentication, such as a failed sign-in. */
  actor?: { id: string | Types.ObjectId; role: string } | null;
}

/**
 * Write an audit event. This is awaited on purpose: if the access log can't be
 * written, the request fails rather than returning patient data unlogged.
 */
export async function audit(req: Request, input: AuditInput): Promise<void> {
  const user = req.auth?.user;
  const actor = input.actor !== undefined ? input.actor : user ? { id: user._id, role: user.role } : null;
  await AuditEvent.create({
    actor: actor?.id ?? null,
    actorRole: actor?.role ?? 'anonymous',
    action: input.action,
    resourceType: input.resourceType,
    resourceId: input.resourceId ? String(input.resourceId) : undefined,
    patient: input.patient ?? null,
    outcome: input.outcome ?? 'success',
    reason: input.reason,
    ip: req.ip,
    userAgent: req.get('user-agent')?.slice(0, 300),
  });
}
