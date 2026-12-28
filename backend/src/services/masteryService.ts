/**
 * Mastery Bridge (Proposal Module 3): links the Receptive Learning Engine to
 * the Expressive AAC Engine.
 *
 *   answers synced -> evaluateMastery()  -> MasterySuggestion (PENDING)
 *   teacher clicks Approve -> approveSuggestion() -> UnlockedCard
 *   -> the card is on the child's board the next time the board loads
 *
 * The rule itself lives in masteryRule.ts (pure, unit-tested). This file
 * loads the data, applies it, and enforces "teacher in control": nothing is
 * added to a child's board without a teacher's approval.
 */
import { prisma } from '../db';
import type { AuthUser } from '../models/roles';
import { HttpError } from '../middleware/errorHandler';
import { pictureUrl } from './builtInPictures';
import { MASTERY_FROM_LEVEL } from './levelRules';
import { evaluateCard, type MasteryEvidence } from './masteryRule';

/**
 * Check the mastery rule for some cards of one child, and create a PENDING
 * suggestion for every card that now meets it.
 *
 * Called by the sync service when a session finishes. Safe to call again
 * with the same data (re-synced batches): a card is skipped when it
 * - is a core-row card (always on the board anyway), or has been deleted,
 * - is already on the child's board,
 * - already has a PENDING suggestion, or
 * - was turned down ("Not yet") and has not been practised since.
 *
 * @returns the ids of the suggestions created
 */
export async function evaluateMastery(studentId: string, cardIds: string[]): Promise<string[]> {
  if (cardIds.length === 0) return [];
  const profile = await prisma.studentProfile.findUnique({ where: { userId: studentId }, select: { masteryThreshold: true } });
  if (!profile) return [];

  const [cards, unlocked, suggestions, attempts] = await Promise.all([
    prisma.card.findMany({ where: { id: { in: cardIds }, isCore: false, folderId: { not: null } }, select: { id: true } }),
    prisma.unlockedCard.findMany({ where: { studentId, cardId: { in: cardIds } }, select: { cardId: true } }),
    prisma.masterySuggestion.findMany({
      where: { studentId, cardId: { in: cardIds }, status: { in: ['PENDING', 'REJECTED'] } },
      select: { cardId: true, status: true, decidedAt: true },
    }),
    prisma.attempt.findMany({
      where: {
        targetCardId: { in: cardIds },
        session: { studentId, OR: [{ level: null }, { level: { gte: MASTERY_FROM_LEVEL } }] },
      },
      select: { targetCardId: true, firstTryCorrect: true, session: { select: { id: true, startedAt: true } } },
    }),
  ]);

  const onBoard = new Set(unlocked.map((u) => u.cardId));
  const created: string[] = [];

  for (const { id: cardId } of cards) {
    if (onBoard.has(cardId)) continue;
    const previous = suggestions.filter((s) => s.cardId === cardId);
    if (previous.some((s) => s.status === 'PENDING')) continue;

    const answers = attempts
      .filter((a) => a.targetCardId === cardId)
      .map((a) => ({ sessionId: a.session.id, sessionStartedAt: a.session.startedAt, firstTryCorrect: a.firstTryCorrect }));
    const result = evaluateCard(answers, profile.masteryThreshold);
    if (!result.mastered) continue;

    // After "Not yet", only suggest again once the child has practised the
    // card in a session that started after the teacher's decision.
    const latestSession = Math.max(...answers.map((a) => a.sessionStartedAt.getTime()));
    const lastRejected = Math.max(0, ...previous.map((s) => s.decidedAt?.getTime() ?? 0));
    if (latestSession <= lastRejected) continue;

    const suggestion = await prisma.masterySuggestion.create({
      data: { studentId, cardId, evidence: JSON.stringify(result.evidence) },
    });
    created.push(suggestion.id);
  }
  return created;
}

/** Only the teacher's own students (an admin sees all). */
const scopeFor = (caller: AuthUser) => (caller.role === 'TEACHER' ? { student: { teacherId: caller.id } } : {});

/** The approval queue on the Teacher Dashboard: pending suggestions, oldest first. */
export async function listPendingSuggestions(caller: AuthUser) {
  const rows = await prisma.masterySuggestion.findMany({
    where: { status: 'PENDING', ...scopeFor(caller) },
    include: {
      student: { select: { userId: true, user: { select: { name: true, avatarUrl: true, avatarAnimal: true } } } },
      card: { select: { id: true, key: true, labelEn: true, imageUrl: true, folder: { select: { nameEn: true } } } },
    },
    orderBy: { createdAt: 'asc' },
  });
  return rows.map((s) => ({
    id: s.id,
    createdAt: s.createdAt,
    student: { id: s.student.userId, name: s.student.user.name, avatarUrl: s.student.user.avatarUrl, avatarAnimal: s.student.user.avatarAnimal },
    card: { id: s.card.id, key: s.card.key, label: s.card.labelEn, imageUrl: pictureUrl(s.card.imageUrl) },
    folderName: s.card.folder?.nameEn ?? null,
    evidence: JSON.parse(s.evidence) as MasteryEvidence,
  }));
}

type Decision = 'APPROVED' | 'REJECTED';

/**
 * Record the teacher's decision on a PENDING suggestion.
 * - 404 if it doesn't exist or belongs to another teacher's student (same
 *   privacy rule as ownsStudent.ts).
 * - 409 if it was already decided. The status check and the update happen in
 *   one transaction, so two quick clicks (or two open tabs) can't both win.
 * - APPROVED also puts the card on the child's board, in the same transaction.
 */
async function decide(caller: AuthUser, suggestionId: string, status: Decision) {
  return prisma.$transaction(async (tx) => {
    const s = await tx.masterySuggestion.findFirst({ where: { id: suggestionId, ...scopeFor(caller) } });
    if (!s) throw new HttpError(404, 'Suggestion not found');

    const { count } = await tx.masterySuggestion.updateMany({
      where: { id: s.id, status: 'PENDING' },
      data: { status, decidedById: caller.id, decidedAt: new Date() },
    });
    if (count === 0) throw new HttpError(409, 'This suggestion has already been decided');

    if (status === 'APPROVED') {
      await tx.unlockedCard.upsert({
        where: { studentId_cardId: { studentId: s.studentId, cardId: s.cardId } },
        create: { studentId: s.studentId, cardId: s.cardId, source: 'mastery' },
        update: {}, // already on the board (e.g. added directly by the teacher): keep its position
      });
    }
    return { id: s.id, status };
  });
}

/** One-click promotion: the card goes onto the child's board. */
export const approveSuggestion = (caller: AuthUser, suggestionId: string) => decide(caller, suggestionId, 'APPROVED');

/** "Not yet": the card stays off the board until the child practises it again. */
export const rejectSuggestion = (caller: AuthUser, suggestionId: string) => decide(caller, suggestionId, 'REJECTED');
