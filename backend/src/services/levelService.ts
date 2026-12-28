/**
 * Level suggestions: "Siti is ready for Numbers Level 2".
 *
 *   session synced -> evaluateLevel() -> LevelSuggestion (PENDING)
 *   teacher chooses "Move up" -> the child's level changes
 *   teacher chooses "Not yet" -> asked again after 3 new sessions, if still ready
 *
 * The rule is in levelRule.ts. The app only suggests: a level never changes
 * without a teacher (here, or directly with setLevel in studentService.ts).
 */
import { prisma } from '../db';
import type { AuthUser } from '../models/roles';
import { HttpError } from '../middleware/errorHandler';
import { readyToMoveUp, type LevelEvidence } from './levelRule';
import { MAX_LEVEL, type Area } from './levelRules';

/**
 * Check one area of one child after a finished session. Safe to call again
 * with the same data. A waiting suggestion is kept up to date: it gets the
 * newest result, or is withdrawn when the child is no longer ready.
 */
export async function evaluateLevel(studentId: string, area: Area): Promise<void> {
  const [profile, lastDecision, waiting] = await Promise.all([
    prisma.studentProfile.findUnique({ where: { userId: studentId }, select: { learnLevel: true, numbersLevel: true } }),
    prisma.levelSuggestion.findFirst({ where: { studentId, area, decidedAt: { not: null } }, orderBy: { decidedAt: 'desc' }, select: { decidedAt: true } }),
    prisma.levelSuggestion.findFirst({ where: { studentId, area, status: 'PENDING' }, select: { id: true } }),
  ]);
  if (!profile) return;
  const level = area === 'learn' ? profile.learnLevel : profile.numbersLevel;

  // Only sessions that started after the teacher's last decision count.
  const rows = await prisma.learningSession.findMany({
    where: { studentId, area, endedAt: { not: null }, ...(lastDecision?.decidedAt && { startedAt: { gt: lastDecision.decidedAt } }) },
    select: { id: true, startedAt: true, level: true, questionCount: true, firstTryCorrect: true, _count: { select: { attempts: true } } },
    orderBy: { startedAt: 'desc' },
    take: 20, // plenty for the last 3 finished ones
  });
  const finished = rows
    .map(({ _count, ...s }) => ({ ...s, answers: _count.attempts }))
    .filter((s) => s.answers >= s.questionCount);
  const evidence = readyToMoveUp(finished, area, level);

  if (waiting) {
    // `status` again in the filter: the teacher may be deciding right now.
    const where = { id: waiting.id, status: 'PENDING' };
    if (evidence) await prisma.levelSuggestion.updateMany({ where, data: { evidence: JSON.stringify(evidence) } });
    else await prisma.levelSuggestion.deleteMany({ where });
  } else if (evidence) {
    await prisma.levelSuggestion.create({ data: { studentId, area, fromLevel: level, toLevel: level + 1, evidence: JSON.stringify(evidence) } });
  }
}

/** Only the teacher's own students (an admin sees all). */
const scopeFor = (caller: AuthUser) => (caller.role === 'TEACHER' ? { student: { teacherId: caller.id } } : {});

/** Level suggestions waiting for the teacher, oldest first. */
export async function listPendingLevels(caller: AuthUser) {
  const rows = await prisma.levelSuggestion.findMany({
    where: { status: 'PENDING', ...scopeFor(caller) },
    include: { student: { select: { userId: true, user: { select: { name: true, avatarUrl: true, avatarAnimal: true } } } } },
    orderBy: { createdAt: 'asc' },
  });
  return rows.map((s) => ({
    id: s.id,
    createdAt: s.createdAt,
    student: { id: s.student.userId, name: s.student.user.name, avatarUrl: s.student.user.avatarUrl, avatarAnimal: s.student.user.avatarAnimal },
    area: s.area as Area,
    toLevel: s.toLevel,
    evidence: JSON.parse(s.evidence) as LevelEvidence,
  }));
}

/**
 * Record the teacher's decision on a PENDING suggestion: 404 if it is not
 * about their own student, 409 if it was already decided. "Move up" changes
 * the level in the same transaction, one step from the level it was about.
 */
async function decide(caller: AuthUser, id: string, status: 'APPROVED' | 'REJECTED') {
  return prisma.$transaction(async (tx) => {
    const s = await tx.levelSuggestion.findFirst({ where: { id, ...scopeFor(caller) } });
    if (!s) throw new HttpError(404, 'Suggestion not found');
    const area = s.area as Area;

    const { count } = await tx.levelSuggestion.updateMany({
      where: { id: s.id, status: 'PENDING' },
      data: { status, decidedById: caller.id, decidedAt: new Date() },
    });
    if (count === 0) throw new HttpError(409, 'This suggestion has already been decided');

    if (status === 'APPROVED') {
      if (s.toLevel > MAX_LEVEL[area]) throw new HttpError(409, 'This level is not available');
      const moved =
        area === 'learn'
          ? await tx.studentProfile.updateMany({ where: { userId: s.studentId, learnLevel: s.fromLevel }, data: { learnLevel: s.toLevel } })
          : await tx.studentProfile.updateMany({ where: { userId: s.studentId, numbersLevel: s.fromLevel }, data: { numbersLevel: s.toLevel } });
      if (moved.count === 0) throw new HttpError(409, 'The level has already been changed');
    }
    return { id: s.id, status };
  });
}

/** "Move up": the child plays the next level from the next session. */
export const approveLevel = (caller: AuthUser, id: string) => decide(caller, id, 'APPROVED');

/** "Not yet": the child stays, and is suggested again after 3 new sessions if still ready. */
export const rejectLevel = (caller: AuthUser, id: string) => decide(caller, id, 'REJECTED');
