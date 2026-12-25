/**
 * One picture card in Learn.
 *
 * The word (profile setting "Show the word"):
 *   after   hidden until the right answer, then the card turns over to it
 *   always  under every picture from the start
 *   never   not shown
 * While the word is hidden it is not in the accessible name either.
 *
 * The right card also moves to the centre (`toCentre`). With animations off
 * it stays where it is and simply changes. Cards keep their size and place
 * until the question is answered.
 */
import type { KeyboardEvent, PointerEvent } from 'react';
import type { CardData, ShowWord } from '../../services/childBundle';
import type { CardMotion, CardState } from '../../components/CardTile';
import { useCalmTap } from '../../components/useCalmTap';

interface Props {
  card: CardData;
  /** 1, 2, 3...: the name for screen readers while the word is hidden. */
  position: number;
  showWord: ShowWord;
  state: CardState;
  /** This is the card the child just got right. */
  correct: boolean;
  /** The question is answered and this is another card. */
  gone: boolean;
  /** CSS transform that brings the right card to the centre. */
  toCentre?: string;
  motion: CardMotion;
  motionKey: number;
  onTap(card: CardData, e: PointerEvent<HTMLElement> | KeyboardEvent<HTMLElement>): void;
}

/** The word fits on the card: its longest part decides the size (% of the card's width). */
export const wordSize = (label: string) => Math.min(18, 135 / Math.max(...label.split(/\s+/).map((w) => w.length), 1));

function Face({ card, word, green, back = false }: { card: CardData; word: boolean; green: boolean; back?: boolean }) {
  return (
    <span aria-hidden className={`absolute inset-0 [backface-visibility:hidden] ${back ? '[transform:rotateY(180deg)]' : ''}`}>
      <span
        className={`ledge [container-type:inline-size] flex h-full w-full flex-col items-center justify-center gap-[3%] rounded-[clamp(1rem,3.5vmin,2rem)] border-[clamp(3px,0.6vmin,5px)] bg-white p-[8%] ${
          green ? 'border-[#4e9a6c] [--ledge:#8fc4a3]' : 'border-[#eadfce]'
        }`}
      >
        <img src={card.imageUrl} alt="" draggable={false} className="min-h-0 w-full flex-1 object-contain" />
        {word && (
          <span data-word className="max-w-full text-center leading-tight font-extrabold" style={{ fontSize: `${wordSize(card.label)}cqw` }}>
            {card.label}
          </span>
        )}
      </span>
    </span>
  );
}

export function LearnCard({ card, position, showWord, state, correct, gone, toCentre, motion, motionKey, onTap }: Props) {
  const tap = useCalmTap((e) => onTap(card, e));
  const turned = correct && showWord === 'after';
  const named = correct || showWord === 'always';

  return (
    <button
      type="button"
      {...tap}
      aria-label={named ? card.label : `Picture ${position}`}
      aria-hidden={gone || undefined}
      aria-disabled={gone || correct || state === 'faded'}
      tabIndex={gone ? -1 : undefined}
      className={`relative block h-full w-full rounded-tile ${correct || gone ? 'pointer-events-none' : ''} ${correct ? 'z-10' : ''}`}
      style={{
        perspective: '75rem',
        opacity: gone ? 0 : state === 'faded' ? 0.28 : 1,
        transform: correct ? toCentre : undefined,
        transition: 'transform 800ms ease, opacity 450ms ease',
      }}
    >
      {/* key restarts the one-shot sway when motionKey changes */}
      <span key={motionKey} className={`block h-full w-full ${motion === 'sway' ? 'animate-calm-sway' : ''}`} style={{ perspective: '75rem' }}>
        <span
          className="relative block h-full w-full [transform-style:preserve-3d]"
          style={{ transform: turned ? 'rotateY(180deg)' : undefined, transition: 'transform 800ms ease' }}
        >
          <Face card={card} word={showWord === 'always'} green={correct || state === 'glow'} />
          {/* The back exists only once it is needed, so the word is nowhere on the page before the answer. */}
          {turned && <Face card={card} word green back />}
        </span>
      </span>
    </button>
  );
}
