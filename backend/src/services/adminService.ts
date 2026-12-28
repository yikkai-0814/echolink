/**
 * User management (Proposal Module 4, admin only):
 * - create teacher accounts, rename them, reset a password, deactivate and
 *   reactivate them
 * - enrol students (with a photo for picture login) and assign them to a
 *   teacher, deactivate and reactivate them
 *
 * Deactivating never deletes anything: the account just can't log in (and a
 * child disappears from the picture login screen). authenticate.ts re-reads
 * `active` on every request, so a deactivated user is locked out at once,
 * even with a token that hasn't expired.
 */
import bcrypt from 'bcryptjs';
import { prisma } from '../db';
import { HttpError } from '../middleware/errorHandler';
import { saveUpload } from './mediaStore';
import { pickAnimal, type Animal } from './avatarAnimals';

export async function listTeachers() {
  const teachers = await prisma.user.findMany({
    where: { role: 'TEACHER' },
    select: { id: true, name: true, email: true, active: true, _count: { select: { taughtStudents: true } } },
    orderBy: { name: 'asc' },
  });
  return teachers.map(({ _count, ...t }) => ({ ...t, studentCount: _count.taughtStudents }));
}

export async function createTeacher(input: { name: string; email: string; password: string }) {
  const taken = await prisma.user.findUnique({ where: { email: input.email } });
  if (taken) throw new HttpError(409, 'An account with this email already exists');
  const user = await prisma.user.create({
    data: { role: 'TEACHER', name: input.name, email: input.email, passwordHash: await bcrypt.hash(input.password, 10) },
    select: { id: true, name: true, email: true, active: true },
  });
  return { ...user, studentCount: 0 };
}

export async function updateTeacher(teacherId: string, patch: { name?: string; active?: boolean; password?: string }) {
  const teacher = await prisma.user.findFirst({ where: { id: teacherId, role: 'TEACHER' } });
  if (!teacher) throw new HttpError(404, 'Teacher not found');
  await prisma.user.update({
    where: { id: teacherId },
    data: {
      name: patch.name,
      active: patch.active,
      passwordHash: patch.password ? await bcrypt.hash(patch.password, 10) : undefined,
    },
  });
  return (await listTeachers()).find((t) => t.id === teacherId)!;
}

/** A teacher id must belong to an ACTIVE teacher account. */
async function assertActiveTeacher(teacherId: string) {
  const t = await prisma.user.findFirst({ where: { id: teacherId, role: 'TEACHER', active: true } });
  if (!t) throw new HttpError(400, 'Choose an active teacher');
}

/**
 * Enrol a student: CHILD account + Sensory Profile with the default settings.
 * The picture is optional: a photo, an animal the admin chose, or else the
 * animal fewest children have. A photo that cannot be stored (Cloudinary down
 * or full) does not stop the enrolment: the child gets the animal, and
 * `photoSaved: false` tells the admin.
 */
export async function createStudent(input: { name: string; teacherId?: string; avatarAnimal?: Animal }, photo?: Express.Multer.File) {
  if (input.teacherId) await assertActiveTeacher(input.teacherId);
  const avatarUrl = photo
    ? await saveUpload(photo, 'image').catch((err) => {
        if (err instanceof HttpError && err.status < 500) throw err; // not a picture: the admin can choose another
        console.error('[admin] photo not stored, student enrolled with an animal', err);
        return null;
      })
    : null;
  // Their own animal, stored with them (shown when there is no photo).
  const taken = await prisma.user.findMany({ where: { role: 'CHILD', active: true }, select: { avatarAnimal: true } });
  const user = await prisma.user.create({
    data: {
      role: 'CHILD',
      name: input.name,
      avatarUrl,
      avatarAnimal: input.avatarAnimal ?? pickAnimal(taken.map((t) => t.avatarAnimal)),
      studentProfile: { create: { teacherId: input.teacherId ?? null } },
    },
  });
  return { id: user.id, name: user.name, avatarUrl: user.avatarUrl, avatarAnimal: user.avatarAnimal, photoSaved: !photo || avatarUrl !== null };
}

export async function updateStudent(studentId: string, patch: { name?: string; teacherId?: string | null; active?: boolean }) {
  const child = await prisma.user.findFirst({ where: { id: studentId, role: 'CHILD' } });
  if (!child) throw new HttpError(404, 'Student not found');
  if (patch.teacherId) await assertActiveTeacher(patch.teacherId);

  await prisma.user.update({
    where: { id: studentId },
    data: {
      name: patch.name,
      active: patch.active,
      studentProfile: patch.teacherId !== undefined ? { update: { teacherId: patch.teacherId } } : undefined,
    },
  });
  return { id: studentId };
}
