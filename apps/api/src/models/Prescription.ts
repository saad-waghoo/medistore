import { Schema, model } from 'mongoose';

const dispense = new Schema(
  {
    pharmacist: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    quantity: { type: Number, required: true },
    notes: String,
    dispensedAt: { type: Date, default: () => new Date() },
  },
  { _id: false },
);

const prescriptionSchema = new Schema(
  {
    rxNumber: { type: String, required: true, unique: true },
    patient: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    prescriber: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    medication: {
      name: { type: String, required: true },
      strength: { type: String, required: true },
      form: { type: String, required: true },
    },
    sig: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    refills: { type: Number, required: true, min: 0 },
    fillsUsed: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ['active', 'completed', 'cancelled'], default: 'active', index: true },
    allergyOverride: { type: Boolean, default: false },
    cancelReason: String,
    expiresAt: { type: Date, required: true },
    dispenses: { type: [dispense], default: [] },
  },
  { timestamps: true },
);

export const Prescription = model('Prescription', prescriptionSchema);
