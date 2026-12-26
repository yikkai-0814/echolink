/**
 * Numbers: know the numbers 1 to 5 (level 1), count to 5 (level 2).
 * Opened from its own tile on the home screen (/child/numbers); it has its
 * own level and needs no unit.
 */
import type { ActivityPlugin } from '../../activityTypes';
import { firstTryAccuracy } from '../../scoring';
import { Numbers } from './Numbers';
import { sayFind, sayHowMany, sayNumber } from './numberSounds';
import { planNumbers, type NumberQuestion } from './planNumbers';

const numbers: ActivityPlugin<NumberQuestion> = {
  id: 'numbers',
  area: 'numbers',
  name: { en: 'Numbers', ms: 'Nombor' },
  buildQuestions: planNumbers,
  assetsFor: (q, lang) => ({
    images: q.thing ? [q.thing.src] : [],
    audio: [numbers.promptFor(q, lang).url, sayNumber(q.answer, lang).url, ...(q.thing ? [1, 2, 3, 4, 5].map((n) => sayNumber(n, lang).url) : [])],
  }),
  promptFor: (q, lang) => (q.thing ? sayHowMany(q.thing.name, lang) : sayFind(q.answer, lang)),
  answerFor: (q, lang) => sayNumber(q.answer, lang),
  Component: Numbers,
  score: firstTryAccuracy,
};

export default numbers;
