/**
 * One picture card. Used by the learning activities and the AAC board.
 *
 * - Always the same size whatever its state, so the layout never shifts.
 * - Touch via useCalmTap (acts on first touch, ignores repeats < 300 ms).
 * - Visual states for errorless learning:
 *     faded: the other cards after a second wrong tap (stay in place, just soft)
 *     glow:  the correct card after a second wrong tap (soft green halo)
 * - Motion: `motion` + `motionKey` play ONE gentle animation (bounce or sway).
 *   Changing motionKey restarts it. Turned off by the animations-off profile.
 */
import type { PointerEvent, KeyboardEvent } from 'react';
import type { CardData } from '../services/childBundle';
import { useCalmTap } from './useCalmTap';

export type CardState = 'idle' | 'faded' | 'glow';
export type CardMotion = 'bounce' | 'sway' | null;

interface Props {
  card: CardData;
  onTap?: (card: CardData, e: PointerEvent<HTMLElement> | KeyboardEvent<HTMLElement>) => void;
  showLabel?: boolean;
  state?: CardState;
  motion?: CardMotion;
  motionKey?: number;
  className?: string;
}

const MOTION_CLASS = { bounce: 'animate-calm-bounce', sway: 'animate-calm-sway' };

export function CardTile({ card, onTap, showLabel = true, state = 'idle', motion = null, motionKey = 0, className = '' }: Props) {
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
        className={`flex h-full w-full flex-col items-center justify-center gap-2 rounded-tile bg-calm-surface p-3 shadow-soft transition-shadow duration-500 ${
          state === 'glow' ? 'ring-8 ring-calm-glow shadow-lifted' : ''
        } ${motion ? MOTION_CLASS[motion] : ''}`}
      >
        <img src={card.imageUrl} alt="" draggable={false} className="aspect-square w-full object-contain" />
        {showLabel && <span className="text-xl font-semibold leading-tight text-calm-ink">{card.label}</span>}
      </span>
    </button>
  );
}
