/**
 * Numbers, one question.
 *
 *   levels 1, 3  hear "Find 3", choose the number
 *   levels 2, 3  hear "How many apples are there?", count the pictures, choose
 *                the number
 *   level 4      two groups of pictures with + between them
 *   level 5      one group; some pictures fade and get a line through them:
 *                they are taken away. "How many apples are left?"
 *
 * Tapping a picture puts 1, 2, 3... under it and says that number. This only
 * helps the child count; it is not an answer and is not saved. After the right
 * answer at levels 4 and 5 the sum is written beside it: 2 + 1 = 3.
 *
 * Hints: after one wrong tap, dots appear under every number, to count. After
 * two, the right number glows. The dots have their space from the start, so
 * the cards never change size. The picture's name is only heard, never written.
 */
import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useChildLayout } from '../../../../app/childLayout';
import { useCalmTap } from '../../../../components/useCalmTap';
import { audioService } from '../../../../services/audioService';
import { motionAllowed } from '../../../rewards/celebrate';
import type { QuestionProps } from '../../activityTypes';
import { AnswerCard, faceClass, toCentre } from '../../AnswerCard';
import { useErrorlessPrompt } from '../../useErrorlessPrompt';
import { SHARES, bestRows, columns, type Rows } from './arrange';
import { sayNumber } from './numberSounds';
import type { NumberQuestion, Sum } from './planNumbers';

/** How a number is stored where Learn stores a card id. */
export const numberId = (n: number) => `number:${n}`;

/** Dots and pictures go in rows of five: 7 is 5 and 2. */
const ROW = 5;

export function Numbers(props: QuestionProps<NumberQuestion>) {
  const { answer, choices, thing, sum } = props.question;
  const { layout, width: screenWidth, height: screenHeight } = useChildLayout();
  const stacked = layout === 'stacked';
  // Landscape: as big as fits, in one or two rows. Portrait: more than five pictures take two rows.
  const landscape = !stacked && screenWidth > screenHeight;
  const groups = sum?.op === '+' ? [sum.a, sum.b] : [sum ? sum.a : answer];
  const rows = landscape ? bestRows(groups, screenWidth, screenHeight, layout === 'compact') : undefined;
  const tall = stacked || answer > ROW;
  const twoRowsOfDots = Math.max(...choices) > ROW;

  // "Let's try again" is followed by the question, unless the child has
  // already started counting: then the question would talk over the numbers.
  const countedSinceHint = useRef(false);
  const playPrompt = () => (countedSinceHint.current ? Promise.resolve() : props.playPrompt());
  const { state, tap, cardState, cardMotion, isCorrect } = useErrorlessPrompt({ targetId: numberId(answer), props: { ...props, playPrompt } });

  const gap = layout === 'wide' ? '1.75rem' : '0.875rem';
  // The cards' share of the height: all of it, or what the pictures leave.
  const room = !thing ? '100cqh' : rows ? `${SHARES[rows].cards}cqh` : tall ? '38cqh' : '46cqh';
  const width = `min(${thing && !rows ? '13.75rem' : '17rem'}, calc((100cqw - 2 * ${gap}) / 3), calc((${room} - 1.75rem) / 0.8 / 1.1))`;

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-[4cqh]">
      {thing && (
        <Things
          thing={thing.src}
          groups={groups}
          sum={sum}
          stacked={stacked}
          tall={tall}
          landscapeRows={rows}
          done={state.phase === 'correct'}
          onCount={(n) => {
            countedSinceHint.current = true;
            void audioService.say(sayNumber(n, props.settings.language), props.settings.language);
          }}
        />
      )}
      <div className="relative grid shrink-0 justify-center" style={{ gridTemplateColumns: `repeat(${choices.length}, ${width})`, gridAutoRows: `calc(${width} * 0.8)`, gap }}>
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
                  style={{ transform: dots ? undefined : `translateY(${twoRowsOfDots ? 11 : 6.5}cqw)`, transition: 'transform 300ms ease' }}
                >
                  {n}
                </span>
                <span aria-hidden data-dots={dots || undefined} className="mt-[4cqw] flex flex-wrap content-start justify-center gap-x-[4cqw] gap-y-[3cqw]" style={{ opacity: dots ? 1 : 0, width: '58cqw', height: twoRowsOfDots ? '19cqw' : '8cqw' }}>
                  {Array.from({ length: n }, (_, d) => (
                    <span key={d} className="size-[8cqw] rounded-full bg-[#6c58a3]" />
                  ))}
                </span>
              </span>
            </AnswerCard>
          );
        })}
        {/* The other two cards are gone, so the sum fits left of the right one. */}
        {sum && (
          <span
            className="pointer-events-none absolute inset-y-0 left-0 flex items-center justify-end pr-[calc(1.1rem+0.05*var(--card))] font-extrabold whitespace-nowrap"
            style={{ '--card': width, width: `calc(${width} + ${gap})`, fontSize: `calc(${width} * 0.24)`, opacity: state.phase === 'correct' ? 1 : 0, transition: 'opacity 450ms ease 500ms' } as CSSProperties}
          >
            {state.phase === 'correct' && `${sum.a} ${sum.op === '+' ? '+' : '−'} ${sum.b} =`}
          </span>
        )}
      </div>
    </div>
  );
}

