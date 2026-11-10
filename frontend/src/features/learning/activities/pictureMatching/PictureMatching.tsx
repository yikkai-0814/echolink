/**
 * Picture matching, one question: "Find the banana" + 2–4 picture cards.
 * Taps go through the errorless protocol (useErrorlessPrompt).
 */
import { CardTile } from '../../../../components/CardTile';
import { perfLog } from '../../../../services/perfLog';
import type { QuestionProps } from '../../activityTypes';
import { useErrorlessPrompt } from '../../useErrorlessPrompt';
import type { MatchingQuestion } from './planQuestions';

export function PictureMatching(props: QuestionProps<MatchingQuestion>) {
  const { question, settings } = props;
  const { tap, cardState, cardMotion } = useErrorlessPrompt({ targetId: question.target.id, props });
  const n = question.choices.length;

  return (
    <div
      className="mx-auto grid w-full gap-6 sm:gap-8"
      // Fixed columns = fixed positions: cards never move during a question.
      // Big cards: up to 21rem each, never taller than the space below the prompt.
      style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, maxWidth: `min(${n * 21}rem, calc((100dvh - 15rem) * ${n} * 0.82))` }}
    >
      {question.choices.map((card) => (
        <CardTile
          key={card.id}
          card={card}
          showLabel={settings.labelsOn}
          state={cardState(card.id)}
          {...cardMotion(card.id)}
          onTap={(c, e) => {
            perfLog.tap(c.id === question.target.id ? 'match: correct' : 'match: wrong', e.timeStamp);
            tap(c.id);
          }}
        />
      ))}
    </div>
  );
}
