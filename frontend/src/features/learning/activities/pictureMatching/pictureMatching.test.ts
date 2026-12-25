import { describe, expect, it } from 'vitest';
import type { CardData, ChildSettings } from '../../../../services/childBundle';
import type { ActivityContext } from '../../activityTypes';
import { pictureCount, planMatchingQuestions } from './planQuestions';
import { firstTryAccuracy } from '../../scoring';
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
    const assets = pictureMatching.assetsFor(q, 'en');
    expect(assets.images).toEqual(q.choices.map((c) => c.imageUrl));
    expect(assets.audio).toEqual([q.target.promptAudioUrl, q.target.wordAudioUrl]);
  });
});

describe('Learn levels', () => {
  const isFruit = (c: CardData) => FRUIT.some((f) => f.id === c.id);
  const many = (over: Partial<ActivityContext>) => planMatchingQuestions(ctx({ questionCount: 200, ...over }));

  /** 200 separate sessions of 5 questions at level 1. */
  const sessions = (over: Partial<ActivityContext> = {}) =>
    Array.from({ length: 200 }, (_, i) => planMatchingQuestions(ctx({ level: 1, random: seeded(1 + i * 9_999_991), ...over })));
  /** The score of a child who always taps the picture that `choose` picks. */
  const score = (qs: ReturnType<typeof planMatchingQuestions>, choose: (choices: CardData[]) => CardData) =>
    firstTryAccuracy(
      qs.map((q) => {
        const tapped = choose(q.choices);
        return { targetCardId: q.target.id, firstSelectedCardId: tapped.id, wrongTaps: tapped.id === q.target.id ? 0 : 1, responseMs: 1000 };
      }),
    );

  it('level 1: always two pictures, one from the unit and one from another unit', () => {
    for (const q of sessions().flat()) {
      expect(q.choices).toHaveLength(2);
      expect(q.choices.filter(isFruit)).toHaveLength(1);
      expect(q.choices).toContain(q.target);
    }
  });

  it('level 1: exactly 2 of 5 questions ask for the other-unit picture, in a random order', () => {
    const orders = sessions().map((qs) => qs.map((q) => (isFruit(q.target) ? 'F' : 'o')).join(''));
    for (const o of orders) expect(o.replaceAll('F', '')).toBe('oo');
    expect(new Set(orders).size).toBe(10); // every possible order happens
  });

  it('level 1: "always tap the fruit" stays below 80% (it scores 60%)', () => {
    for (const qs of sessions()) {
      const s = score(qs, (choices) => choices.find(isFruit)!);
      expect(s).toBeLessThan(0.8);
      expect(s).toBe(0.6);
    }
  });

  it('level 1: "always tap the drink", "always left" and "always right" stay below 80% too', () => {
    for (const qs of sessions()) {
      expect(score(qs, (c) => c.find((x) => !isFruit(x))!)).toBeLessThan(0.8);
      expect(score(qs, (c) => c[0])).toBeLessThan(0.8);
      expect(score(qs, (c) => c[1])).toBeLessThan(0.8);
    }
  });

  it('level 1 with 3 or 4 pictures: tapping the only fruit still stays below 80%', () => {
    for (const n of [3, 4]) {
      for (const qs of sessions({ settings: { matchingChoices: n } as ChildSettings })) {
        expect(score(qs, (c) => c.find(isFruit)!)).toBe(0.6);
      }
    }
  });

  it('level 1: the sound of an other-unit word is preloaded', () => {
    const q = sessions()[0].find((x) => !isFruit(x.target))!;
    expect(pictureMatching.assetsFor(q, 'en').audio).toContain(q.target.promptAudioUrl);
  });

  it('level 1: never an orange next to orange juice', () => {
    const oranges = many({ level: 1 }).filter((q) => q.choices.some((c) => c.key === 'orange'));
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
