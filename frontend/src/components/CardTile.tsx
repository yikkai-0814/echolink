/**
 * One picture card. Used by the learning activities and the AAC board.
 *
 * - Always the same size whatever its state, so the layout never shifts.
 * - Touch via useCalmTap (acts on first touch, ignores repeats < 300 ms).
 * - Visual states for errorless learning:
 *     faded: the other cards after a second wrong tap (stay in place, just soft)
 *     glow:  the correct card after a second wrong tap (soft green halo)
 *     correct: the card the child got right: the same halo plus a gentle
 *              check mark (it fades in; just appears with animations off)
 * - Motion: `motion` + `motionKey` play ONE gentle animation (bounce or sway).
 *   Changing motionKey restarts it. Turned off by the animations-off profile.
 * - `fill`: for tiles with a fixed height (the AAC board). The picture
 *   shrinks to make room for the label, so a long or two-line label
 *   ("hot chocolate", "Saya mahu") can never make the tile taller.
 */
import type { PointerEvent, KeyboardEvent } from 'react';
import type { CardData } from '../services/childBundle';
import { useCalmTap } from './useCalmTap';
import { CheckIcon } from './icons';

export type CardState = 'idle' | 'faded' | 'glow';
export type CardMotion = 'bounce' | 'sway' | null;

interface Props {
  card: CardData;
  onTap?: (card: CardData, e: PointerEvent<HTMLElement> | KeyboardEvent<HTMLElement>) => void;
  showLabel?: boolean;
  state?: CardState;
  /** Answered correctly: glow ring and check mark. */
  correct?: boolean;
  motion?: CardMotion;
  motionKey?: number;
  fill?: boolean;
  className?: string;
}

const MOTION_CLASS = { bounce: 'animate-calm-bounce', sway: 'animate-calm-sway' };

export function CardTile({ card, onTap, showLabel = true, state = 'idle', correct = false, motion = null, motionKey = 0, fill = false, className = '' }: Props) {
  const tap = useCalmTap((e) => onTap?.(card, e));

  return (
    <button
      type="button"
      {...tap}
      aria-label={card.label}
      aria-disabled={state === 'faded'}
      className={`relative block w-full rounded-tile transition-opacity duration-500 ${state === 'faded' ? 'opacity-25' : 'opacity-100'} ${className}`}
    >
      {/* key restarts the one-shot animation when motionKey changes */}
      <span
        key={motionKey}
        className={`relative flex h-full w-full flex-col items-center justify-center rounded-tile bg-calm-surface shadow-soft transition-shadow duration-500 ${
          fill ? 'gap-1 p-2 [container-type:size]' : 'gap-2 p-3'
        } ${state === 'glow' || correct ? 'ring-8 ring-calm-glow shadow-lifted' : ''} ${motion ? MOTION_CLASS[motion] : ''}`}
      >
        <img
          src={card.imageUrl}
          alt=""
          draggable={false}
          className={`w-full object-contain ${fill ? 'min-h-0 flex-1' : 'aspect-square'}`}
        />
        {showLabel && (
          <span
            className={`max-w-full text-center font-extrabold leading-tight text-calm-ink hyphens-auto ${fill ? '' : 'text-3xl'}`}
            // fill: the label scales with the tile (cqw = % of the tile's width),
            // so small tiles (a phone) keep most of their space for the picture.
            style={fill ? { fontSize: 'clamp(0.8125rem, 14cqw, 1.75rem)' } : undefined}
          >
            {card.label}
          </span>
        )}
        {correct && (
          <span
            aria-hidden
            data-check
            className="absolute top-[5%] right-[5%] grid size-[clamp(1.5rem,22cqmin,3.5rem)] animate-calm-appear place-items-center rounded-full bg-calm-glow text-calm-ink shadow-soft"
          >
            <CheckIcon className="h-3/5 w-3/5" />
          </span>
        )}
      </span>
    </button>
  );
}
