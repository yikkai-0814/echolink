/**
 * React hook that runs the errorless state machine (errorless.ts) and plays
 * its feedback. Reusable by any activity where the child picks one card.
 *
 * Feedback (Usability: calm, no harsh sounds):
 *   correct -> soft chime, gentle bounce, glow ring + check mark on the
 *              card (CardTile `correct`), a star floats to the counter
 *   hint1   -> gentle sway of the tapped card, "Let's try again", prompt again
 *   hint2   -> other cards fade, correct card glows, prompt again
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { audioService } from '../../services/audioService';
import type { CardMotion, CardState } from '../../components/CardTile';
import { errorlessStep, initialErrorlessState, type ErrorlessState } from './errorless';
import type { QuestionProps, QuestionResult } from './activityTypes';

/** Pause after success so the child can enjoy the star before moving on. */
export const SUCCESS_PAUSE_MS = 1100;

interface Options {
  targetId: string;
  props: Pick<QuestionProps<unknown>, 'playPrompt' | 'playPhrase' | 'msSincePrompt' | 'onAnswered' | 'onStar'>;
}

export function useErrorlessPrompt({ targetId, props }: Options) {
  const [state, setState] = useState<ErrorlessState>(initialErrorlessState);
  const stateRef = useRef(state);
  const responseMs = useRef<number | null>(null);
  const [motion, setMotion] = useState<{ cardId: string; kind: CardMotion; key: number } | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => () => void (timer.current && window.clearTimeout(timer.current)), []);

  const tap = useCallback(
    (cardId: string, from?: Element | null) => {
      const { next, outcome } = errorlessStep(stateRef.current, cardId, targetId);
      if (outcome === 'ignored') return;
      if (responseMs.current === null) responseMs.current = props.msSincePrompt();
      stateRef.current = next;
      setState(next);

      if (outcome === 'correct') {
        audioService.stopVoice();
        audioService.chime();
        props.onStar(from);
        setMotion({ cardId, kind: 'bounce', key: Date.now() });
        const result: QuestionResult = {
          targetCardId: targetId,
          firstSelectedCardId: next.firstSelectedId!,
          wrongTaps: next.wrongTaps,
          responseMs: Math.round(responseMs.current ?? 0),
        };
        timer.current = window.setTimeout(() => props.onAnswered(result), SUCCESS_PAUSE_MS);
      } else if (outcome === 'hint1') {
        setMotion({ cardId, kind: 'sway', key: Date.now() });
        void props.playPhrase('try_again').then(() => {
          if (stateRef.current.phase === 'waiting') void props.playPrompt();
        });
      } else if (outcome === 'hint2') {
        void props.playPrompt();
      }
    },
    [targetId, props],
  );

  /** Visual state for each card (fade the others / glow the target in hint 2). */
  const cardState = (cardId: string): CardState => {
    if (state.wrongTaps < 2) return 'idle';
    return cardId === targetId ? 'glow' : 'faded';
  };

  const cardMotion = (cardId: string): { motion: CardMotion; motionKey: number } =>
    motion && motion.cardId === cardId ? { motion: motion.kind, motionKey: motion.key } : { motion: null, motionKey: 0 };

  /** The card the child just got right (glow ring + check mark until the next question). */
  const isCorrect = (cardId: string) => state.phase === 'correct' && cardId === targetId;

  return { state, tap, cardState, cardMotion, isCorrect };
}
