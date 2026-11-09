/**
 * Step 1 of the access-control chain: WHO is calling?
 *
 * Verifies the "Authorization: Bearer <jwt>" header and attaches req.user.
 * It also re-reads the user row, so a deactivated account is locked out
 * immediately, even if its token has not expired yet.
 *
 *   401 = not logged in / bad token / deactivated account
 */
import type { RequestHandler } from 'express';
import { prisma } from '../db';
import { verifyToken } from '../services/authService';
import { HttpError } from './errorHandler';
import type { Role } from '../models/roles';

export const authenticate: RequestHandler = async (req, _res, next) => {
  const header = req.headers.authorization ?? '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Please log in');

  let claims;
  try {
    claims = verifyToken(token);
  } catch {
    throw new HttpError(401, 'Your session has expired, please log in again');
  }

  const user = await prisma.user.findUnique({ where: { id: claims.sub }, select: { id: true, role: true, name: true, active: true } });
  if (!user || !user.active) throw new HttpError(401, 'This account is not active');

  // Trust the role in the database, not just the one in the token.
  req.user = { id: user.id, role: user.role as Role, name: user.name };
  next();
};
