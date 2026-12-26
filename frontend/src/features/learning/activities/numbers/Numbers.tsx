/**
 * Numbers, one question.
 *
 *   level 1  hear "Find 3", choose the number
 *   level 2  hear "How many apples are there?", count the pictures, choose the
 *            number. Tapping a picture puts 1, 2, 3... under it and says that number. This
 *            only helps the child count; it is not an answer and is not saved.
 *
 * Hints: after one wrong tap, dots appear under every number, to count. After
 * two, the right number glows. The dots have their space from the start, so
 * the cards never change size. The picture's name is only heard, never written.
 */
import { useRef, useState } from 'react';
import { useChildLayout } from '../../../../app/childLayout';
import { useCalmTap } from '../../../../components/useCalmTap';
import { audioService } from '../../../../services/audioService';
import { motionAllowed } from '../../../rewards/celebrate';
import type { QuestionProps } from '../../activityTypes';
import { AnswerCard, faceClass, toCentre } from '../../AnswerCard';
import { useErrorlessPrompt } from '../../useErrorlessPrompt';
import { sayNumber } from './numberSounds';
import type { NumberQuestion } from './planNumbers';

/** How a number is stored where Learn stores a card id. */
export const numberId = (n: number) => `number:${n}`;

export function Numbers(props: QuestionProps<NumberQuestion>) {
  const { answer, choices, thing } = props.question;
  const { layout } = useChildLayout();
  const stacked = layout === 'stacked';

  // "Let's try again" is followed by the question, unless the child has
  // already started counting: then the question would talk over the numbers.
  const countedSinceHint = useRef(false);
  const playPrompt = () => (countedSinceHint.current ? Promise.resolve() : props.playPrompt());
  const { state, tap, cardState, cardMotion, isCorrect } = useErrorlessPrompt({ targetId: numberId(answer), props: { ...props, playPrompt } });

  const gap = layout === 'wide' ? '1.75rem' : '0.875rem';
  // The cards' share of the height: all of it, or what the pictures leave.
  const room = thing ? (stacked ? '38cqh' : '46cqh') : '100cqh';
  const width = `min(${thing ? '13.75rem' : '17rem'}, calc((100cqw - 2 * ${gap}) / 3), calc((${room} - 1.75rem) / 0.8 / 1.1))`;

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-[4cqh]">
      {thing && (
        <Things
          thing={thing.src}
          count={answer}
          stacked={stacked}
          done={state.phase === 'correct'}
          onCount={(n) => {
            countedSinceHint.current = true;
            void audioService.say(sayNumber(n, props.settings.language), props.settings.language);
          }}
        />
      )}
      <div className="grid shrink-0 justify-center" style={{ gridTemplateColumns: `repeat(${choices.length}, ${width})`, gridAutoRows: `calc(${width} * 0.8)`, gap }}>
        {choices.map((n, i) => {
          const id = numberId(n);
          const correct = isCorrect(id);
          const dots = state.wrongTaps > 0;
          return (
            <AnswerCard
              key={n}
              label={String(n)}
              state={cardState(id)}
              correct={correct}
              gone={state.phase === 'correct' && !correct}
              toCentre={motionAllowed() ? toCentre(i, choices.length, 1, gap) : undefined}
              {...cardMotion(id)}
              onTap={(e) => {
                countedSinceHint.current = false;
                tap(id, e.currentTarget);
              }}
            >
              <span className={faceClass(correct || cardState(id) === 'glow')}>
                <span
                  className="text-[38cqw] leading-none font-extrabold"
                  style={{ transform: dots ? undefined : 'translateY(6.5cqw)', transition: 'transform 300ms ease' }}
                >
                  {n}
                </span>
                <span aria-hidden data-dots={dots || undefined} className="mt-[4cqw] flex h-[8cqw] justify-center gap-[4cqw]" style={{ opacity: dots ? 1 : 0 }}>
                  {Array.from({ length: n }, (_, d) => (
                    <span key={d} className="size-[8cqw] rounded-full bg-[#6c58a3]" />
                  ))}
                </span>
              </span>
            </AnswerCard>
          );
        })}
      </div>
    </div>
  );
}

interface ThingsProps {
  thing: string;
  count: number;
  stacked: boolean;
  /** Answered: no more counting. */
  done: boolean;
  onCount(n: number): void;
}

/** The pictures to count. One row, or two on a portrait phone when there are 4 or 5. */
function Things({ thing, count, stacked, done, onCount }: ThingsProps) {
  /** Picture index -> the number it got, in the order the child tapped. */
  const [counted, setCounted] = useState<Record<number, number>>({});
  const rows = stacked && count > 3 ? 2 : 1;
  const perRow = rows === 2 ? 3 : Math.max(count, 3);
  const size = `min(9.25rem, calc((100cqw - 2.5rem) / ${perRow}), calc((${stacked ? '52cqh' : '44cqh'} - 2rem) / ${rows} / 1.2))`;

  const countOne = (i: number) => {
    if (done || counted[i]) return;
    const n = Object.keys(counted).length + 1;
    setCounted({ ...counted, [i]: n });
    onCount(n);
  };

  return (
    <div className="flex shrink-0 flex-wrap justify-center rounded-[2rem] bg-[#efe9fa] px-5 pt-5 pb-3" style={{ maxWidth: `calc(${perRow} * ${size} + 2.5rem)` }}>
      {Array.from({ length: count }, (_, i) => (
        <Thing key={i} src={thing} size={size} number={counted[i]} onTap={() => countOne(i)} />
      ))}
    </div>
  );
}

function Thing({ src, size, number, onTap }: { src: string; size: string; number?: number; onTap(): void }) {
  const tap = useCalmTap(onTap);
  return (
    <button
      type="button"
      {...tap}
      aria-label={number ? String(number) : 'Count this one'}
      className="flex flex-col items-center [container-type:inline-size]"
      style={{ width: size, height: `calc(${size} * 1.2)` }}
    >
      <img src={src} alt="" draggable={false} className="h-[84cqw] w-[84cqw] object-contain" />
      <span
        aria-hidden
        className="grid size-[31cqw] place-items-center rounded-full bg-[#6c58a3] text-[19cqw] leading-none font-extrabold text-white"
        style={{ opacity: number ? 1 : 0 }}
      >
        {number}
      </span>
    </button>
  );
}
