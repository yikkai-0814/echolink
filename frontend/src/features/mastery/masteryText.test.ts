import { describe, expect, it } from 'vitest';
import { evidenceText, suggestionHeadline, suggestionQuestion, type Suggestion, shortEvidence } from './masteryText';

const apple: Suggestion = {
  id: 's1',
  createdAt: '2026-11-10T00:00:00.000Z',
  student: { id: 'adam', name: 'Adam', avatarUrl: null },
  card: { id: 'c1', key: 'apple', label: 'apple', imageUrl: '/media/images/apple.png' },
  folderName: 'Food & Drinks',
  evidence: { sessionIds: ['a', 'b', 'c'], answers: 3, firstTryCorrect: 3, accuracy: 1, threshold: 0.8 },
};

describe('mastery suggestion wording', () => {
  it('reads like the proposal example', () => {
    expect(suggestionHeadline(apple)).toBe('Adam has mastered “apple”');
    expect(evidenceText(apple.evidence)).toBe('correct on the first try in 3 of the last 3 sessions (100%, threshold 80%)');
    expect(suggestionQuestion(apple)).toBe('Add “apple” to Adam’s Food & Drinks board?');
  });

  it('counts answers when a card was asked more than once per session', () => {
    const e = { sessionIds: ['a', 'b', 'c'], answers: 5, firstTryCorrect: 4, accuracy: 0.8, threshold: 0.8 };
    expect(evidenceText(e)).toBe('correct on the first try in 4 of 5 answers over the last 3 sessions (80%, threshold 80%)');
  });
});

describe('short evidence on the approval card', () => {
  it('says how many answers were right on the first try', () => {
    expect(shortEvidence({ sessionIds: ['a', 'b', 'c'], answers: 3, firstTryCorrect: 3, accuracy: 1, threshold: 0.8 })).toBe('3 of 3 first try');
    expect(shortEvidence({ sessionIds: ['a', 'b', 'c'], answers: 5, firstTryCorrect: 4, accuracy: 0.8, threshold: 0.8 })).toBe('4 of 5 first try');
  });
});
