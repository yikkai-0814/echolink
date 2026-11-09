/**
 * Step 3 of the access-control chain: is this a student the caller may see?
 *
 * Used on every route with a :id student parameter.
 * - ADMIN: any student.
 * - TEACHER: only students assigned to them (StudentProfile.teacherId).
 *
 *   404 = the student doesn't exist OR belongs to another teacher. We answer
 *         404 rather than 403 so a teacher can't even tell whether another
 *         teacher's student exists (privacy).
 */
import type { RequestHandler } from 'express';
import { prisma } from '../db';
import { HttpError } from './errorHandler';

export const ownsStudent: RequestHandler = async (req, _res, next) => {
  const studentId = String(req.params.id);
  const profile = await prisma.studentProfile.findUnique({ where: { userId: studentId }, select: { teacherId: true } });
  const user = req.user!;
  const allowed = profile && (user.role === 'ADMIN' || (user.role === 'TEACHER' && profile.teacherId === user.id));
  if (!allowed) throw new HttpError(404, 'Student not found');
  next();
};
