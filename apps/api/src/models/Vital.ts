import { Schema, model } from 'mongoose';
import { VITAL_TYPES } from '@medistore/shared';

const vitalSchema = new Schema(
  {
    patient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    source: { type: String, enum: ['patient', 'clinician'], required: true },
    type: { type: String, enum: VITAL_TYPES, required: true },
    value: { type: Number, required: true },
    value2: Number,
    unit: { type: String, required: true },
    measuredAt: { type: Date, default: () => new Date() },
  },
  { timestamps: true },
);

vitalSchema.index({ patient: 1, type: 1, measuredAt: -1 });

export const Vital = model('Vital', vitalSchema);
