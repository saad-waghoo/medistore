import { Schema, Types, model } from 'mongoose';

/**
 * One row per issued refresh token. Tokens rotate on every refresh; presenting a
 * token that was already rotated means it was stolen, so the whole family is revoked.
 */
const sessionSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    family: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
    replacedBy: { type: Schema.Types.ObjectId, default: null },
    userAgent: String,
    ip: String,
  },
  { timestamps: true },
);

// Let MongoDB delete expired sessions on its own.
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Session = model('Session', sessionSchema);
export type SessionId = Types.ObjectId;
