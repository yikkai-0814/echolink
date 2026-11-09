import { describe, expect, it } from 'vitest';
import { errorlessStep, initialErrorlessState, type ErrorlessState } from './errorless';

const TARGET = 'banana';

function run(taps: string[]) {
  let state: ErrorlessState = initialErrorlessState;
  const outcomes = taps.map((t) => {
    const { next, outcome } = errorlessStep(state, t, TARGET);
    state = next;
    return outcome;
  });
  return { state, outcomes };
}

describe('errorless learning protocol', () => {
  it('first-try correct: chime + star, no hints', () => {
    const { state, outcomes } = run(['banana']);
    expect(outcomes).toEqual(['correct']);
    expect(state).toEqual({ phase: 'correct', wrongTaps: 0, firstSelectedId: 'banana' });
  });

  it('1st wrong tap gives the sway hint, then success (Section 5: orange, then banana)', () => {
    const { state, outcomes } = run(['orange', 'banana']);
    expect(outcomes).toEqual(['hint1', 'correct']);
    expect(state.wrongTaps).toBe(1);
    expect(state.firstSelectedId).toBe('orange'); // so it is NOT first-try correct
  });

  it('2nd wrong tap fades the others and guides to the glowing card', () => {
    const { state, outcomes } = run(['orange', 'grape', 'banana']);
    expect(outcomes).toEqual(['hint1', 'hint2', 'correct']);
    expect(state.wrongTaps).toBe(2);
  });

  it('ignores taps on faded cards in the guided stage', () => {
    const { outcomes } = run(['orange', 'grape', 'orange', 'banana']);
    expect(outcomes).toEqual(['hint1', 'hint2', 'ignored', 'correct']);
  });

  it('ignores any tap after success (no double answers)', () => {
    const { outcomes } = run(['banana', 'banana', 'orange']);
    expect(outcomes).toEqual(['correct', 'ignored', 'ignored']);
  });

  it('always ends in success: there is no failure state', () => {
    const { state } = run(['orange', 'grape', 'grape', 'orange', 'banana']);
    expect(state.phase).toBe('correct');
  });
});
