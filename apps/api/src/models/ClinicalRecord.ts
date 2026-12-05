import { Schema, model } from 'mongoose';
import { RECORD_KINDS } from '@medistore/shared';

const amendment = new Schema(
  {
    body: { type: String, required: true },
    reason: { type: String, required: true },
    amendedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    amendedAt: { type: Date, default: () => new Date() },
  },
  { _id: false },
);

/**
 * Clinical records are append-only. The original text is never overwritten:
 * corrections are amendments with a reason, the way a paper chart is corrected.
 */
const recordSchema = new Schema(
  {
    patient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    kind: { type: String, enum: RECORD_KINDS, required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    code: String,
    occurredAt: { type: Date, default: () => new Date() },
    amendments: { type: [amendment], default: [] },
  },
  { timestamps: true },
);

recordSchema.index({ patient: 1, occurredAt: -1 });

export const ClinicalRecord = model('ClinicalRecord', recordSchema);
