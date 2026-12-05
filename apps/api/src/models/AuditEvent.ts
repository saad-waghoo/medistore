import { Schema, model } from 'mongoose';

/**
 * Immutable access log. Every read or write of patient data, every sign-in, and
 * every denied attempt lands here. Updates and deletes are blocked at the model
 * level; in production, grant the app's database user insert-only rights too.
 */
const auditSchema = new Schema(
  {
    at: { type: Date, default: () => new Date(), index: true },
    actor: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    actorRole: { type: String, required: true },
    action: { type: String, required: true, index: true },
    resourceType: { type: String, required: true },
    resourceId: String,
    patient: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    outcome: { type: String, enum: ['success', 'denied'], required: true },
    reason: String,
    ip: String,
    userAgent: String,
  },
  { versionKey: false },
);

auditSchema.index({ patient: 1, at: -1 });
auditSchema.index({ actor: 1, at: -1 });

const immutable = function () {
  throw new Error('Audit events are immutable');
};
for (const op of [
  'updateOne',
  'updateMany',
  'findOneAndUpdate',
  'findOneAndReplace',
  'replaceOne',
  'deleteOne',
  'deleteMany',
  'findOneAndDelete',
] as const) {
  auditSchema.pre(op, immutable);
}

export const AuditEvent = model('AuditEvent', auditSchema);
