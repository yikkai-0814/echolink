import { describe, expect, it } from 'vitest';
import { readyToMoveUp, type FinishedSession } from '../src/services/levelRule';

/** Newest first: [level, right answers out of 5]. */
const played = (...list: Array<[number | null, number]>): FinishedSession[] =>
  list.map(([level, right], i) => ({ id: `s${i}`, level, firstTryCorrect: right, answers: 5, startedAt: new Date(2026, 11, 28 - i) }));

describe('ready for the next level', () => {
  it('80% over the last 3 sessions is enough (12 of 15), 11 is not', () => {
    expect(readyToMoveUp(played([1, 4], [1, 4], [1, 4]), 'numbers', 1)).toEqual({ sessionIds: ['s0', 's1', 's2'], answers: 15, firstTryCorrect: 12 });
    expect(readyToMoveUp(played([1, 5], [1, 5], [1, 1]), 'numbers', 1)).toBeNull();
  });
  it('needs 3 sessions, and looks only at the last 3, whatever order they come in', () => {
    expect(readyToMoveUp(played([1, 5], [1, 5]), 'learn', 1)).toBeNull();
    expect(readyToMoveUp(played([1, 5], [1, 5], [1, 5], [1, 0], [1, 0]).reverse(), 'learn', 1)?.firstTryCorrect).toBe(15);
    expect(readyToMoveUp(played([1, 0], [1, 5], [1, 5], [1, 5]), 'learn', 1)).toBeNull();
  });
  it('all 3 must be at the current level; sessions from before levels do not count', () => {
    expect(readyToMoveUp(played([1, 5], [2, 5], [1, 5], [1, 5]), 'learn', 1)).toBeNull();
    expect(readyToMoveUp(played([1, 5], [1, 5], [null, 5]), 'learn', 1)).toBeNull();
  });
  it('never suggests a level that is not built', () => {
    expect(readyToMoveUp(played([2, 5], [2, 5], [2, 5]), 'learn', 2)).toBeNull();
    expect(readyToMoveUp(played([5, 5], [5, 5], [5, 5]), 'numbers', 5)).toBeNull();
  });
});
