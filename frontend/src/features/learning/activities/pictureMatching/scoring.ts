/**
 * Picture matching session score: first-try accuracy (0..1).
 * An answer reached after a hint is not first-try correct (same rule the
 * server uses for the Mastery Bridge).
 */
import type { QuestionResult } from '../../activityTypes';

export function firstTryAccuracy(results: QuestionResult[]): number {
  if (results.length === 0) return 0;
  return results.filter((r) => r.wrongTaps === 0 && r.firstSelectedCardId === r.targetCardId).length / results.length;
}
