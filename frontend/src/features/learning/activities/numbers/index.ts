/**
 * Numbers, five levels: know 1 to 5, count to 5, 6 to 10, add, take away
 * (planNumbers.ts). Opened from its own tile on the home screen
 * (/child/numbers); it has its own level and needs no unit.
 */
import type { ActivityPlugin } from '../../activityTypes';
import { firstTryAccuracy } from '../../scoring';
import { Numbers } from './Numbers';
import { sayAnswer, sayNumber, sayQuestion } from './numberSounds';
import { planNumbers, type NumberQuestion } from './planNumbers';

/** Tapping the pictures counts aloud up to this number. */
const countsTo = (q: NumberQuestion) => (q.thing ? q.answer : 0);

const numbers: ActivityPlugin<NumberQuestion> = {
  id: 'numbers',
  area: 'numbers',
  name: { en: 'Numbers', ms: 'Nombor' },
  buildQuestions: planNumbers,
  assetsFor: (q, lang) => ({
    images: q.thing ? [q.thing.src] : [],
    audio: [sayQuestion(q, lang).url, sayAnswer(q, lang).url, ...Array.from({ length: countsTo(q) }, (_, i) => sayNumber(i + 1, lang).url)],
  }),
  promptFor: sayQuestion,
  answerFor: sayAnswer,
  Component: Numbers,
  needsHeight: (questions) => questions.some((q) => q.thing), // pictures to count
  score: firstTryAccuracy,
};

export default numbers;
