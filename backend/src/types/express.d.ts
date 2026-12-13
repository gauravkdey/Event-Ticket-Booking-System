import { Role } from '../repositories/user.repository';

declare global {
  namespace Express {
    interface Request {
      /** Set by requireAuth for authenticated requests. */
      user?: { id: number; role: Role };
    }
  }
}
export {};
