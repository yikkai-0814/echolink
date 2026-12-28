// @vitest-environment jsdom
import { existsSync } from 'node:fs';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { THINGS_TO_COUNT } from '../../../../components/pictures';
import type { QuestionProps } from '../../activityTypes';
import { firstTryAccuracy } from '../../scoring';
import numbers from './index';
import { bestRows, columns } from './arrange';
import { Numbers, numberId } from './Numbers';
import { numberSoundUrls, sayAnswer, sayFind, sayQuestion } from './numberSounds';
import { planNumbers, resultOf, type NumberQuestion } from './planNumbers';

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

  it('level 3: 6 to 10 once each, first two to find, then three to count', () => {
    for (const qs of sessions(3)) {
      expect(qs.map((q) => q.answer).sort((a, b) => a - b)).toEqual([6, 7, 8, 9, 10]);
      expect(qs.map((q) => q.thing !== null)).toEqual([false, false, true, true, true]);
      expect(qs.every((q) => q.choices.length === 3 && q.choices.includes(q.answer) && q.choices.every((n) => n >= 6 && n <= 10))).toBe(true);
    }
  });

  it.each([
    [4, '+', [2, 3, 4, 5]],
    [5, '-', [1, 2, 3, 4]],
  ])('level %i: five different sums with %s, every answer at least once, never the same answer twice in a row', (level, op, possible) => {
    for (const qs of sessions(level)) {
      expect(new Set(qs.map((q) => `${q.sum!.a}${q.sum!.op}${q.sum!.b}`)).size).toBe(5);
      expect([...new Set(qs.map((q) => q.answer))].sort()).toEqual(possible);
      qs.forEach((q, i) => {
        expect(q.sum!.op).toBe(op);
        expect(resultOf(q.sum!)).toBe(q.answer);
        expect(Math.min(q.sum!.a, q.sum!.b)).toBeGreaterThanOrEqual(1);
        expect(Math.max(q.sum!.a, q.answer)).toBeLessThanOrEqual(5);
        expect(q.choices).toContain(q.answer);
        expect(q.choices.every((n) => n >= 1 && n <= 5)).toBe(true);
        if (i) expect(q.answer).not.toBe(qs[i - 1].answer);
      });
    }
  });

  it.each([1, 2, 3, 4, 5])('level %i: always the same place, the biggest or the smallest stays below 80%%', (level) => {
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
    for (const lang of ['en', 'ms'] as const) for (const level of [1, 2, 3, 4, 5]) {
      const kept = numberSoundUrls(lang, level);
      for (const url of kept) expect(existsSync(`../backend${url}`), url).toBe(true);
      // Everything a session can play is kept on the tablet for that level.
      for (const q of sessions(level).flat()) for (const url of numbers.assetsFor(q, lang).audio) expect(kept).toContain(url);
    }
  });
  const pears = THINGS_TO_COUNT.find((p) => p.name === 'pears')!;
  it('the question names the thing, and never says the answer or the numbers in the sum', () => {
    const text = (sum?: NumberQuestion['sum']) => sayQuestion({ answer: 1, thing: pears, sum }, 'en').text;
    expect(text()).toBe('How many pears are there?');
    expect(text({ op: '+', a: 2, b: 1 })).toBe('How many pears are there altogether?');
    expect(text({ op: '-', a: 3, b: 2 })).toBe('How many pears are left?');
    expect(sayQuestion({ answer: 8, thing: null }, 'en').text).toBe('Find eight');
  });
  it('after the right answer it says the number, or the whole sum', () => {
    expect(sayAnswer({ answer: 10 }, 'en').text).toBe('ten');
    expect(sayAnswer({ answer: 3, sum: { op: '+', a: 2, b: 1 } }, 'en').text).toBe('Two and one makes three');
    expect(sayAnswer({ answer: 3, sum: { op: '-', a: 5, b: 2 } }, 'en').text).toBe('Five take away two leaves three');
  });
  it('Malay has the right words and its own recordings', () => {
    expect(sayFind(8, 'ms')).toEqual({ url: '/media/audio/numbers-ms/find-8.wav', text: 'Cari lapan' });
    const ms = (sum?: NumberQuestion['sum']) => sayQuestion({ answer: 1, thing: pears, sum }, 'ms').text;
    expect([ms(), ms({ op: '+', a: 1, b: 1 }), ms({ op: '-', a: 2, b: 1 })]).toEqual(['Ada berapa biji pear?', 'Ada berapa biji pear semuanya?', 'Tinggal berapa biji pear?']);
    expect(sayAnswer({ answer: 3, sum: { op: '+', a: 2, b: 1 } }, 'ms').text).toBe('Dua tambah satu jadi tiga');
    expect(sayAnswer({ answer: 3, sum: { op: '-', a: 5, b: 2 } }, 'ms').text).toBe('Lima tolak dua, tinggal tiga');
  });
});

describe('pictures on a landscape screen', () => {
  it('are placed in the number of rows that makes them biggest', () => {
    expect(bestRows([5], 1180, 820, false)).toBe(2); // 3 above 2 on a tablet
    expect(bestRows([5], 1366, 650, false)).toBe(1); // a low, wide window
    expect(bestRows([3], 1180, 820, false)).toBe(1);
    expect(bestRows([4, 1], 1180, 820, false)).toBe(2);
  });
  it('more than five always keep rows of five', () => {
    for (const n of [6, 7, 8, 9, 10]) expect(columns(n, 2)).toBe(5);
    expect(columns(5, 2)).toBe(3);
    expect(columns(2, 2)).toBe(1);
  });
  it('only sessions with pictures ask for the full height', () => {
    expect([1, 2, 3, 4, 5].map((level) => numbers.needsHeight!(sessions(level)[0]))).toEqual([false, true, true, true, true]);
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
    show({ answer: 3, choices: [2, 3, 4], thing: THINGS_TO_COUNT[0] });
  });
  const show = (question: NumberQuestion) => {
    const props = {
      question,
      settings: { language: 'en' },
      playPrompt,
      playPhrase: () => Promise.resolve(),
      msSincePrompt: () => 700,
      onAnswered,
      onStar: () => {},
    } as unknown as QuestionProps<NumberQuestion>;
    act(() => root.render(<Numbers key={JSON.stringify(question)} {...props} />));
  };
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

  it('adding: counts on across both groups, and writes the sum after the right answer only', async () => {
    show({ answer: 3, choices: [2, 3, 4], thing: THINGS_TO_COUNT[0], sum: { op: '+', a: 2, b: 1 } });
    for (let i = 0; i < 3; i++) await press(button('Count this one'));
    expect(say.mock.calls.map((c) => (c as unknown as [{ text: string }])[0].text)).toEqual(['one', 'two', 'three']);
    expect(container.textContent).not.toContain('=');
    await press([...container.querySelectorAll('button[aria-label="3"]')].at(-1)!);
    expect(container.textContent).toContain('2 + 1 =');
  });

  it('taking away: the ones taken away cannot be counted', () => {
    vi.useFakeTimers();
    show({ answer: 3, choices: [2, 3, 4], thing: THINGS_TO_COUNT[0], sum: { op: '-', a: 5, b: 2 } });
    act(() => void vi.advanceTimersByTime(1000));
    vi.useRealTimers();
    expect(container.querySelectorAll('button[aria-label="Count this one"]')).toHaveLength(3);
    expect(container.querySelectorAll('button[aria-label="Taken away"][disabled]')).toHaveLength(2);
  });

  it('has a name in the registry and its own area', () => {
    expect(numbers).toMatchObject({ id: 'numbers', area: 'numbers' });
  });
});
