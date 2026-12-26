// @vitest-environment jsdom
import { existsSync } from 'node:fs';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { THINGS_TO_COUNT } from '../../../../components/pictures';
import type { QuestionProps } from '../../activityTypes';
import { firstTryAccuracy } from '../../scoring';
import numbers from './index';
import { Numbers, numberId } from './Numbers';
import { numberSoundUrls, sayFind, sayHowMany } from './numberSounds';
import { planNumbers, type NumberQuestion } from './planNumbers';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const say = vi.hoisted(() => vi.fn(() => Promise.resolve()));
vi.mock('../../../../services/audioService', () => ({ audioService: { chime: vi.fn(), stopVoice: vi.fn(), say } }));

function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}
const sessions = (level: number) => Array.from({ length: 200 }, (_, i) => planNumbers({ level, questionCount: 5, random: seeded(1 + i * 9_999_991) }));
const score = (qs: NumberQuestion[], choose: (c: number[]) => number) =>
  firstTryAccuracy(
    qs.map((q) => {
      const n = choose(q.choices);
      return { targetCardId: numberId(q.answer), firstSelectedCardId: numberId(n), wrongTaps: n === q.answer ? 0 : 1, responseMs: 1 };
    }),
  );

describe('planning Numbers', () => {
  it.each([1, 2])('level %i: asks 1 to 5 once each, with three different numbers from 1 to 5', (level) => {
    for (const qs of sessions(level)) {
      expect(qs.map((q) => q.answer).sort()).toEqual([1, 2, 3, 4, 5]);
      for (const q of qs) {
        expect(q.choices).toContain(q.answer);
        expect(new Set(q.choices).size).toBe(3);
        expect(q.choices.every((n) => n >= 1 && n <= 5)).toBe(true);
      }
    }
  });

  it('level 1 shows no pictures; level 2 shows pictures and neighbours in counting order', () => {
    expect(sessions(1).flat().every((q) => q.thing === null)).toBe(true);
    for (const q of sessions(2).flat()) {
      expect(THINGS_TO_COUNT).toContain(q.thing);
      expect(q.choices).toEqual([q.choices[0], q.choices[0] + 1, q.choices[0] + 2]);
    }
  });

  it.each([1, 2])('level %i: always the same place, the biggest or the smallest stays below 80%%', (level) => {
    for (const qs of sessions(level)) {
      for (const place of [0, 1, 2]) expect(score(qs, (c) => c[place])).toBeLessThan(0.8);
      expect(score(qs, (c) => Math.max(...c))).toBeLessThan(0.8);
      expect(score(qs, (c) => Math.min(...c))).toBeLessThan(0.8);
    }
  });
});

describe('Numbers pictures and sounds', () => {
  it('every recording exists, and the pictures are built into the app (offline)', () => {
    expect(new Set(THINGS_TO_COUNT.map((t) => t.src)).size).toBe(5);
    for (const p of THINGS_TO_COUNT) expect(p.src).toMatch(/^data:image\/svg/);
    for (const url of numberSoundUrls('en')) expect(existsSync(`../backend${url}`), url).toBe(true);
  });
  it('level 2 asks for the thing in the picture by name; level 1 says the number to find', () => {
    for (const thing of THINGS_TO_COUNT) {
      const q = { answer: 1, choices: [1, 2, 3], thing };
      expect(numbers.promptFor(q, 'en')).toEqual({ url: `/media/audio/numbers-en/how-many-${thing.name}.wav`, text: `How many ${thing.name} are there?` });
      expect(numberSoundUrls('en')).toContain(numbers.promptFor(q, 'en').url);
    }
    expect(numbers.promptFor({ answer: 3, choices: [2, 3, 4], thing: null }, 'en').text).toBe('Find three');
  });
  it('Malay has the right words, and no recording address until there are recordings', () => {
    expect(sayFind(3, 'ms')).toEqual({ url: null, text: 'Cari tiga' });
    expect(sayHowMany('bananas', 'ms')).toEqual({ url: null, text: 'Ada berapa biji pisang?' });
    expect(numberSoundUrls('ms')).toEqual([]);
  });
});

describe('one Numbers question', () => {
  let container: HTMLDivElement;
  let root: Root;
  const onAnswered = vi.fn();
  const playPrompt = vi.fn(() => Promise.resolve());
  beforeEach(() => {
    window.matchMedia ??= (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as never;
    vi.clearAllMocks();
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
    const props = {
      question: { answer: 3, choices: [2, 3, 4], thing: THINGS_TO_COUNT[0] },
      settings: { language: 'en' },
      playPrompt,
      playPhrase: () => Promise.resolve(),
      msSincePrompt: () => 700,
      onAnswered,
      onStar: () => {},
    } as unknown as QuestionProps<NumberQuestion>;
    act(() => root.render(<Numbers {...props} />));
  });
  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });
  const button = (name: string, i = 0) => [...container.querySelectorAll(`button[aria-label="${name}"]`)][i];
  const press = async (el: Element) => act(async () => void el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
  const dots = () => container.querySelectorAll('[data-dots]').length;

  it('dots after one wrong tap, the right number glows after two, and the answer is saved', async () => {
    expect(dots()).toBe(0);
    await press(button('2'));
    expect(dots()).toBe(3);
    expect(container.innerHTML).not.toContain('#4e9a6c');
    await press(button('4'));
    expect((button('2') as HTMLElement).style.opacity).toBe('0.28');
    expect(button('3').innerHTML).toContain('#4e9a6c');
    await press(button('3'));
    expect(onAnswered).toHaveBeenCalledExactlyOnceWith({ targetCardId: 'number:3', firstSelectedCardId: 'number:2', wrongTaps: 2, responseMs: 700 });
  });

  it('counting says 1, 2, 3 in the order tapped, once per picture, and is not an answer', async () => {
    await press(button('Count this one', 2));
    await press(button('Count this one', 0));
    expect(say.mock.calls.map((c) => (c as unknown as [{ text: string }])[0].text)).toEqual(['one', 'two']);
    expect(container.querySelectorAll('button[aria-label="Count this one"]')).toHaveLength(1);
    expect(onAnswered).not.toHaveBeenCalled();
    expect(dots()).toBe(0);
  });

  it('has a name in the registry and its own area', () => {
    expect(numbers).toMatchObject({ id: 'numbers', area: 'numbers' });
  });
});
