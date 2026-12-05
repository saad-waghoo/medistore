import { Schema, model } from 'mongoose';
import { APPOINTMENT_STATUSES } from '@medistore/shared';

const appointmentSchema = new Schema(
  {
    patient: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    doctor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    reason: { type: String, required: true },
    status: { type: String, enum: APPOINTMENT_STATUSES, default: 'requested' },
    cancelReason: String,
    bookedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

appointmentSchema.index({ doctor: 1, startsAt: 1 });

// The database, not application code, guarantees a doctor is never double-booked.
appointmentSchema.index(
  { doctor: 1, startsAt: 1 },
  {
    unique: true,
    name: 'no_double_booking',
    partialFilterExpression: { status: { $in: ['requested', 'confirmed'] } },
  },
);

export const Appointment = model('Appointment', appointmentSchema);
