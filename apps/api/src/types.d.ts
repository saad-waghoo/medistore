import type { UserDoc } from './models/User.js';

declare global {
  namespace Express {
    interface Request {
      auth?: { user: UserDoc; sessionFamily: string };
    }
  }
}
export {};
