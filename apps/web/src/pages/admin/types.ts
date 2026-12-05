import type { Paginated, Role, UserSummary } from '@medistore/shared';

export interface AdminUser extends UserSummary {
  status: 'active' | 'disabled';
  mustChangePassword: boolean;
  specialty: string | null;
  licenseNumber: string | null;
  createdAt: string;
  lastLoginAt: string | null;
}
export type AdminUserPage = Paginated<AdminUser>;

export interface CareLinkRow {
  id: string;
  patient: UserSummary;
  doctor: UserSummary;
  source: 'appointment' | 'admin' | 'break_glass';
  reason: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export type { Role };
