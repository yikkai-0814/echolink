/**
 * One picture card on the Talk board: a raised white card, with a gold edge for
 * a core word and a blue one for the others.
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
  /** Phones: a thinner edge, so the picture stays big. */
  small?: boolean;
  className?: string;
}

const MOTION_CLASS = { bounce: 'animate-calm-bounce', sway: 'animate-calm-sway' };

export function CardTile({ card, onTap, showLabel = true, state = 'idle', correct = false, motion = null, motionKey = 0, fill = false, small = false, className = '' }: Props) {
  const tap = useCalmTap((e) => onTap?.(card, e));

  return (
    <button
      type="button"
      {...tap}
      aria-label={card.label}
      aria-disabled={state === 'faded'}
      className={`relative block w-full rounded-[1.375rem] transition-opacity duration-500 ${state === 'faded' ? 'opacity-25' : 'opacity-100'} ${className}`}
    >
      {/* key restarts the one-shot animation when motionKey changes */}
      <span
        key={motionKey}
        className={`relative flex h-full w-full flex-col items-center justify-center rounded-[1.375rem] bg-white ledge-low ${
          card.isCore ? 'border-[#e5b95a] [--ledge:#ddb866]' : 'border-[#8dbbe3] [--ledge:#b4cfe6]'
        } ${small ? 'border-[3px]' : 'border-4'} ${
          fill ? `${small ? 'gap-0.5 p-1' : 'gap-1 px-1.5 py-2'} [container-type:size]` : 'gap-2 p-3'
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
            // fill: the label scales with the tile (cqw / cqh = % of the tile's width / height),
            // so small tiles (a phone) keep most of their space for the picture.
            style={fill ? { fontSize: 'clamp(0.8125rem, min(17cqw, 24cqh), 1.5rem)' } : undefined}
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
