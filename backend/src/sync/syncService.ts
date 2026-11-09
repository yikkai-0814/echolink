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
 */
import { prisma } from '../db';
import { computeSessionStars } from '../services/starRules';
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
      if (record.type === 'session') await storeSession(studentId, record);
      if (record.type === 'attempt') await storeAttempt(studentId, record);
      touchedSessions.add(record.type === 'session' ? record.id : record.payload.sessionId);
      result.accepted.push(record.id);
    } catch (err) {
      if (!(err instanceof RejectRecord)) throw err;
      result.rejected.push({ id: record.id, reason: err.message });
    }
  }

  for (const sessionId of touchedSessions) await recomputeSession(sessionId);
  // Phase (c) hooks the Mastery Bridge in here: evaluate the mastery rule for
  // the cards practised in these sessions.
  return result;
}

async function storeSession(studentId: string, record: Extract<SyncRecord, { type: 'session' }>) {
  const p = record.payload;
  const existing = await prisma.learningSession.findUnique({ where: { id: record.id }, select: { studentId: true } });
  if (existing && existing.studentId !== studentId) throw new RejectRecord('session belongs to another student');

  const assigned = await prisma.unitAssignment.findUnique({ where: { studentId_unitId: { studentId, unitId: p.unitId } } });
  if (!assigned && !existing) throw new RejectRecord('unit is not assigned to this student');

  const data = {
    unitId: p.unitId,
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
  const session = await prisma.learningSession.findUnique({ where: { id: p.sessionId }, select: { studentId: true } });
  if (!session) throw new RejectRecord('session not uploaded yet');
  if (session.studentId !== studentId) throw new RejectRecord('session belongs to another student');

  const cards = await prisma.card.count({ where: { id: { in: [p.targetCardId, p.firstSelectedCardId] } } });
  const expected = p.targetCardId === p.firstSelectedCardId ? 1 : 2;
  if (cards !== expected) throw new RejectRecord('unknown card');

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

/** Re-derive a session's totals from its stored answers. */
async function recomputeSession(sessionId: string) {
  const session = await prisma.learningSession.findUnique({
    where: { id: sessionId },
    include: { attempts: { select: { firstTryCorrect: true } } },
  });
  if (!session) return;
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
}
