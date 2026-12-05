/** Response shapes the API returns. Dates arrive as ISO strings over JSON. */
import type { Role } from './roles';
import type { Allergy, AppointmentStatus, RecordKind, VitalType } from './schemas';

export type ISODate = string;

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface PatientProfile {
  dateOfBirth: ISODate | null;
  sex: string;
  bloodType: string | null;
  phone: string;
  address: string;
  allergies: Allergy[];
  conditions: string[];
  emergencyContact: { name: string; relationship: string; phone: string };
}

export interface StaffProfile {
  specialty?: string;
  licenseNumber?: string;
  phone?: string;
}

export interface Me extends UserSummary {
  status: 'active' | 'disabled';
  mustChangePassword: boolean;
  createdAt: ISODate;
  lastLoginAt: ISODate | null;
  patient?: PatientProfile;
  staff?: StaffProfile;
}

export interface AuthResponse {
  accessToken: string;
  user: Me;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export interface PatientListItem extends UserSummary {
  dateOfBirth: ISODate | null;
  sex: string;
  allergyCount: number;
  access?: { source: 'appointment' | 'admin' | 'break_glass'; expiresAt: ISODate | null };
  nextAppointmentAt?: ISODate | null;
}

export interface Chart {
  patient: UserSummary & PatientProfile;
  access: { source: 'self' | 'appointment' | 'admin' | 'break_glass'; expiresAt: ISODate | null };
  counts: { records: number; activePrescriptions: number; upcomingAppointments: number };
}

export interface Amendment {
  body: string;
  reason: string;
  amendedBy: UserSummary;
  amendedAt: ISODate;
}

export interface ClinicalRecord {
  id: string;
  patientId: string;
  kind: RecordKind;
  title: string;
  /** Current text, i.e. the latest amendment if there is one. */
  body: string;
  /** The text as first written. Never changes. */
  originalBody: string;
  code?: string;
  occurredAt: ISODate;
  author: UserSummary;
  amendments: Amendment[];
  createdAt: ISODate;
}

export interface Vital {
  id: string;
  type: VitalType;
  value: number;
  value2?: number;
  unit: string;
  measuredAt: ISODate;
  source: 'patient' | 'clinician';
}

export interface Dispense {
  quantity: number;
  notes?: string;
  pharmacist: UserSummary;
  dispensedAt: ISODate;
}

export type PrescriptionStatus = 'active' | 'completed' | 'cancelled' | 'expired';

export interface Prescription {
  id: string;
  rxNumber: string;
  patient: UserSummary;
  prescriber: UserSummary;
  medication: { name: string; strength: string; form: string };
  sig: string;
  quantity: number;
  refills: number;
  /** Fills remaining including the original fill. */
  fillsRemaining: number;
  status: PrescriptionStatus;
  allergyOverride: boolean;
  cancelReason?: string;
  expiresAt: ISODate;
  dispenses: Dispense[];
  createdAt: ISODate;
}

/** What a pharmacist sees: the prescription plus only the safety-relevant patient facts. */
export interface PharmacyPrescription extends Prescription {
  patientSafety: { dateOfBirth: ISODate | null; allergies: Allergy[] };
}

export interface Appointment {
  id: string;
  patient: UserSummary;
  doctor: UserSummary & { specialty?: string };
  startsAt: ISODate;
  endsAt: ISODate;
  reason: string;
  status: AppointmentStatus;
  cancelReason?: string;
  createdAt: ISODate;
}

export interface DoctorDirectoryEntry {
  id: string;
  name: string;
  specialty: string;
}

export interface Slot {
  startsAt: ISODate;
  available: boolean;
}

export type AuditOutcome = 'success' | 'denied';

export interface AuditEvent {
  id: string;
  at: ISODate;
  actor: UserSummary | null;
  actorRole: Role | 'anonymous';
  action: string;
  resourceType: string;
  resourceId?: string;
  patientId?: string;
  outcome: AuditOutcome;
  reason?: string;
  ip?: string;
}

export interface AdminStats {
  users: Record<Role, number>;
  disabledUsers: number;
  appointmentsThisWeek: number;
  activePrescriptions: number;
  breakGlassLast30d: number;
  deniedLast24h: number;
  signupsByDay: { date: string; count: number }[];
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    fields?: Record<string, string>;
    /** Extra machine-readable context, e.g. matched allergies on a prescription. */
    details?: unknown;
  };
}

/* ---------- AI features ---------- */

export interface TriageResult {
  redFlags: { id: string; message: string }[];
  suggestions: { specialty: string; probability: number }[];
  recommended: string;
  abstained: boolean;
  doctors: DoctorDirectoryEntry[];
}

export interface PatientSearchResult {
  interpretation: string[];
  unmatched: string[];
  matches: { patient: PatientListItem; evidence: string[] }[];
  searched: number;
}

export interface ChartSummary {
  facts: {
    problems: string[];
    medications: string[];
    allergies: string[];
    vitals: Record<string, { value: string; date: string; flag: 'high' | 'low' | null }>;
  };
  narrative: string;
  droppedSentences: number;
  model: string;
  seconds: number;
  generatedAt: ISODate;
}

export interface OcrPrescription {
  fields: {
    patient: string | null;
    dob: string | null;
    date: string | null;
    drug: string | null;
    strength: string | null;
    form: string | null;
    sig: string | null;
    quantity: number | null;
    refills: number | null;
    prescriber: string | null;
  };
  confidence: Record<string, number>;
  seconds: number;
  pageFound: boolean | null;
  /** For pharmacists: active prescriptions in MediStore that match the paper one. */
  matches?: Prescription[];
}
