/**
 * The button around one answer, the same in Learn and Numbers: it sways after
 * a wrong tap, fades in the last hint, and after the right answer the right
 * card moves to the centre while the others disappear. With animations off
 * nothing moves. Its size and place come from the grid around it.
 */
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react';
import type { CardMotion, CardState } from '../../components/CardTile';
import { useCalmTap } from '../../components/useCalmTap';

export interface AnswerState {
  state: CardState;
  /** This is the card the child just got right. */
  correct: boolean;
  /** The question is answered and this is another card. */
  gone: boolean;
  /** CSS transform that brings the right card to the centre. */
  toCentre?: string;
  motion: CardMotion;
  motionKey: number;
}

interface Props extends AnswerState {
  /** Accessible name. */
  label: string;
  onTap(e: PointerEvent<HTMLElement> | KeyboardEvent<HTMLElement>): void;
  children: ReactNode;
}

/** From card `i`'s place to the middle of the grid; 100% = one card. */
export function toCentre(i: number, cols: number, rows: number, gap: string): string {
  const x = (cols - 1) / 2 - (i % cols);
  const y = (rows - 1) / 2 - Math.floor(i / cols);
  return `translate(calc(${x} * (100% + ${gap})), calc(${y} * (100% + ${gap}))) scale(1.1)`;
}

/** The white card itself; green when it is (or is shown to be) the right one. */
export const faceClass = (green: boolean) =>
  `ledge flex h-full w-full flex-col items-center justify-center rounded-[clamp(1rem,3.5vmin,2rem)] border-[clamp(3px,0.6vmin,5px)] bg-white [container-type:inline-size] ${
    green ? 'border-[#4e9a6c] [--ledge:#8fc4a3]' : 'border-[#eadfce]'
  }`;

export function AnswerCard({ label, state, correct, gone, toCentre: centre, motion, motionKey, onTap, children }: Props) {
  const tap = useCalmTap(onTap);
  return (
    <button
      type="button"
      {...tap}
      aria-label={label}
      aria-hidden={gone || undefined}
      aria-disabled={gone || correct || state === 'faded'}
      tabIndex={gone ? -1 : undefined}
      className={`relative block h-full w-full rounded-tile ${correct || gone ? 'pointer-events-none' : ''} ${correct ? 'z-10' : ''}`}
      style={{
        opacity: gone ? 0 : state === 'faded' ? 0.28 : 1,
        transform: correct ? centre : undefined,
        transition: 'transform 800ms ease, opacity 450ms ease',
      }}
    >
      {/* key restarts the one-shot sway when motionKey changes */}
      <span key={motionKey} className={`block h-full w-full ${motion === 'sway' ? 'animate-calm-sway' : ''}`} style={{ perspective: '75rem' }}>
        {children}
      </span>
    </button>
  );
}
