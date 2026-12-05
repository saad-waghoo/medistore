import { Schema, model } from 'mongoose';

/**
 * A doctor can only see a patient's chart through a care link. Links are created
 * when a patient books with the doctor, when an admin assigns one, or through
 * audited emergency "break-glass" access that expires on its own.
 */
const careLinkSchema = new Schema(
  {
    patient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    doctor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    source: { type: String, enum: ['appointment', 'admin', 'break_glass'], required: true },
    reason: String,
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    expiresAt: { type: Date, default: null },
    revokedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

careLinkSchema.index({ doctor: 1, patient: 1, source: 1 });
careLinkSchema.index({ patient: 1 });

export const CareLink = model('CareLink', careLinkSchema);
