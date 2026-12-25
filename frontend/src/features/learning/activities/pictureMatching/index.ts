/**
 * Picture Matching: the first activity plug-in (Proposal Module 1).
 * Registered automatically by activityRegistry.ts because it lives in
 * activities/<folder>/index.ts and default-exports an ActivityPlugin.
 */
import type { ActivityPlugin } from '../../activityTypes';
import { PictureMatching } from './PictureMatching';
import { planMatchingQuestions, type MatchingQuestion } from './planQuestions';
import { firstTryAccuracy } from '../../scoring';

const pictureMatching: ActivityPlugin<MatchingQuestion> = {
  id: 'picture-matching',
  name: { en: 'Picture matching', ms: 'Padankan gambar' },

  buildQuestions: planMatchingQuestions,

  assetsFor: (q) => ({
    images: q.choices.map((c) => c.imageUrl),
    audio: [q.target.promptAudioUrl, q.target.wordAudioUrl],
  }),

  promptFor: (q) => ({ url: q.target.promptAudioUrl, text: q.target.promptText }),

  answerFor: (q) => ({ url: q.target.wordAudioUrl, text: q.target.label }),

  Component: PictureMatching,

  score: firstTryAccuracy,
};

export default pictureMatching;
