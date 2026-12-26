import { describe, expect, it } from 'vitest';
import { meterWidth, NO_DATA, pct, seconds, sortWords, topSentences } from './progressFormat';
import type { WordProgress } from './progressTypes';

const word = (label: string, accuracy: number | null, hinted = 0): WordProgress => ({
  cardId: label,
  label,
  imageUrl: null,
  unitName: 'Fruit',
  answers: accuracy === null ? 0 : 4,
  firstTryCorrect: 0,
  accuracy,
  hinted,
  strongHints: 0,
  medianResponseMs: null,
  lastPractisedAt: '2026-11-10T09:00:00Z',
  onBoard: false,
  pendingSuggestion: false,
});

describe('progress formatting', () => {
  it('shows "no data" as a dash, never as 0%', () => {
    expect(pct(null)).toBe(NO_DATA);
    expect(seconds(null)).toBe(NO_DATA);
    expect(pct(0)).toBe('0%');
  });

  it('rounds percentages and seconds for teachers', () => {
    expect(pct(0.856)).toBe('86%');
    expect(seconds(2345)).toBe('2.3 s');
  });

  it('puts the words that need practice first: lowest accuracy, then most hints', () => {
    const sorted = sortWords([word('apple', 1), word('banana', 0.5, 1), word('grape', 0.5, 3), word('pear', null)], 'attention');
    expect(sorted.map((w) => w.label)).toEqual(['grape', 'banana', 'apple', 'pear']);
  });

  it('keeps the server order (unit, then name) for "By unit"', () => {
    const words = [word('b', 0), word('a', 1)];
    expect(sortWords(words, 'unit')).toBe(words);
  });

  it('clamps meter widths to 0–100%', () => {
    expect(meterWidth(0.8, 1)).toBe(80);
    expect(meterWidth(5, 4)).toBe(100);
    expect(meterWidth(3, 0)).toBe(0);
  });
});

describe('sentences spoken most', () => {
  it('counts the same sentence together, most often first', () => {
    const said = ['I want water', 'More milk', 'I want water', 'Help'].map((text) => ({ text }));
    expect(topSentences(said, 2)).toEqual([
      { text: 'I want water', count: 2 },
      { text: 'More milk', count: 1 },
    ]);
  });
});
