/**
 * Errorless Learning Protocol (Proposal Module 1), as a pure state machine.
 *
 *   tap correct card ............ "correct": calm chime + star, then the Next button
 *   1st wrong tap ............... "hint1":   that card sways softly, the prompt
 *                                            repeats ("Let's try again")
 *   2nd wrong tap ............... "hint2":   the other cards fade, the correct
 *                                            card glows: the child is guided
 *                                            to success
 *   taps on faded cards / after success are ignored.
 *
 * Every attempt therefore ends in success; there is no failure state.
 * Kept free of React and audio so it can be unit-tested (errorless.test.ts).
 */
export interface ErrorlessState {
  phase: 'waiting' | 'correct';
  wrongTaps: 0 | 1 | 2;
  /** First card tapped in this question (decides "first-try correct"). */
  firstSelectedId: string | null;
}

export type ErrorlessOutcome = 'correct' | 'hint1' | 'hint2' | 'ignored';

export const initialErrorlessState: ErrorlessState = { phase: 'waiting', wrongTaps: 0, firstSelectedId: null };

export function errorlessStep(
  state: ErrorlessState,
  tappedId: string,
  targetId: string,
): { next: ErrorlessState; outcome: ErrorlessOutcome } {
  if (state.phase === 'correct') return { next: state, outcome: 'ignored' };

  const firstSelectedId = state.firstSelectedId ?? tappedId;

  if (tappedId === targetId) {
    return { next: { ...state, phase: 'correct', firstSelectedId }, outcome: 'correct' };
  }
  if (state.wrongTaps === 0) {
    return { next: { ...state, wrongTaps: 1, firstSelectedId }, outcome: 'hint1' };
  }
  if (state.wrongTaps === 1) {
    return { next: { ...state, wrongTaps: 2, firstSelectedId }, outcome: 'hint2' };
  }
  // Guided stage: only the glowing card responds.
  return { next: state, outcome: 'ignored' };
}
