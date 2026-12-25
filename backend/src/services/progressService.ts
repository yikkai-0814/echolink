/**
 * Loads one child's records for the Teacher Dashboard and hands them to the
 * pure report builder (progressReport.ts).
 *
 * Reached only through ownsStudent, so a teacher can only ever load their
 * own students' progress.
 */
import { prisma } from '../db';
import { HttpError } from '../middleware/errorHandler';
import { pictureUrl } from './builtInPictures';
import { buildProgressReport } from './progressReport';

const DAY_MS = 24 * 60 * 60 * 1000;

/** @param days only records from the last `days` days (undefined = all time) */
export async function getProgress(studentId: string, days?: number) {
  const profile = await prisma.studentProfile.findUnique({ where: { userId: studentId }, select: { masteryThreshold: true } });
  if (!profile) throw new HttpError(404, 'Student not found');
  const since = days ? new Date(Date.now() - days * DAY_MS) : undefined;

  const [sessions, aacEvents, board, pending, units] = await Promise.all([
    prisma.learningSession.findMany({
      where: { studentId, ...(since && { startedAt: { gte: since } }) },
      include: { attempts: true },
    }),
    prisma.aacEvent.findMany({ where: { studentId, ...(since && { createdAt: { gte: since } }) } }),
    prisma.unlockedCard.findMany({ where: { studentId }, select: { cardId: true } }),
    prisma.masterySuggestion.findMany({ where: { studentId, status: 'PENDING' }, select: { cardId: true } }),
    prisma.unit.findMany({ select: { id: true, nameEn: true } }),
  ]);

  const attempts = sessions.flatMap((s) => s.attempts);
  const aacCardIds = aacEvents.flatMap((e) => JSON.parse(e.cardIds) as string[]);
  const cardIds = [...new Set([...attempts.map((a) => a.targetCardId), ...aacCardIds])];
  const cards = await prisma.card.findMany({
    where: { id: { in: cardIds } },
    select: { id: true, labelEn: true, imageUrl: true, unitId: true },
  });

  const report = buildProgressReport({
    cards: new Map(cards.map((c) => [c.id, { id: c.id, label: c.labelEn, imageUrl: pictureUrl(c.imageUrl), unitId: c.unitId }])),
    unitNames: new Map(units.map((u) => [u.id, u.nameEn])),
    attempts,
    sessions: sessions.map(({ attempts: list, ...s }) => ({ ...s, answered: list.length })),
    aacEvents: aacEvents.map((e) => ({ ...e, cardIds: JSON.parse(e.cardIds) as string[] })),
    boardCardIds: new Set(board.map((b) => b.cardId)),
    pendingCardIds: new Set(pending.map((p) => p.cardId)),
  });
  return { days: days ?? null, masteryThreshold: profile.masteryThreshold, ...report };
}
