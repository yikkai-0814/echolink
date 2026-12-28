/**
 * When is a child ready for the next level? A pure function, like
 * masteryRule.ts; levelService.ts loads the sessions and calls it.
 *
 * Ready = at least 80% right on the first tap, over the child's last 3
 * finished sessions in that area, all played at the current level.
 *
 * - All 3 must be at the current level: after a level change the child starts
 *   collecting again, and old results from before a change never count.
 * - Sessions with no level (from before levels existed) are not evidence.
 */
import { MAX_LEVEL, type Area } from './levelRules';

export const LEVEL_SESSION_WINDOW = 3;
export const LEVEL_UP_AT = 0.8;

export interface FinishedSession {
  id: string;
  startedAt: Date;
  level: number | null;
  answers: number;
  firstTryCorrect: number;
}

/** Stored with the suggestion and shown to the teacher: "13 of 15 right". */
export interface LevelEvidence {
  /** Newest first. */
  sessionIds: string[];
  answers: number;
  firstTryCorrect: number;
}

/**
 * @param sessions the child's finished sessions in ONE area (any order)
 * @returns the evidence when the child is ready for `level + 1`, otherwise null
 */
export function readyToMoveUp(sessions: FinishedSession[], area: Area, level: number): LevelEvidence | null {
  if (level >= MAX_LEVEL[area]) return null;
  const last = [...sessions].sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime()).slice(0, LEVEL_SESSION_WINDOW);
  if (last.length < LEVEL_SESSION_WINDOW || last.some((s) => s.level !== level)) return null;

  const answers = last.reduce((n, s) => n + s.answers, 0);
  const firstTryCorrect = last.reduce((n, s) => n + s.firstTryCorrect, 0);
  // The tiny tolerance stops rounding from failing exactly 80% (12 of 15).
  if (firstTryCorrect / answers < LEVEL_UP_AT - 1e-9) return null;
  return { sessionIds: last.map((s) => s.id), answers, firstTryCorrect };
}
