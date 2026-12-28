/**
 * Progress Tracking & Reports (Proposal Module 8), as a PURE function.
 *
 * Turns one child's stored records into the numbers on the Teacher
 * Dashboard. No database access here (progressService.ts loads the rows), so
 * every rule can be unit-tested (tests/progressReport.test.ts).
 *
 * Definitions (shown to teachers next to the numbers):
 * - Accuracy        = answers correct on the FIRST tap / all answers. An
 *                     answer reached after a hint is not first-try correct
 *                     (same rule as the Mastery Bridge).
 * - Hints           = answers that needed the errorless prompt: level 1
 *                     (card sways, prompt repeats) or level 2 (other cards
 *                     fade, correct card glows).
 * - Response time   = MEDIAN time from the end of the audio prompt to the
 *                     first tap. The median is used because one long pause
 *                     (child looks away) would distort an average.
 * - AAC usage       = sentences spoken from the sentence strip, the most
 *                     used cards, and how many sentences had 2+ words.
 */

export interface ReportCard {
  id: string;
  label: string;
  imageUrl: string;
  unitId: string | null;
}

export interface ReportAttempt {
  sessionId: string;
  targetCardId: string;
  firstTryCorrect: boolean;
  hintLevel: number;
  responseMs: number;
  createdAt: Date;
}

export interface ReportSession {
  id: string;
  /** "learn" | "numbers" */
  area: string;
  unitId: string | null;
  activityId: string;
  startedAt: Date;
  endedAt: Date | null;
  questionCount: number;
  firstTryCorrect: number;
  starsEarned: number;
  answered: number;
}

export interface ReportAacEvent {
  id: string;
  cardIds: string[];
  sentenceText: string;
  createdAt: Date;
}

export interface ReportInput {
  cards: Map<string, ReportCard>;
  unitNames: Map<string, string>;
  attempts: ReportAttempt[];
  sessions: ReportSession[];
  aacEvents: ReportAacEvent[];
  boardCardIds: Set<string>;
  pendingCardIds: Set<string>;
}

export const RECENT_SESSIONS = 20;
export const RECENT_SENTENCES = 50;
export const TOP_CARDS = 8;

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
}

const ratio = (part: number, whole: number) => (whole === 0 ? null : part / whole);

function tally(attempts: ReportAttempt[]) {
  const firstTryCorrect = attempts.filter((a) => a.firstTryCorrect).length;
  return {
    answers: attempts.length,
    firstTryCorrect,
    accuracy: ratio(firstTryCorrect, attempts.length),
    hinted: attempts.filter((a) => a.hintLevel > 0).length,
    strongHints: attempts.filter((a) => a.hintLevel >= 2).length,
    medianResponseMs: median(attempts.map((a) => a.responseMs)),
  };
}

function groupBy<T>(items: T[], key: (t: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const k = key(item);
    map.set(k, [...(map.get(k) ?? []), item]);
  }
  return map;
}

export function buildProgressReport(input: ReportInput) {
  const { cards, unitNames, attempts, sessions, aacEvents } = input;
  const unitName = (id: string | null) => (id ? (unitNames.get(id) ?? 'Unknown unit') : 'Board only');

  const numbers = new Set(sessions.filter((s) => s.area === 'numbers').map((s) => s.id));

  // A deleted card has no unit any more: its answers stay with the unit that was played.
  const sessionUnit = new Map(sessions.map((s) => [s.id, s.unitId]));

  // ---- receptive learning: per word (or number), then per unit (category)
  const words = [...groupBy(attempts, (a) => a.targetCardId)].map(([cardId, list]) => {
    const card = cards.get(cardId);
    const last = list.reduce((latest, a) => (a.createdAt > latest ? a.createdAt : latest), list[0].createdAt);
    return {
      cardId,
      label: card?.label ?? (numbers.has(list[0].sessionId) ? cardId.replace('number:', 'Number ') : 'Deleted card'),
      imageUrl: card?.imageUrl ?? null,
      unitName: numbers.has(list[0].sessionId) ? 'Numbers' : unitName(card?.unitId ?? sessionUnit.get(list[0].sessionId) ?? null),
      ...tally(list),
      lastPractisedAt: last,
      onBoard: input.boardCardIds.has(cardId),
      pendingSuggestion: input.pendingCardIds.has(cardId),
    };
  });
  words.sort((a, b) => a.unitName.localeCompare(b.unitName) || a.label.localeCompare(b.label));

  // By the unit of the word asked: a level 1 session also asks for a few words from other units.
  const units = [...groupBy(attempts, (a) =>
    numbers.has(a.sessionId) ? 'numbers' : (cards.get(a.targetCardId)?.unitId ?? sessionUnit.get(a.sessionId) ?? 'unknown'),
  )]
    .map(([unitId, list]) => ({ unitId, name: unitId === 'numbers' ? 'Numbers' : unitName(unitId), ...tally(list) }))
    .sort((a, b) => a.name.localeCompare(b.name));

  // ---- sessions, newest first
  const recentSessions = [...sessions]
    .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime())
    .slice(0, RECENT_SESSIONS)
    .map((s) => ({
      id: s.id,
      startedAt: s.startedAt,
      unitName: s.area === 'numbers' ? 'Numbers' : unitName(s.unitId),
      activityId: s.activityId,
      questionCount: s.questionCount,
      answered: s.answered,
      firstTryCorrect: s.firstTryCorrect,
      stars: s.starsEarned,
      completed: s.endedAt !== null && s.answered >= s.questionCount,
    }));

  // ---- AAC usage
  const useCount = new Map<string, number>();
  for (const e of aacEvents) for (const id of e.cardIds) useCount.set(id, (useCount.get(id) ?? 0) + 1);
  const topCards = [...useCount]
    .sort((a, b) => b[1] - a[1] || (cards.get(a[0])?.label ?? '').localeCompare(cards.get(b[0])?.label ?? ''))
    .slice(0, TOP_CARDS)
    .map(([cardId, count]) => ({ cardId, label: cards.get(cardId)?.label ?? 'Deleted card', imageUrl: cards.get(cardId)?.imageUrl ?? null, count }));
  const sentences = [...aacEvents]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, RECENT_SENTENCES)
    .map((e) => ({ id: e.id, createdAt: e.createdAt, text: e.sentenceText, words: e.cardIds.length }));

  const overall = tally(attempts);
  return {
    summary: {
      sessions: sessions.length,
      completedSessions: countCompleted(sessions),
      answers: overall.answers,
      firstTryCorrect: overall.firstTryCorrect,
      accuracy: overall.accuracy,
      hinted: overall.hinted,
      medianResponseMs: overall.medianResponseMs,
      stars: sessions.reduce((sum, s) => sum + s.starsEarned, 0),
      sentences: aacEvents.length,
      multiWordSentences: aacEvents.filter((e) => e.cardIds.length >= 2).length,
    },
    words,
    units,
    sessions: recentSessions,
    aac: { topCards, sentences },
  };
}

function countCompleted(sessions: ReportSession[]) {
  return sessions.filter((s) => s.endedAt !== null && s.answered >= s.questionCount).length;
}

export type ProgressReport = ReturnType<typeof buildProgressReport>;
