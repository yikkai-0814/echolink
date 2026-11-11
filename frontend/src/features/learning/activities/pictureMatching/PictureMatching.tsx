/**
 * Picture matching, one question: "Find the banana" + 2–4 picture cards.
 * Taps go through the errorless protocol (useErrorlessPrompt).
 *
 * Card size: as big as fits in the space under the prompt (cqw / cqh of the
 * Learn screen's <main> size container), at most 21rem wide, 1.2x as tall as
 * wide. Fixed columns = fixed positions: cards never move during a question.
 * One row, except 4 cards on a portrait phone (2 x 2, so each stays big).
 */
import { useChildLayout } from '../../../../app/childLayout';
import { CardTile } from '../../../../components/CardTile';
import { perfLog } from '../../../../services/perfLog';
import type { QuestionProps } from '../../activityTypes';
import { useErrorlessPrompt } from '../../useErrorlessPrompt';
import type { MatchingQuestion } from './planQuestions';

export function PictureMatching(props: QuestionProps<MatchingQuestion>) {
  const { question, settings } = props;
  const { tap, cardState, cardMotion, isCorrect } = useErrorlessPrompt({ targetId: question.target.id, props });
  const { layout } = useChildLayout();
  const n = question.choices.length;
  const cols = layout === 'stacked' && n > 3 ? 2 : n;
  const rows = Math.ceil(n / cols);
  const gap = layout === 'wide' ? '2rem' : '1rem';
  // 1rem kept free for the glow around the correct card and the bounce.
  const tile = `min(21rem, calc((100cqw - ${cols - 1} * ${gap}) / ${cols}), calc((100cqh - 1rem - ${rows - 1} * ${gap}) / ${rows} / 1.2))`;

  return (
    <div className="grid justify-center" style={{ gridTemplateColumns: `repeat(${cols}, ${tile})`, gridAutoRows: `calc(${tile} * 1.2)`, gap }}>
      {question.choices.map((card) => (
        <CardTile
          key={card.id}
          card={card}
          showLabel={settings.labelsOn}
          state={cardState(card.id)}
          correct={isCorrect(card.id)}
          {...cardMotion(card.id)}
          fill
          className="h-full"
          onTap={(c, e) => {
            perfLog.tap(c.id === question.target.id ? 'match: correct' : 'match: wrong', e.timeStamp);
            tap(c.id, e.currentTarget);
          }}
        />
      ))}
    </div>
  );
}
