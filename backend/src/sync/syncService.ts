/**
 * Sync service: stores records uploaded from a child's tablet.
 *
 * Rules (Fault Tolerance + Security):
 * - Idempotent: every record is an upsert on its client-generated id.
 * - Records are processed in the order sent. A record that can't be stored
 *   yet (e.g. an answer whose session hasn't arrived) is reported as
 *   "rejected", stays in the tablet's queue and is retried later.
 * - The student id ALWAYS comes from the token, never from the payload, so a
 *   child can only write their own records.
 * - The server derives the scoring facts itself instead of trusting the
 *   tablet: an answer is "first-try correct" only if the first card tapped was
 *   the target (an answer reached after a hint never counts), and stars are
 *   recomputed from the stored answers.
 * - When a learning session is finished, the Mastery Bridge checks the
 *   mastery rule for every card practised in it (masteryService.ts), and
 *   whether the child is ready for the next level (levelService.ts).
 */
import { prisma } from '../db';
import { computeSessionStars } from '../services/starRules';
import { isNumberAnswer, type Area } from '../services/levelRules';
import { evaluateMastery } from '../services/masteryService';
import { evaluateLevel } from '../services/levelService';
import type { SyncRecord } from './syncSchemas';

export interface SyncResult {
  accepted: string[];
  rejected: Array<{ id: string; reason: string }>;
}

class RejectRecord extends Error {}

export async function ingestRecords(studentId: string, records: SyncRecord[]): Promise<SyncResult> {
  const result: SyncResult = { accepted: [], rejected: [] };
  const touchedSessions = new Set<string>();

  for (const record of records) {
    try {
      if (record.type === 'session') {
        await storeSession(studentId, record);
        touchedSessions.add(record.id);
      }
      if (record.type === 'attempt') {
        await storeAttempt(studentId, record);
        touchedSessions.add(record.payload.sessionId);
      }
      if (record.type === 'aac') await storeAacEvent(studentId, record);
      result.accepted.push(record.id);
    } catch (err) {
      if (!(err instanceof RejectRecord)) throw err;
      result.rejected.push({ id: record.id, reason: err.message });
    }
  }

  const finishedAreas = new Set<Area>();
  for (const sessionId of touchedSessions) {
    const finished = await recomputeSession(sessionId);
    // Mastery Bridge: only finished sessions count, so a suggestion never
    // appears halfway through a session. Re-sending the same batch is safe:
    // evaluateMastery() skips cards that already have a suggestion.
    // Numbers are not words, so they are never mastered.
    if (finished?.area === 'learn') await evaluateMastery(studentId, finished.targetIds);
    if (finished) finishedAreas.add(finished.area);
  }
  for (const area of finishedAreas) await evaluateLevel(studentId, area);
  return result;
}

async function storeSession(studentId: string, record: Extract<SyncRecord, { type: 'session' }>) {
  const p = record.payload;
  const existing = await prisma.learningSession.findUnique({ where: { id: record.id }, select: { studentId: true } });
  if (existing && existing.studentId !== studentId) throw new RejectRecord('session belongs to another student');

  if (p.area === 'learn') {
    const assigned = await prisma.unitAssignment.findUnique({ where: { studentId_unitId: { studentId, unitId: p.unitId } } });
    if (!assigned && !existing) throw new RejectRecord('unit is not assigned to this student');
  }

  const data = {
    unitId: p.unitId ?? null,
    area: p.area,
    level: p.level ?? null,
    activityId: p.activityId,
    startedAt: new Date(p.startedAt),
    endedAt: p.endedAt ? new Date(p.endedAt) : null,
    questionCount: p.questionCount,
    scriptedPlanId: p.scriptedPlanId ?? null,
  };
  await prisma.learningSession.upsert({
    where: { id: record.id },
    create: { id: record.id, studentId, ...data },
    // Never "un-finish" a session: an older start record arriving late must
    // not wipe the end time of a newer one.
    update: { ...data, endedAt: data.endedAt ?? undefined },
  });
}

