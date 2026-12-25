import { describe, expect, it } from 'vitest';
import type { CardData, ChildSettings } from '../../../../services/childBundle';
import type { ActivityContext } from '../../activityTypes';
import { pictureCount, planMatchingQuestions } from './planQuestions';
import { firstTryAccuracy } from './scoring';
import pictureMatching from './index';

const card = (key: string): CardData => ({
  id: `id-${key}`,
  key,
  label: key,
  imageUrl: `/media/images/${key}.png`,
  folderId: null,
  isCore: false,
  coreOrder: null,
  wordAudioUrl: null,
  promptAudioUrl: `/media/audio/prompt-${key}.wav`,
  promptText: `Find the ${key}`,
});

const FRUIT = ['apple', 'banana', 'orange', 'grape', 'mango', 'pear', 'watermelon', 'pineapple', 'papaya'].map(card);

const DRINKS = ['water', 'milk', 'orange-juice', 'tea'].map(card);

const settings = { matchingChoices: 0 } as ChildSettings;

/** Small deterministic random source. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

const ctx = (over: Partial<ActivityContext> = {}): ActivityContext => ({
  cards: FRUIT,
  otherCards: DRINKS,
  level: 2,
  settings,
  questionCount: 5,
  scriptedPlan: null,
  random: seeded(42),
  ...over,
});

describe('picture matching plan', () => {
  it('makes 5 questions with as many cards as the "matching choices" setting', () => {
    for (const choices of [2, 3, 4]) {
      const qs = planMatchingQuestions(ctx({ settings: { matchingChoices: choices } as ChildSettings }));
      expect(qs).toHaveLength(5);
      for (const q of qs) {
        expect(q.choices).toHaveLength(choices);
        expect(q.choices.filter((c) => c.id === q.target.id)).toHaveLength(1);
        expect(new Set(q.choices.map((c) => c.id)).size).toBe(choices); // no duplicate cards
      }
    }
  });

  it('never asks the same card twice in a row', () => {
    const qs = planMatchingQuestions(ctx({ cards: FRUIT.slice(0, 3), questionCount: 12 }));
    for (let i = 1; i < qs.length; i++) expect(qs[i].target.id).not.toBe(qs[i - 1].target.id);
  });

  it('follows a scripted demo plan exactly (targets and card positions)', () => {
    const qs = planMatchingQuestions(
      ctx({
        scriptedPlan: [
          { targetKey: 'banana', choiceKeys: ['orange', 'banana', 'grape'] },
          { targetKey: 'apple', choiceKeys: ['apple', 'mango', 'watermelon'] },
        ],
      }),
    );
    expect(qs.map((q) => q.target.key)).toEqual(['banana', 'apple']);
    expect(qs[0].choices.map((c) => c.key)).toEqual(['orange', 'banana', 'grape']);
  });

  it('declares every image and prompt for preloading', () => {
    const [q] = planMatchingQuestions(ctx());
    const assets = pictureMatching.assetsFor(q);
    expect(assets.images).toEqual(q.choices.map((c) => c.imageUrl));
    expect(assets.audio).toEqual([q.target.promptAudioUrl, q.target.wordAudioUrl]);
  });
});

describe('Learn levels', () => {
  const isFruit = (c: CardData) => FRUIT.some((f) => f.id === c.id);
  const many = (over: Partial<ActivityContext>) => planMatchingQuestions(ctx({ questionCount: 200, ...over }));

  it('level 1: two very different pictures, the word asked for is always from the unit', () => {
    for (const q of many({ level: 1 })) {
      expect(q.choices).toHaveLength(2);
      expect(isFruit(q.target)).toBe(true);
      expect(q.choices.filter(isFruit)).toEqual([q.target]);
    }
  });

  it('level 1: never an orange next to orange juice', () => {
    const oranges = many({ level: 1 }).filter((q) => q.target.key === 'orange');
    expect(oranges.length).toBeGreaterThan(0);
    for (const q of oranges) expect(q.choices.map((c) => c.key)).not.toContain('orange-juice');
  });

  it('level 1 with no other unit (an older stored bundle): two pictures from the same unit', () => {
    for (const q of many({ level: 1, otherCards: [] })) {
      expect(new Set(q.choices.map((c) => c.id)).size).toBe(2);
      expect(q.choices.every(isFruit)).toBe(true);
    }
  });

  it('level 2: three similar pictures from the same unit', () => {
    for (const q of many({ level: 2 })) {
      expect(q.choices).toHaveLength(3);
      expect(q.choices.every(isFruit)).toBe(true);
    }
  });

  it('the number of pictures: automatic follows the level, the teacher’s number wins', () => {
    expect([1, 2].map((level) => pictureCount(0, level))).toEqual([2, 3]);
    for (const n of [2, 3, 4]) expect([pictureCount(n, 1), pictureCount(n, 2)]).toEqual([n, n]);
    for (const q of many({ level: 1, settings: { matchingChoices: 4 } as ChildSettings })) expect(new Set(q.choices.map((c) => c.id)).size).toBe(4);
  });

  it('level 1 does not follow the scripted demo plan (it is for level 2)', () => {
    const scriptedPlan = [{ targetKey: 'banana', choiceKeys: ['orange', 'banana', 'grape'] }];
    expect(planMatchingQuestions(ctx({ level: 1, scriptedPlan }))).toHaveLength(5);
    expect(planMatchingQuestions(ctx({ level: 2, scriptedPlan }))).toHaveLength(1);
  });
});

describe('picture matching score', () => {
  it('is first-try accuracy: answers after a hint do not count', () => {
    const r = (wrongTaps: number) => ({ targetCardId: 'a', firstSelectedCardId: wrongTaps ? 'b' : 'a', wrongTaps, responseMs: 1000 });
    expect(firstTryAccuracy([r(1), r(0), r(0), r(0), r(0)])).toBe(0.8); // Section 5: 4 of 5
    expect(firstTryAccuracy([r(2), r(1)])).toBe(0);
    expect(firstTryAccuracy([])).toBe(0);
  });
});