interface ThingsProps {
  thing: string;
  /** How many in each group: one group, or two to add. */
  groups: number[];
  sum?: Sum;
  stacked: boolean;
  /** The pictures get the larger share of the height. */
  tall: boolean;
  /** Landscape only (arrange.ts). */
  landscapeRows?: Rows;
  /** Answered: no more counting. */
  done: boolean;
  onCount(n: number): void;
}

/** How long all pictures stay whole before some are taken away. */
const TAKE_AWAY_MS = 900;

/** The pictures to count: one group, or two with + between them (one above the other on a portrait phone). */
function Things({ thing, groups, sum, stacked, tall, landscapeRows, done, onCount }: ThingsProps) {
  /** Picture index -> the number it got, in the order the child tapped. */
  const [counted, setCounted] = useState<Record<number, number>>({});
  const count = groups[0];
  const adding = groups.length > 1;
  const takenFrom = sum?.op === '-' ? count - sum.b : count;
  // First the child sees all of them, then some go. With motion off they are gone from the start.
  const [gone, setGone] = useState(!motionAllowed());
  useEffect(() => {
    const timer = window.setTimeout(() => setGone(true), TAKE_AWAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const onTop = adding && stacked;
  const rows = landscapeRows ?? (onTop || count > ROW ? (tall ? 2 : 1) : stacked && !adding && count > 3 ? 2 : 1);
  const perRow = landscapeRows
    ? Math.max(groups.reduce((all, n) => all + columns(n, landscapeRows), 0), adding ? 2 : 3)
    : onTop ? 4 : adding ? count + groups[1] : rows === 1 ? Math.max(count, 3) : count > ROW ? ROW : 3;
  // What the boxes' edges and the + need besides the pictures.
  const across = adding && !onTop ? '9.5rem' : '2.5rem';
  const down = onTop ? '5rem' : '2rem';
  const share = landscapeRows ? `${SHARES[landscapeRows].pictures}cqh` : tall ? '52cqh' : '44cqh';
  const size = `min(${landscapeRows ? '15rem' : '9.25rem'}, calc((100cqw - ${across}) / ${perRow}), calc((${share} - ${down}) / ${rows}))`;

  const countOne = (i: number) => {
    if (done || counted[i]) return;
    const n = Object.keys(counted).length + 1;
    setCounted({ ...counted, [i]: n });
    onCount(n);
  };

  return (
    <div className={`flex shrink-0 items-center justify-center ${onTop ? 'flex-col' : 'gap-[0.75rem]'}`}>
      {groups.map((inGroup, g) => (
        <Fragment key={g}>
          {g > 0 && (
            <span aria-hidden className={`grid place-items-center leading-none font-extrabold ${onTop ? 'h-8 text-[2rem]' : 'w-[3rem] text-[4rem]'}`}>
              +
            </span>
          )}
          <div
            className={`flex flex-wrap justify-center rounded-[2rem] bg-[#efe9fa] px-5 ${onTop ? 'py-2' : 'py-4'}`}
            style={{ maxWidth: `calc(${landscapeRows ? columns(inGroup, landscapeRows) : perRow} * ${size} + 2.55rem)` }}
          >
            {Array.from({ length: inGroup }, (_, k) => {
              const i = g === 0 ? k : count + k;
              const taken = !adding && k >= takenFrom;
              return <Thing key={i} src={thing} size={size} number={counted[i]} taken={taken && gone} onTap={() => !taken && countOne(i)} />;
            })}
          </div>
        </Fragment>
      ))}
    </div>
  );
}

function Thing({ src, size, number, taken, onTap }: { src: string; size: string; number?: number; taken: boolean; onTap(): void }) {
  const tap = useCalmTap(onTap);
  return (
    <button
      type="button"
      {...tap}
      disabled={taken}
      aria-label={taken ? 'Taken away' : number ? String(number) : 'Count this one'}
      className="relative grid place-items-center [container-type:inline-size]"
      style={{ width: size, height: size }}
    >
      <img src={src} alt="" draggable={false} className="h-[84cqw] w-[84cqw] object-contain" style={{ opacity: taken ? 0.3 : 1, transition: 'opacity 600ms ease' }} />
      <svg aria-hidden viewBox="0 0 84 84" className="absolute inset-[8cqw] h-[84cqw] w-[84cqw]" style={{ opacity: taken ? 1 : 0, transition: 'opacity 600ms ease' }}>
        <path d="M12 72 72 12" stroke="#6b6779" strokeWidth="6" strokeLinecap="round" />
      </svg>
      {/* On the picture's corner, so the picture itself stays in the middle. */}
      <span
        aria-hidden
        className="absolute right-[2cqw] bottom-[2cqw] grid size-[34cqw] place-items-center rounded-full bg-[#6c58a3] text-[21cqw] leading-none font-extrabold text-white"
        style={{ opacity: number ? 1 : 0 }}
      >
        {number}
      </span>
    </button>
  );
}