async function storeAttempt(studentId: string, record: Extract<SyncRecord, { type: 'attempt' }>) {
  const p = record.payload;
  const session = await prisma.learningSession.findUnique({ where: { id: p.sessionId }, select: { studentId: true, area: true } });
  if (!session) throw new RejectRecord('session not uploaded yet');
  if (session.studentId !== studentId) throw new RejectRecord('session belongs to another student');

  if (session.area === 'numbers') {
    if (!isNumberAnswer(p.targetCardId) || !isNumberAnswer(p.firstSelectedCardId)) throw new RejectRecord('unknown number');
  } else {
    const cards = await prisma.card.count({ where: { id: { in: [p.targetCardId, p.firstSelectedCardId] } } });
    const expected = p.targetCardId === p.firstSelectedCardId ? 1 : 2;
    if (cards !== expected) throw new RejectRecord('unknown card');
  }

  // Server-side scoring facts (see header comment).
  const firstTryCorrect = p.firstSelectedCardId === p.targetCardId;
  const data = {
    sessionId: p.sessionId,
    targetCardId: p.targetCardId,
    firstSelectedCardId: p.firstSelectedCardId,
    firstTryCorrect,
    wrongTaps: firstTryCorrect ? 0 : Math.max(1, p.wrongTaps),
    hintLevel: firstTryCorrect ? 0 : Math.min(Math.max(1, p.wrongTaps), 2),
    responseMs: p.responseMs,
    createdAt: new Date(p.createdAt),
  };
  await prisma.attempt.upsert({ where: { id: record.id }, create: { id: record.id, ...data }, update: data });
}

async function storeAacEvent(studentId: string, record: Extract<SyncRecord, { type: 'aac' }>) {
  const p = record.payload;
  const existing = await prisma.aacEvent.findUnique({ where: { id: record.id }, select: { studentId: true } });
  if (existing && existing.studentId !== studentId) throw new RejectRecord('sentence belongs to another student');

  // Only real cards. (We deliberately don't require them to be on the board
  // NOW: a teacher may remove a card while the tablet is offline, and the
  // sentence the child already said must still be stored.)
  const known = await prisma.card.count({ where: { id: { in: [...new Set(p.cardIds)] } } });
  if (known !== new Set(p.cardIds).size) throw new RejectRecord('unknown card');

  const data = {
    cardIds: JSON.stringify(p.cardIds),
    sentenceText: p.sentenceText,
    language: p.language,
    createdAt: new Date(p.createdAt),
  };
  await prisma.aacEvent.upsert({ where: { id: record.id }, create: { id: record.id, studentId, ...data }, update: data });
}

/**
 * Re-derive a session's totals from its stored answers.
 * @returns the area and what was asked, if the session is now complete (null otherwise)
 */
async function recomputeSession(sessionId: string): Promise<{ area: Area; targetIds: string[] } | null> {
  const session = await prisma.learningSession.findUnique({
    where: { id: sessionId },
    include: { attempts: { select: { firstTryCorrect: true, targetCardId: true } } },
  });
  if (!session) return null;
  const answered = session.attempts.length;
  // "Completed" = the tablet reported the end of the session and every
  // question has an answer.
  const completed = session.endedAt !== null && answered >= session.questionCount;
  await prisma.learningSession.update({
    where: { id: sessionId },
    data: {
      firstTryCorrect: session.attempts.filter((a) => a.firstTryCorrect).length,
      starsEarned: computeSessionStars(answered, completed),
    },
  });
  // A finished scripted demo session uses up its script.
  if (completed && session.scriptedPlanId) {
    await prisma.scriptedPlan.updateMany({
      where: { id: session.scriptedPlanId, studentId: session.studentId, consumedAt: null },
      data: { consumedAt: new Date() },
    });
  }
  return completed ? { area: session.area as Area, targetIds: [...new Set(session.attempts.map((a) => a.targetCardId))] } : null;
}
