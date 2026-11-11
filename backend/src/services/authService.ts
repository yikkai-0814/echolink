/**
 * Authentication service (Proposal Module 4).
 *
 * - Children log in by tapping their picture: no typing, no password.
 *   Their token only grants the CHILD role, which can reach /api/me/* and
 *   /api/sync and nothing else (see routes/index.ts).
 * - Teachers and admins log in with email + password (bcrypt hashes).
 * - Both get a JWT that carries the role as a claim.
 */
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { prisma } from '../db';
import { HttpError } from '../middleware/errorHandler';
import type { AuthUser, Role, TokenClaims } from '../models/roles';

export function signToken(user: { id: string; role: string; name: string }): string {
  const claims: Omit<TokenClaims, 'sub'> = { role: user.role as Role, name: user.name };
  return jwt.sign(claims, config.jwtSecret, {
    subject: user.id,
    expiresIn: user.role === 'CHILD' ? config.childTokenTtl : config.staffTokenTtl,
  });
}

/** Throws if the token is missing, tampered with or expired. */
export function verifyToken(token: string): TokenClaims {
  return jwt.verify(token, config.jwtSecret) as TokenClaims;
}

const toAuthUser = (u: { id: string; role: string; name: string }): AuthUser => ({
  id: u.id,
  role: u.role as Role,
  name: u.name,
});

export async function loginStaff(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  // Same message for "no such user" and "wrong password", so the API doesn't
  // reveal which email addresses have accounts.
  const ok = user?.passwordHash && user.role !== 'CHILD' && (await bcrypt.compare(password, user.passwordHash));
  if (!user || !ok) throw new HttpError(401, 'Email or password is incorrect');
  if (!user.active) throw new HttpError(401, 'This account has been deactivated');
  return { token: signToken(user), user: toAuthUser(user) };
}

export async function loginChild(studentId: string) {
  const user = await prisma.user.findUnique({ where: { id: studentId } });
  if (!user || user.role !== 'CHILD' || !user.active) throw new HttpError(401, 'Unknown student');
  return { token: signToken(user), user: toAuthUser(user) };
}

/**
 * Pictures for the child login screen. Only first name and photo are exposed:
 * nothing else about the child is public. (Trade-off noted in the README.)
 */
export async function listAvatars() {
  const children = await prisma.user.findMany({
    where: { role: 'CHILD', active: true },
    select: { id: true, name: true, avatarUrl: true, avatarAnimal: true },
    orderBy: { name: 'asc' },
  });
  return children.map((c) => ({ id: c.id, firstName: c.name.split(' ')[0], avatarUrl: c.avatarUrl, avatarAnimal: c.avatarAnimal }));
}
