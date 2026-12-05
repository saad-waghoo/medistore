/**
 * Request schemas shared by the API (validation) and the web app (forms).
 * Anything a client sends is parsed through one of these; unknown keys are
 * stripped, so a client can never smuggle in fields like `role` or `prescriber`.
 */
import { z } from 'zod';
import { STAFF_ROLES } from './roles';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

const email = z.string().trim().toLowerCase().email('Enter a valid email').max(254);

export const password = z
  .string()
  .min(10, 'Use at least 10 characters')
  .max(128)
  .refine((v) => /[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v), {
    message: 'Mix upper case, lower case and a number',
  });

const name = z.string().trim().min(2, 'Enter a full name').max(100);
const shortText = z.string().trim().max(200);
const longText = z.string().trim().max(10_000);

/** Evaluated per request (a `.max(new Date())` would freeze at server start). One minute of clock-skew grace. */
const notFuture = (d: Date) => d.getTime() <= Date.now() + 60_000;

/* ---------- Auth ---------- */

export const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export const SEXES = ['female', 'male', 'intersex', 'unspecified'] as const;
export const ALLERGY_SEVERITIES = ['mild', 'moderate', 'severe'] as const;

export const allergySchema = z.object({
  substance: z.string().trim().min(2).max(80),
  reaction: shortText.optional().default(''),
  severity: z.enum(ALLERGY_SEVERITIES).default('moderate'),
});
export type Allergy = z.infer<typeof allergySchema>;

export const emergencyContactSchema = z.object({
  name: shortText.default(''),
  relationship: shortText.default(''),
  phone: z.string().trim().max(32).default(''),
});

/** Public sign-up creates patients only. Staff accounts are issued by an admin. */
export const registerSchema = z.object({
  name,
  email,
  password,
  dateOfBirth: z.coerce
    .date()
    .min(new Date('1900-01-01'), 'Check the year')
    .refine(notFuture, 'Date of birth must be in the past'),
  sex: z.enum(SEXES).default('unspecified'),
  phone: z.string().trim().max(32).optional().default(''),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password').max(128),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: password,
});

export const updatePatientProfileSchema = z
  .object({
    name,
    phone: z.string().trim().max(32),
    address: z.string().trim().max(300),
    bloodType: z.enum(BLOOD_TYPES).nullable(),
    sex: z.enum(SEXES),
    allergies: z.array(allergySchema).max(50),
    conditions: z.array(z.string().trim().min(2).max(120)).max(50),
    emergencyContact: emergencyContactSchema,
  })
  .partial();
export type UpdatePatientProfileInput = z.infer<typeof updatePatientProfileSchema>;

export const updateStaffProfileSchema = z.object({ name, phone: z.string().trim().max(32) }).partial();

/* ---------- Admin ---------- */

export const createStaffSchema = z.object({
  name,
  email,
  role: z.enum(STAFF_ROLES),
  specialty: shortText.optional(),
  licenseNumber: z.string().trim().max(40).optional(),
});
export type CreateStaffInput = z.infer<typeof createStaffSchema>;

export const updateUserStatusSchema = z.object({
  status: z.enum(['active', 'disabled']),
});

export const createCareLinkSchema = z.object({
  patientId: objectId,
  doctorId: objectId,
});

export const listQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

/* ---------- Clinical ---------- */

export const RECORD_KINDS = [
  'visit_note',
  'diagnosis',
  'lab_result',
  'imaging',
  'procedure',
  'immunization',
] as const;
export type RecordKind = (typeof RECORD_KINDS)[number];

export const RECORD_KIND_LABELS: Record<RecordKind, string> = {
  visit_note: 'Visit note',
  diagnosis: 'Diagnosis',
  lab_result: 'Lab result',
  imaging: 'Imaging',
  procedure: 'Procedure',
  immunization: 'Immunization',
};

export const createRecordSchema = z.object({
  kind: z.enum(RECORD_KINDS),
  title: z.string().trim().min(3).max(160),
  body: longText.min(1, 'Add the clinical detail'),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]\d{2}(\.[A-Z\d]{1,4})?$/, 'Use an ICD-10 code like J45.20')
    .optional()
    .or(z.literal('').transform(() => undefined)),
  occurredAt: z.coerce.date().refine(notFuture, 'Cannot be in the future').optional(),
});
export type CreateRecordInput = z.infer<typeof createRecordSchema>;

export const amendRecordSchema = z.object({
  reason: z.string().trim().min(5, 'Explain why the record is being amended').max(500),
  body: longText.min(1),
});
export type AmendRecordInput = z.infer<typeof amendRecordSchema>;

export const VITAL_TYPES = ['blood_pressure', 'heart_rate', 'glucose', 'weight', 'temperature', 'spo2'] as const;
export type VitalType = (typeof VITAL_TYPES)[number];

