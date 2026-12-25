/**
 * One picture card in Learn.
 *
 * The word (profile setting "Show the word"):
 *   after   hidden until the right answer, then the card turns over to it
 *   always  under every picture from the start
 *   never   not shown
 * While the word is hidden it is not in the accessible name either.
 */
import type { KeyboardEvent, PointerEvent } from 'react';
import type { CardData, ShowWord } from '../../services/childBundle';
import { AnswerCard, faceClass, type AnswerState } from './AnswerCard';

interface Props extends AnswerState {
  card: CardData;
  /** 1, 2, 3...: the name for screen readers while the word is hidden. */
  position: number;
  showWord: ShowWord;
  onTap(card: CardData, e: PointerEvent<HTMLElement> | KeyboardEvent<HTMLElement>): void;
}

/** The word fits on the card: its longest part decides the size (% of the card's width). */
export const wordSize = (label: string) => Math.min(18, 135 / Math.max(...label.split(/\s+/).map((w) => w.length), 1));

function Face({ card, word, green, back = false }: { card: CardData; word: boolean; green: boolean; back?: boolean }) {
  return (
    <span aria-hidden className={`absolute inset-0 [backface-visibility:hidden] ${back ? '[transform:rotateY(180deg)]' : ''}`}>
      <span className={`${faceClass(green)} gap-[3%] p-[8%]`}>
        <img src={card.imageUrl} alt="" draggable={false} className="min-h-0 w-full flex-1 object-contain" />
        {word && (
          <span className="max-w-full text-center leading-tight font-extrabold" style={{ fontSize: `${wordSize(card.label)}cqw` }}>
            {card.label}
          </span>
        )}
      </span>
    </span>
  );
}

export function LearnCard({ card, position, showWord, onTap, ...answer }: Props) {
  const turned = answer.correct && showWord === 'after';
  const named = answer.correct || showWord === 'always';
  return (
    <AnswerCard {...answer} label={named ? card.label : `Picture ${position}`} onTap={(e) => onTap(card, e)}>
      <span
        className="relative block h-full w-full [transform-style:preserve-3d]"
        style={{ transform: turned ? 'rotateY(180deg)' : undefined, transition: 'transform 800ms ease' }}
      >
        <Face card={card} word={showWord === 'always'} green={answer.correct || answer.state === 'glow'} />
        {/* The back exists only once it is needed, so the word is nowhere on the page before the answer. */}
        {turned && <Face card={card} word green back />}
      </span>
    </AnswerCard>
  );
}
