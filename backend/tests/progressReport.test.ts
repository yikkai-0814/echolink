/**
 * Progress Tracking & Reports (Proposal Module 8): the pure report builder.
 */
import { describe, expect, it } from 'vitest';
import { buildProgressReport, median, type ReportAttempt, type ReportInput } from '../src/services/progressReport';

const at = (min: number) => new Date(Date.UTC(2026, 10, 1, 9, min));

const cards = new Map([
  ['apple', { id: 'apple', label: 'apple', imageUrl: '/a.png', unitId: 'fruit' }],
  ['banana', { id: 'banana', label: 'banana', imageUrl: '/b.png', unitId: 'fruit' }],
  ['water', { id: 'water', label: 'water', imageUrl: '/w.png', unitId: 'drinks' }],
  ['i-want', { id: 'i-want', label: 'I want', imageUrl: '/iw.png', unitId: null }],
]);

const attempt = (sessionId: string, target: string, hintLevel: number, responseMs: number, min = 0): ReportAttempt => ({
  sessionId,
  targetCardId: target,
  firstTryCorrect: hintLevel === 0,
  hintLevel,
  responseMs,
  createdAt: at(min),
});

function input(overrides: Partial<ReportInput> = {}): ReportInput {
  return {
    cards,
    unitNames: new Map([
      ['fruit', 'Fruit'],
      ['drinks', 'Drinks'],
    ]),
    attempts: [
      attempt('s1', 'apple', 0, 1000, 1),
      attempt('s1', 'banana', 1, 3000, 2),
      attempt('s2', 'apple', 0, 2000, 10),
      attempt('s2', 'banana', 2, 9000, 11),
      attempt('s3', 'water', 0, 1500, 20),
    ],
    sessions: [
      { id: 's1', area: 'learn', unitId: 'fruit', activityId: 'picture-matching', startedAt: at(0), endedAt: at(5), questionCount: 2, answered: 2, firstTryCorrect: 1, starsEarned: 2 },
      { id: 's2', area: 'learn', unitId: 'fruit', activityId: 'picture-matching', startedAt: at(9), endedAt: null, questionCount: 5, answered: 2, firstTryCorrect: 1, starsEarned: 2 },
      { id: 's3', area: 'learn', unitId: 'drinks', activityId: 'picture-matching', startedAt: at(19), endedAt: at(21), questionCount: 1, answered: 1, firstTryCorrect: 1, starsEarned: 2 },
    ],
    aacEvents: [
      { id: 'e1', cardIds: ['i-want', 'water'], sentenceText: 'I want water', createdAt: at(30) },
      { id: 'e2', cardIds: ['water'], sentenceText: 'water', createdAt: at(31) },
      { id: 'e3', cardIds: ['i-want', 'apple'], sentenceText: 'I want apple', createdAt: at(32) },
    ],
    boardCardIds: new Set(['water']),
    pendingCardIds: new Set(['apple']),
    ...overrides,
  };
}

describe('median', () => {
  it('handles empty, odd and even lists', () => {
    expect(median([])).toBeNull();
    expect(median([3000, 1000, 2000])).toBe(2000);
    expect(median([1000, 9000, 2000, 3000])).toBe(2500);
  });
});

describe('progress report', () => {
  const report = buildProgressReport(input());

  it('counts accuracy per word as first-try correct answers / all answers', () => {
    const apple = report.words.find((w) => w.cardId === 'apple')!;
    const banana = report.words.find((w) => w.cardId === 'banana')!;
    expect(apple).toMatchObject({ answers: 2, firstTryCorrect: 2, accuracy: 1, hinted: 0 });
    expect(banana).toMatchObject({ answers: 2, firstTryCorrect: 0, accuracy: 0 });
  });

  it('counts hints: any errorless help, and separately the strong (fade + glow) ones', () => {
    const banana = report.words.find((w) => w.cardId === 'banana')!;
    expect(banana.hinted).toBe(2);
    expect(banana.strongHints).toBe(1);
  });

  it('uses the median response time, so one long pause does not distort it', () => {
    expect(report.words.find((w) => w.cardId === 'banana')!.medianResponseMs).toBe(6000);
    expect(report.summary.medianResponseMs).toBe(2000); // 1000, 1500, 2000, 3000, 9000
  });

  it('marks words already on the board or waiting for approval', () => {
    expect(report.words.find((w) => w.cardId === 'water')).toMatchObject({ onBoard: true, pendingSuggestion: false });
    expect(report.words.find((w) => w.cardId === 'apple')).toMatchObject({ onBoard: false, pendingSuggestion: true });
  });

  it('groups accuracy per unit (category)', () => {
    expect(report.units).toEqual([
      expect.objectContaining({ name: 'Drinks', answers: 1, accuracy: 1 }),
      expect.objectContaining({ name: 'Fruit', answers: 4, accuracy: 0.5 }),
    ]);
  });

  it('lists sessions newest first and only counts finished ones as completed', () => {
    expect(report.sessions.map((s) => s.id)).toEqual(['s3', 's2', 's1']);
    expect(report.sessions.find((s) => s.id === 's2')!.completed).toBe(false);
    expect(report.summary).toMatchObject({ sessions: 3, completedSessions: 2, stars: 6 });
  });

  it('logs AAC use: most-used cards, newest sentences first, multi-word attempts', () => {
    expect(report.aac.topCards.slice(0, 2)).toEqual([
      expect.objectContaining({ cardId: 'i-want', count: 2 }),
      expect.objectContaining({ cardId: 'water', count: 2 }),
    ]);
    expect(report.aac.sentences.map((s) => s.text)).toEqual(['I want apple', 'water', 'I want water']);
    expect(report.summary).toMatchObject({ sentences: 3, multiWordSentences: 2 });
  });

  it('lists numbers under "Numbers", not as deleted cards', () => {
    const session = { id: 'n1', area: 'numbers', unitId: null, activityId: 'numbers', startedAt: at(0), endedAt: at(5), questionCount: 1, answered: 1, firstTryCorrect: 1, starsEarned: 2 };
    const r = buildProgressReport(input({ attempts: [attempt('n1', 'number:3', 0, 1000)], sessions: [session] }));
    expect(r.words).toEqual([expect.objectContaining({ label: 'Number 3', unitName: 'Numbers', imageUrl: null, accuracy: 1 })]);
    expect(r.units).toEqual([expect.objectContaining({ name: 'Numbers', answers: 1 })]);
    expect(r.sessions[0].unitName).toBe('Numbers');
  });

  it('gives "no data" (null), not 0%, for a child with no answers yet', () => {
    const empty = buildProgressReport(input({ attempts: [], sessions: [], aacEvents: [] }));
    expect(empty.summary.accuracy).toBeNull();
    expect(empty.summary.medianResponseMs).toBeNull();
    expect(empty.words).toEqual([]);
  });
});