/** Units and physiologically plausible bounds; anything outside is rejected as a typo. */
export const VITAL_META: Record<VitalType, { label: string; unit: string; min: number; max: number }> = {
  blood_pressure: { label: 'Blood pressure', unit: 'mmHg', min: 40, max: 260 },
  heart_rate: { label: 'Heart rate', unit: 'bpm', min: 20, max: 250 },
  glucose: { label: 'Blood glucose', unit: 'mg/dL', min: 20, max: 700 },
  weight: { label: 'Weight', unit: 'kg', min: 1, max: 400 },
  temperature: { label: 'Temperature', unit: '°C', min: 30, max: 45 },
  spo2: { label: 'Oxygen saturation', unit: '%', min: 50, max: 100 },
};

export const createVitalSchema = z
  .object({
    type: z.enum(VITAL_TYPES),
    value: z.coerce.number(),
    /** Diastolic, for blood pressure only. */
    value2: z.coerce.number().optional(),
    measuredAt: z.coerce.date().refine(notFuture, 'Cannot be in the future').optional(),
  })
  .superRefine((v, ctx) => {
    const { min, max } = VITAL_META[v.type];
    if (v.value < min || v.value > max) {
      ctx.addIssue({ code: 'custom', path: ['value'], message: `Expected ${min}–${max}` });
    }
    if (v.type === 'blood_pressure') {
      if (v.value2 === undefined) {
        ctx.addIssue({ code: 'custom', path: ['value2'], message: 'Enter the diastolic reading' });
      } else if (v.value2 < 20 || v.value2 >= v.value) {
        ctx.addIssue({ code: 'custom', path: ['value2'], message: 'Diastolic must be below systolic' });
      }
    }
  });
export type CreateVitalInput = z.infer<typeof createVitalSchema>;

export const createPrescriptionSchema = z.object({
  medication: z.object({
    name: z.string().trim().min(2).max(120),
    strength: z.string().trim().min(1).max(40),
    form: z.enum(['tablet', 'capsule', 'liquid', 'inhaler', 'injection', 'cream', 'drops', 'other']),
  }),
  sig: z.string().trim().min(5, 'Write the directions for use').max(500),
  quantity: z.coerce.number().int().min(1).max(1000),
  refills: z.coerce.number().int().min(0).max(12),
  daysValid: z.coerce.number().int().min(1).max(365).default(180),
  /** Set by the prescriber after seeing an allergy warning. */
  acknowledgeAllergy: z.boolean().optional(),
});
export type CreatePrescriptionInput = z.infer<typeof createPrescriptionSchema>;

export const cancelPrescriptionSchema = z.object({
  reason: z.string().trim().min(5).max(300),
});

export const dispenseSchema = z.object({
  quantity: z.coerce.number().int().min(1).max(1000),
  notes: z.string().trim().max(500).optional(),
});

export const breakGlassSchema = z.object({
  reason: z.string().trim().min(15, 'Describe the emergency in at least 15 characters').max(500),
});

export const breakGlassByEmailSchema = breakGlassSchema.extend({ email });
export type BreakGlassInput = z.infer<typeof breakGlassByEmailSchema>;

/* ---------- Scheduling ---------- */

export const APPOINTMENT_STATUSES = ['requested', 'confirmed', 'completed', 'cancelled', 'no_show'] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const SLOT_MINUTES = 30;
export const CLINIC_HOURS = { open: 9, close: 17 } as const;

export const bookAppointmentSchema = z.object({
  doctorId: objectId,
  /** Required when a doctor books on behalf of a patient. */
  patientId: objectId.optional(),
  startsAt: z.coerce.date().refine((d) => d.getTime() > Date.now(), 'Pick a time in the future'),
  reason: z.string().trim().min(3, 'Tell the doctor what the visit is for').max(300),
});
export type BookAppointmentInput = z.infer<typeof bookAppointmentSchema>;

export const updateAppointmentStatusSchema = z.object({
  status: z.enum(['confirmed', 'completed', 'cancelled', 'no_show']),
  reason: z.string().trim().max(300).optional(),
});

/** Allowed status transitions. Terminal states cannot be left. */
export const APPOINTMENT_TRANSITIONS: Record<AppointmentStatus, readonly AppointmentStatus[]> = {
  requested: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled', 'no_show'],
  completed: [],
  cancelled: [],
  no_show: [],
};

/** Range query for a doctor's booked slots. Clients build the slot grid in their own time zone. */
export const busyQuerySchema = z
  .object({ from: z.coerce.date(), to: z.coerce.date() })
  .refine((v) => v.to > v.from && v.to.getTime() - v.from.getTime() <= 31 * 86_400_000, 'Range must be 1–31 days');

/* ---------- AI features ---------- */

export const triageSchema = z.object({
  symptoms: z.string().trim().min(10, 'Describe your symptoms in a sentence or two').max(1000),
});

export const patientSearchSchema = z.object({
  query: z.string().trim().min(3, 'Type what you are looking for').max(300),
});
