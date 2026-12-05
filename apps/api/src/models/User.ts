import { Schema, model, type HydratedDocument, type InferSchemaType } from 'mongoose';
import { ALLERGY_SEVERITIES, BLOOD_TYPES, ROLES, SEXES } from '@medistore/shared';

const allergy = new Schema(
  {
    substance: { type: String, required: true, trim: true },
    reaction: { type: String, default: '' },
    severity: { type: String, enum: ALLERGY_SEVERITIES, default: 'moderate' },
  },
  { _id: false },
);

const patientProfile = new Schema(
  {
    dateOfBirth: { type: Date, default: null },
    sex: { type: String, enum: SEXES, default: 'unspecified' },
    bloodType: { type: String, enum: [...BLOOD_TYPES, null], default: null },
    phone: { type: String, default: '' },
    address: { type: String, default: '' },
    allergies: { type: [allergy], default: [] },
    conditions: { type: [String], default: [] },
    emergencyContact: {
      name: { type: String, default: '' },
      relationship: { type: String, default: '' },
      phone: { type: String, default: '' },
    },
  },
  { _id: false },
);

const staffProfile = new Schema(
  {
    specialty: String,
    licenseNumber: String,
    phone: String,
  },
  { _id: false },
);

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, unique: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true, index: true },
    status: { type: String, enum: ['active', 'disabled'], default: 'active', index: true },
    /** Staff accounts start with an admin-issued temporary password. */
    mustChangePassword: { type: Boolean, default: false },
    patient: { type: patientProfile, default: undefined },
    staff: { type: staffProfile, default: undefined },
    lastLoginAt: { type: Date, default: null },
    failedLoginCount: { type: Number, default: 0, select: false },
    lockedUntil: { type: Date, default: null, select: false },
  },
  { timestamps: true },
);

userSchema.index({ name: 'text', email: 'text' });

export type UserDoc = HydratedDocument<InferSchemaType<typeof userSchema>>;
export const User = model('User', userSchema);
