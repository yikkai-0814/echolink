/**
 * Step 2 of the access-control chain: is this ROLE allowed here?
 *
 *   router.use('/admin', authenticate, requireRole('ADMIN'), adminRoutes)
 *
 *   403 = logged in, but the role is not allowed (e.g. a child token on a
 *         teacher or admin endpoint)
 */
import type { RequestHandler } from 'express';
import { HttpError } from './errorHandler';
import type { Role } from '../models/roles';

export function requireRole(...allowed: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) throw new HttpError(401, 'Please log in');
    if (!allowed.includes(req.user.role)) throw new HttpError(403, 'You do not have access to this page');
    next();
  };
}
