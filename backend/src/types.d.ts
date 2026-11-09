// Adds `req.user` (set by middleware/authenticate.ts) to Express's Request type.
import type { AuthUser } from './models/roles';

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export {};
