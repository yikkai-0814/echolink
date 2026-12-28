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
import { pictureUrl } from './builtInPictures';
import type { Area } from './levelRules';
import type { SettingsPatch } from '../models/studentSchemas';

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
      user: { select: { id: true, name: true, avatarUrl: true, avatarAnimal: true, active: true } },
      teacher: { select: { id: true, name: true } },
      _count: { select: { suggestions: { where: { status: 'PENDING' } }, levelSuggestions: { where: { status: 'PENDING' } } } },
    },
    orderBy: { user: { name: 'asc' } },
  });
  const stars = await starTotals(profiles.map((p) => p.userId));
  return profiles.map((p) => ({
    id: p.userId,
    name: p.user.name,
    avatarUrl: p.user.avatarUrl,
    avatarAnimal: p.user.avatarAnimal,
    active: p.user.active,
    teacher: p.teacher,
    starTotal: stars[p.userId] ?? 0,
    /** Words and levels waiting for the teacher. */
    pendingSuggestions: p._count.suggestions + p._count.levelSuggestions,
  }));
}

export async function getStudent(studentId: string) {
  const p = await prisma.studentProfile.findUnique({
    where: { userId: studentId },
    include: {
      user: { select: { id: true, name: true, avatarUrl: true, avatarAnimal: true, active: true } },
      teacher: { select: { id: true, name: true } },
      assignments: { include: { unit: true } },
      levelSuggestions: { where: { status: 'PENDING' }, select: { area: true, toLevel: true } },
    },
  });
  if (!p) throw new HttpError(404, 'Student not found');
  const stars = await starTotals([studentId]);
  const { user, teacher, assignments, levelSuggestions, userId, teacherId: _t, ...settings } = p;
  return {
    id: userId,
    name: user.name,
    avatarUrl: user.avatarUrl,
    avatarAnimal: user.avatarAnimal,
    active: user.active,
    teacher,
    settings,
    units: assignments.map((a) => ({ id: a.unit.id, key: a.unit.key, nameEn: a.unit.nameEn, nameMs: a.unit.nameMs })),
    starTotal: stars[studentId] ?? 0,
    readyFor: levelSuggestions,
  };
}

// ------------------------------------------------------------------ phase (d)
// Teacher tools. Every function below is only reached through ownsStudent,
// so `studentId` is always one of the caller's own students (or any, for an
// admin).

/**
 * Change some sensory settings (Proposal Module 5).
 * The child's tablet picks them up the next time it loads its bundle
 * (child home screen, or opening the board).
 */
export async function updateSettings(studentId: string, patch: SettingsPatch) {
  const current = await prisma.studentProfile.findUnique({ where: { userId: studentId } });
  if (!current) throw new HttpError(404, 'Student not found');
  const volume = patch.volume ?? current.volume;
  const maxVolume = patch.maxVolume ?? current.maxVolume;
  if (volume > maxVolume) throw new HttpError(400, 'Volume cannot be higher than the maximum volume');

  await prisma.studentProfile.update({ where: { userId: studentId }, data: patch });
  return getStudent(studentId);
}

/**
 * The teacher sets the Learn or Numbers level. A waiting "Move up" suggestion
 * for that area is closed, because it was about the old level.
 */
export async function setLevel(caller: AuthUser, studentId: string, area: Area, level: number) {
  await prisma.$transaction([
    prisma.studentProfile.update({ where: { userId: studentId }, data: area === 'learn' ? { learnLevel: level } : { numbersLevel: level } }),
    prisma.levelSuggestion.updateMany({
      where: { studentId, area, status: 'PENDING' },
      data: { status: 'SUPERSEDED', decidedById: caller.id, decidedAt: new Date() },
    }),
  ]);
  return getStudent(studentId);
}

/** Replace the set of learning units assigned to a student. */
export async function setUnits(studentId: string, unitIds: string[]) {
  const ids = [...new Set(unitIds)];
  const found = await prisma.unit.count({ where: { id: { in: ids } } });
  if (found !== ids.length) throw new HttpError(400, 'Unknown unit');

  await prisma.$transaction([
    prisma.unitAssignment.deleteMany({ where: { studentId, unitId: { notIn: ids } } }),
    ...ids.map((unitId) =>
      prisma.unitAssignment.upsert({
        where: { studentId_unitId: { studentId, unitId } },
        create: { studentId, unitId },
        update: {}, // keep the original assignment date
      }),
    ),
  ]);
  return getStudent(studentId);
}

/** Cards on the child's board (not the core row), in board order. */
export async function listBoardCards(studentId: string) {
  const rows = await prisma.unlockedCard.findMany({
    where: { studentId },
    include: { card: { select: { id: true, key: true, labelEn: true, labelMs: true, imageUrl: true, folderId: true } } },
    orderBy: { unlockedAt: 'asc' },
  });
  return rows.map((r) => ({ ...r.card, imageUrl: pictureUrl(r.card.imageUrl), source: r.source, unlockedAt: r.unlockedAt }));
}

/**
 * The teacher adds a card to the board directly (Proposal Module 2: "or the
 * teacher has added directly"), e.g. a photo of the child's own water bottle.
 * A pending mastery suggestion for the same card is approved at the same
 * time, so it doesn't linger in the queue.
 */
export async function addBoardCard(caller: AuthUser, studentId: string, cardId: string) {
  const card = await prisma.card.findUnique({ where: { id: cardId }, select: { isCore: true, folderId: true } });
  if (!card) throw new HttpError(400, 'Unknown card');
  if (card.isCore) throw new HttpError(400, 'Core-row cards are always on the board');
  if (!card.folderId) throw new HttpError(400, 'This card has no board folder, so it cannot be shown on a board');

  await prisma.$transaction([
    prisma.unlockedCard.upsert({
      where: { studentId_cardId: { studentId, cardId } },
      create: { studentId, cardId, source: 'teacher' },
      update: {}, // already there: keep its position
    }),
    prisma.masterySuggestion.updateMany({
      where: { studentId, cardId, status: 'PENDING' },
      data: { status: 'APPROVED', decidedById: caller.id, decidedAt: new Date() },
    }),
  ]);
  return listBoardCards(studentId);
}

/**
 * Take a card off the board. The cards after it keep their order; the
 * board's paging fills the gap (see frontend aac/boardLayout.ts).
 */
export async function removeBoardCard(studentId: string, cardId: string) {
  await prisma.unlockedCard.deleteMany({ where: { studentId, cardId } });
  return listBoardCards(studentId);
}
