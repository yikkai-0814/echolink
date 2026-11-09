/**
 * Student data for the teacher/admin portal.
 *
 * Scoping rule (Security & Privacy): a teacher only ever gets their own
 * students. Single-student routes are additionally guarded by
 * middleware/ownsStudent.ts.
 */
import { prisma } from '../db';
import type { AuthUser } from '../models/roles';
import { HttpError } from '../middleware/errorHandler';

/** Sum of stars per student (Rewards module), for the dashboard. */
async function starTotals(studentIds: string[]): Promise<Record<string, number>> {
  const rows = await prisma.learningSession.groupBy({
    by: ['studentId'],
    where: { studentId: { in: studentIds } },
    _sum: { starsEarned: true },
  });
  return Object.fromEntries(rows.map((r) => [r.studentId, r._sum.starsEarned ?? 0]));
}

export async function listStudents(caller: AuthUser) {
  const profiles = await prisma.studentProfile.findMany({
    where: caller.role === 'TEACHER' ? { teacherId: caller.id } : {},
    include: {
      user: { select: { id: true, name: true, avatarUrl: true, active: true } },
      teacher: { select: { id: true, name: true } },
      _count: { select: { suggestions: { where: { status: 'PENDING' } } } },
    },
    orderBy: { user: { name: 'asc' } },
  });
  const stars = await starTotals(profiles.map((p) => p.userId));
  return profiles.map((p) => ({
    id: p.userId,
    name: p.user.name,
    avatarUrl: p.user.avatarUrl,
    active: p.user.active,
    teacher: p.teacher,
    starTotal: stars[p.userId] ?? 0,
    pendingSuggestions: p._count.suggestions,
  }));
}

export async function getStudent(studentId: string) {
  const p = await prisma.studentProfile.findUnique({
    where: { userId: studentId },
    include: {
      user: { select: { id: true, name: true, avatarUrl: true, active: true } },
      teacher: { select: { id: true, name: true } },
      assignments: { include: { unit: true } },
    },
  });
  if (!p) throw new HttpError(404, 'Student not found');
  const stars = await starTotals([studentId]);
  const { user, teacher, assignments, userId, teacherId: _t, ...settings } = p;
  return {
    id: userId,
    name: user.name,
    avatarUrl: user.avatarUrl,
    active: user.active,
    teacher,
    settings,
    units: assignments.map((a) => ({ id: a.unit.id, key: a.unit.key, nameEn: a.unit.nameEn, nameMs: a.unit.nameMs })),
    starTotal: stars[studentId] ?? 0,
  };
}
