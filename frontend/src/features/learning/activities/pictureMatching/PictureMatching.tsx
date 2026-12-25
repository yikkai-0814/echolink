/**
 * Picture matching, one question: the child hears "Find the banana" and
 * chooses from 2–4 picture cards (LearnCard). Taps go through the errorless
 * protocol (useErrorlessPrompt). After the right answer that card moves to
 * the centre and the others fade away.
 *
 * Card size: as big as fits in the engine's <main> size container (cqw /
 * cqh), at most 15.9rem wide, 1.48x as tall as wide, with room for the right
 * card to grow by 10%. Cards never move while a question is open. One row,
 * except 4 cards on a portrait phone (2 x 2, so each stays big).
 */
import { useChildLayout } from '../../../../app/childLayout';
import { perfLog } from '../../../../services/perfLog';
import { motionAllowed } from '../../../rewards/celebrate';
import type { QuestionProps } from '../../activityTypes';
import { LearnCard } from '../../LearnCard';
import { useErrorlessPrompt } from '../../useErrorlessPrompt';
import type { MatchingQuestion } from './planQuestions';

const RATIO = 1.48;

export function PictureMatching(props: QuestionProps<MatchingQuestion>) {
  const { question, settings } = props;
  const { state, tap, cardState, cardMotion, isCorrect } = useErrorlessPrompt({ targetId: question.target.id, props });
  const { layout } = useChildLayout();
  const n = question.choices.length;
  const cols = layout === 'stacked' && n > 3 ? 2 : n;
  const rows = Math.ceil(n / cols);
  const gap = layout === 'wide' ? '1.75rem' : '0.875rem';
  // 1.75rem: the cards' lower edge and shadow.
  const tile = `min(15.9rem, calc((100cqw - ${cols - 1} * ${gap}) / ${cols}), calc((100cqh - 1.75rem - ${rows - 1} * ${gap}) / ${(rows * RATIO * 1.1).toFixed(3)}))`;

  /** From this card's place to the middle of the row(s); 100% = one card. */
  const toCentre = (i: number) => {
    const x = (cols - 1) / 2 - (i % cols);
    const y = (rows - 1) / 2 - Math.floor(i / cols);
    return `translate(calc(${x} * (100% + ${gap})), calc(${y} * (100% + ${gap}))) scale(1.1)`;
  };

  return (
    <div className="grid justify-center" style={{ gridTemplateColumns: `repeat(${cols}, ${tile})`, gridAutoRows: `calc(${tile} * ${RATIO})`, gap }}>
      {question.choices.map((card, i) => (
        <LearnCard
          key={card.id}
          card={card}
          position={i + 1}
          showWord={settings.showWord ?? 'after'}
          state={cardState(card.id)}
          correct={isCorrect(card.id)}
          gone={state.phase === 'correct' && card.id !== question.target.id}
          toCentre={motionAllowed() ? toCentre(i) : undefined}
          {...cardMotion(card.id)}
          onTap={(c, e) => {
            perfLog.tap(c.id === question.target.id ? 'match: correct' : 'match: wrong', e.timeStamp);
            tap(c.id, e.currentTarget);
          }}
        />
      ))}
    </div>
  );
}
