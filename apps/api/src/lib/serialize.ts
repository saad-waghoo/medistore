/**
 * Explicit response mappers. Documents are never sent with res.json(doc): every
 * field that leaves the API is listed here, so a new schema field can't leak.
 */
import type {
  Appointment as AppointmentDTO,
  AuditEvent as AuditDTO,
  ClinicalRecord as RecordDTO,
  Me,
  PatientProfile,
  Prescription as PrescriptionDTO,
  Role,
  UserSummary,
  Vital as VitalDTO,
} from '@medistore/shared';

/* eslint-disable @typescript-eslint/no-explicit-any -- mappers accept lean or hydrated docs */
type Doc = any;

const iso = (d: Date | null | undefined) => (d ? new Date(d).toISOString() : null);
const id = (v: Doc) => String(v?._id ?? v);

export function userSummary(u: Doc): UserSummary {
  if (!u || !u._id) return { id: id(u), name: 'Unknown user', email: '', role: 'patient' as Role };
  return { id: id(u), name: u.name, email: u.email, role: u.role };
}

export function patientProfile(p: Doc): PatientProfile {
  return {
    dateOfBirth: iso(p?.dateOfBirth),
    sex: p?.sex ?? 'unspecified',
    bloodType: p?.bloodType ?? null,
    phone: p?.phone ?? '',
    address: p?.address ?? '',
    allergies: (p?.allergies ?? []).map((a: Doc) => ({
      substance: a.substance,
      reaction: a.reaction ?? '',
      severity: a.severity,
    })),
    conditions: [...(p?.conditions ?? [])],
    emergencyContact: {
      name: p?.emergencyContact?.name ?? '',
      relationship: p?.emergencyContact?.relationship ?? '',
      phone: p?.emergencyContact?.phone ?? '',
    },
  };
}

export function me(u: Doc): Me {
  return {
    ...userSummary(u),
    status: u.status,
    mustChangePassword: Boolean(u.mustChangePassword),
    createdAt: iso(u.createdAt)!,
    lastLoginAt: iso(u.lastLoginAt),
    ...(u.role === 'patient' ? { patient: patientProfile(u.patient) } : {}),
    ...(u.role !== 'patient' && u.staff
      ? { staff: { specialty: u.staff.specialty, licenseNumber: u.staff.licenseNumber, phone: u.staff.phone } }
      : {}),
  };
}

export function record(r: Doc): RecordDTO {
  const amendments = (r.amendments ?? []).map((a: Doc) => ({
    body: a.body,
    reason: a.reason,
    amendedBy: userSummary(a.amendedBy),
    amendedAt: iso(a.amendedAt)!,
  }));
  return {
    id: id(r),
    patientId: id(r.patient),
    kind: r.kind,
    title: r.title,
    body: amendments.length ? amendments[amendments.length - 1]!.body : r.body,
    originalBody: r.body,
    ...(r.code ? { code: r.code } : {}),
    occurredAt: iso(r.occurredAt)!,
    author: userSummary(r.author),
    amendments,
    createdAt: iso(r.createdAt)!,
  };
}

export function vital(v: Doc): VitalDTO {
  return {
    id: id(v),
    type: v.type,
    value: v.value,
    ...(v.value2 != null ? { value2: v.value2 } : {}),
    unit: v.unit,
    measuredAt: iso(v.measuredAt)!,
    source: v.source,
  };
}

export function prescriptionStatus(p: Doc): PrescriptionDTO['status'] {
  if (p.status === 'active' && new Date(p.expiresAt).getTime() < Date.now()) return 'expired';
  return p.status;
}

export function prescription(p: Doc): PrescriptionDTO {
  return {
    id: id(p),
    rxNumber: p.rxNumber,
    patient: userSummary(p.patient),
    prescriber: userSummary(p.prescriber),
    medication: { name: p.medication.name, strength: p.medication.strength, form: p.medication.form },
    sig: p.sig,
    quantity: p.quantity,
    refills: p.refills,
    fillsRemaining: Math.max(0, p.refills + 1 - p.fillsUsed),
    status: prescriptionStatus(p),
    allergyOverride: Boolean(p.allergyOverride),
    ...(p.cancelReason ? { cancelReason: p.cancelReason } : {}),
    expiresAt: iso(p.expiresAt)!,
    dispenses: (p.dispenses ?? []).map((d: Doc) => ({
      quantity: d.quantity,
      ...(d.notes ? { notes: d.notes } : {}),
      pharmacist: userSummary(d.pharmacist),
      dispensedAt: iso(d.dispensedAt)!,
    })),
    createdAt: iso(p.createdAt)!,
  };
}

export function appointment(a: Doc): AppointmentDTO {
  return {
    id: id(a),
    patient: userSummary(a.patient),
    doctor: { ...userSummary(a.doctor), ...(a.doctor?.staff?.specialty ? { specialty: a.doctor.staff.specialty } : {}) },
    startsAt: iso(a.startsAt)!,
    endsAt: iso(a.endsAt)!,
    reason: a.reason,
    status: a.status,
    ...(a.cancelReason ? { cancelReason: a.cancelReason } : {}),
    createdAt: iso(a.createdAt)!,
  };
}

export function audit(e: Doc): AuditDTO {
  return {
    id: id(e),
    at: iso(e.at)!,
    actor: e.actor && e.actor._id ? userSummary(e.actor) : null,
    actorRole: e.actorRole,
    action: e.action,
    resourceType: e.resourceType,
    ...(e.resourceId ? { resourceId: e.resourceId } : {}),
    ...(e.patient ? { patientId: id(e.patient) } : {}),
    outcome: e.outcome,
    ...(e.reason ? { reason: e.reason } : {}),
    ...(e.ip ? { ip: e.ip } : {}),
  };
}
