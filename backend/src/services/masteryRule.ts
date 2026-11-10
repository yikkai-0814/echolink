/**
 * The Mastery Rule (Proposal Module 3), as a pure function.
 *
 * A card is "mastered" when the child's FIRST-TRY accuracy on that card,
 * across the last 3 sessions in which it appeared, reaches the child's
 * mastery threshold (default 80%).
 *
 * - Only first-try answers count as correct. An answer reached after a hint
 *   (sway, or fade + glow) is not first-try correct, so it counts against
 *   accuracy, even though the child still ended in success.
 * - Older sessions are ignored: the rule looks at recent performance only.
 * - Fewer than 3 sessions with the card = not enough evidence yet.
 * - Accuracy is per answer, so a card asked twice in one session (only
 *   possible in units with fewer than 5 cards) counts twice.
 *
 * No database here: masteryService.ts loads the answers and calls this.
 */

/** "across the last 3 sessions in which it appeared" */
export const MASTERY_SESSION_WINDOW = 3;

export interface CardAnswer {
  sessionId: string;
  /** When the session started (sessions are ordered by this). */
  sessionStartedAt: Date;
  firstTryCorrect: boolean;
}

export interface MasteryEvidence {
  /** Sessions looked at (at most MASTERY_SESSION_WINDOW), newest first. */
  sessionIds: string[];
  answers: number;
  firstTryCorrect: number;
  /** firstTryCorrect / answers, 0..1 */
  accuracy: number;
  threshold: number;
}

export interface MasteryResult {
  mastered: boolean;
  evidence: MasteryEvidence;
}

/**
 * @param answers   every stored answer for ONE card and ONE child (any order)
 * @param threshold the child's mastery threshold, 0..1 (e.g. 0.8)
 */
export function evaluateCard(answers: CardAnswer[], threshold: number): MasteryResult {
  // The last 3 sessions in which this card appeared, newest first.
  const sessionStart = new Map<string, number>();
  for (const a of answers) sessionStart.set(a.sessionId, a.sessionStartedAt.getTime());
  const recent = [...sessionStart.entries()]
    .sort((x, y) => y[1] - x[1])
    .slice(0, MASTERY_SESSION_WINDOW)
    .map(([id]) => id);

  const window = new Set(recent);
  const counted = answers.filter((a) => window.has(a.sessionId));
  const firstTryCorrect = counted.filter((a) => a.firstTryCorrect).length;
  const accuracy = counted.length === 0 ? 0 : firstTryCorrect / counted.length;

  return {
    // The tiny tolerance stops floating-point rounding (e.g. 4/5 vs 0.8) from
    // failing an answer set that exactly meets the threshold.
    mastered: recent.length >= MASTERY_SESSION_WINDOW && accuracy >= threshold - 1e-9,
    evidence: { sessionIds: recent, answers: counted.length, firstTryCorrect, accuracy, threshold },
  };
}
