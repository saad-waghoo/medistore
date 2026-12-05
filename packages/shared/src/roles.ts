/**
 * Roles and the permission matrix.
 *
 * Every authorization decision in the API goes through `can()`, and the web app
 * uses the same table to decide what to render. One source of truth means the UI
 * can never offer an action the server would refuse.
 */
export const ROLES = ['patient', 'doctor', 'pharmacist', 'admin'] as const;
export type Role = (typeof ROLES)[number];

export const STAFF_ROLES = ['doctor', 'pharmacist', 'admin'] as const satisfies readonly Role[];
export type StaffRole = (typeof STAFF_ROLES)[number];

export const PERMISSIONS = {
  // Own data
  'profile:read:self': ['patient', 'doctor', 'pharmacist', 'admin'],
  'profile:update:self': ['patient', 'doctor', 'pharmacist', 'admin'],
  'audit:read:self': ['patient'],

  // Clinical chart. Doctors additionally need an active care link to the patient.
  'chart:read': ['patient', 'doctor'],
  'record:create': ['doctor'],
  'record:amend': ['doctor'],
  'vital:create': ['patient', 'doctor'],
  'prescription:create': ['doctor'],
  'prescription:cancel': ['doctor'],
  'chart:break-glass': ['doctor'],

  // Scheduling
  'appointment:book': ['patient', 'doctor'],
  'appointment:read': ['patient', 'doctor', 'admin'],
  'appointment:manage': ['doctor', 'admin'],

  // Pharmacy
  'pharmacy:queue': ['pharmacist'],
  'prescription:dispense': ['pharmacist'],

  // AI features. Each one still goes through the same chart-access checks.
  'triage:use': ['patient'],
  'patients:search': ['doctor'],
  'chart:summarize': ['doctor'],
  'ocr:prescription': ['doctor', 'pharmacist'],

  // Administration. Admins manage people and access, not clinical content.
  'user:manage': ['admin'],
  'care-link:manage': ['admin'],
  'audit:read:all': ['admin'],
  'stats:read': ['admin'],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: Role | undefined | null, permission: Permission): boolean {
  if (!role) return false;
  return (PERMISSIONS[permission] as readonly Role[]).includes(role);
}

export const ROLE_LABELS: Record<Role, string> = {
  patient: 'Patient',
  doctor: 'Doctor',
  pharmacist: 'Pharmacist',
  admin: 'Administrator',
};
