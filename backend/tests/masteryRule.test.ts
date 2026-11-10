/**
 * The mastery rule on its own (no database): first-try accuracy on one card
 * across the last 3 sessions in which it appeared must reach the threshold.
 */
import { describe, expect, it } from 'vitest';
import { evaluateCard, type CardAnswer } from '../src/services/masteryRule';

/** One answer per session; `results[0]` is the oldest session. */
function history(...results: boolean[]): CardAnswer[] {
  return results.map((firstTryCorrect, i) => ({
    sessionId: `s${i + 1}`,
    sessionStartedAt: new Date(2026, 10, 1 + i),
    firstTryCorrect,
  }));
}

describe('mastery rule', () => {
  it('is mastered at 3 of the last 3 sessions correct on the first try (the Apple demo)', () => {
    const r = evaluateCard(history(true, true, true), 0.8);
    expect(r.mastered).toBe(true);
    expect(r.evidence).toMatchObject({ answers: 3, firstTryCorrect: 3, accuracy: 1, threshold: 0.8 });
    expect(r.evidence.sessionIds).toEqual(['s3', 's2', 's1']);
  });

  it('needs 3 sessions of evidence: 2 of 2 is not enough yet', () => {
    expect(evaluateCard(history(true, true), 0.8).mastered).toBe(false);
  });

  it('is not mastered at 2 of 3 (67%) with the default 80% threshold', () => {
    expect(evaluateCard(history(true, false, true), 0.8).mastered).toBe(false);
  });

  it('uses the child’s own threshold (2 of 3 passes at 60%)', () => {
    expect(evaluateCard(history(true, false, true), 0.6).mastered).toBe(true);
  });

  it('only looks at the last 3 sessions: an early mistake no longer counts', () => {
    const r = evaluateCard(history(false, false, true, true, true), 0.8);
    expect(r.mastered).toBe(true);
    expect(r.evidence.sessionIds).toEqual(['s5', 's4', 's3']);
  });

  it('a recent mistake does count: answers reached after a hint are not first-try correct', () => {
    expect(evaluateCard(history(true, true, true, false), 0.8).mastered).toBe(false);
  });

  it('counts every answer when a card was asked twice in one session', () => {
    const twice: CardAnswer[] = [
      ...history(true, true),
      { sessionId: 's3', sessionStartedAt: new Date(2026, 10, 9), firstTryCorrect: true },
      { sessionId: 's3', sessionStartedAt: new Date(2026, 10, 9), firstTryCorrect: false },
    ];
    const r = evaluateCard(twice, 0.8);
    expect(r.evidence).toMatchObject({ answers: 4, firstTryCorrect: 3, accuracy: 0.75 });
    expect(r.mastered).toBe(false);
  });

  it('meets the threshold exactly (4 of 5 = 80%) despite floating-point rounding', () => {
    const answers: CardAnswer[] = [true, true, false, true, true].map((ok, i) => ({
      sessionId: `s${Math.min(i, 2)}`,
      sessionStartedAt: new Date(2026, 10, 1 + Math.min(i, 2)),
      firstTryCorrect: ok,
    }));
    expect(evaluateCard(answers, 0.8).mastered).toBe(true);
  });

  it('is not mastered with no answers', () => {
    expect(evaluateCard([], 0.8)).toMatchObject({ mastered: false, evidence: { answers: 0, accuracy: 0 } });
  });
});
