import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';

const COST = process.env.NODE_ENV === 'test' ? 4 : 12;

export const hashPassword = (plain: string) => bcrypt.hash(plain, COST);
export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);

/** Burns the same time as a real check so missing accounts can't be detected by timing. */
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser', COST);
export const fakeVerify = (plain: string) => bcrypt.compare(plain, DUMMY_HASH);

/** Temporary password for admin-created staff: readable, meets the password policy. */
export function temporaryPassword(): string {
  const raw = randomBytes(9).toString('base64url').replace(/[-_]/g, 'x');
  return `Tmp-${raw}9a`;
}
