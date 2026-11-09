/**
 * User management (Proposal Module 4, admin only).
 * Phase (a) has the read side; create/deactivate/enrol come in phase (d).
 */
import { prisma } from '../db';

export async function listTeachers() {
  const teachers = await prisma.user.findMany({
    where: { role: 'TEACHER' },
    select: { id: true, name: true, email: true, active: true, _count: { select: { taughtStudents: true } } },
    orderBy: { name: 'asc' },
  });
  return teachers.map(({ _count, ...t }) => ({ ...t, studentCount: _count.taughtStudents }));
}
