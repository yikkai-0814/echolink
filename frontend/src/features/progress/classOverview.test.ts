import { describe, expect, it } from 'vitest';
import { activityFeed, dailyAccuracy, filterRows, lastActive, sessionsPerDay, sortRows, startOfWeek, toRows, topWords, weekSummary, type StudentOverview } from './classOverview';
import type { ProgressReport } from './progressTypes';
import { timeAgo } from '../../services/staffLive';

// Wednesday 12 Nov 2026, 10:00 local time
const NOW = new Date(2026, 10, 12, 10, 0);
const at = (day: number, hour = 9) => new Date(2026, 10, day, hour).toISOString();

const session = (id: string, day: number, firstTry: number, answered = 5, unit = 'Fruit') => ({
  id,
  startedAt: at(day),
  unitName: unit,
  activityId: 'picture-matching',
  questionCount: 5,
  answered,
  firstTryCorrect: firstTry,
  stars: answered + 1,
  completed: answered === 5,
});

function report(sessions: ReturnType<typeof session>[], sentences: Array<{ id: string; day: number; text: string }> = []): ProgressReport {
  return {
    days: null,
    masteryThreshold: 0.8,
    summary: { sessions: sessions.length, completedSessions: 0, answers: 0, firstTryCorrect: 0, accuracy: 0.75, hinted: 0, medianResponseMs: null, stars: 0, sentences: 0, multiWordSentences: 0 },
    words: [],
    units: [],
    // newest first, like the server
    sessions: [...sessions].sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1)),
    aac: { topCards: [], sentences: sentences.map((s) => ({ id: s.id, createdAt: at(s.day, 11), text: s.text, words: 2 })).reverse() },
  };
}

const student = (id: string, name: string, extra: Partial<StudentOverview['student']> = {}) => ({
  id,
  name,
  avatarUrl: null,
  active: true,
  teacher: null,
  starTotal: 0,
  pendingSuggestions: 0,
  ...extra,
});

const rows: StudentOverview[] = [
  {
    student: student('adam', 'Adam', { starTotal: 18, pendingSuggestions: 1 }),
    units: ['Fruit'],
    report: report([session('a1', 3, 3), session('a2', 10, 4), session('a3', 12, 2, 3)], [{ id: 'e1', day: 11, text: 'I want apple' }]),
  },
  {
    student: student('siti', 'Siti', { starTotal: 4 }),
    units: ['Drinks'],
    report: report([session('s1', 11, 5, 5, 'Drinks')], [{ id: 'e2', day: 2, text: 'Saya mahu air' }]),
  },
  { student: student('ravi', 'Ravi'), units: [], report: null },
];

describe('class overview', () => {
  it('weeks start on Monday', () => {
    expect(startOfWeek(NOW)).toEqual(new Date(2026, 10, 9));
    expect(startOfWeek(new Date(2026, 10, 9, 0, 0))).toEqual(new Date(2026, 10, 9));
    expect(startOfWeek(new Date(2026, 10, 15, 23, 0))).toEqual(new Date(2026, 10, 9)); // Sunday
  });

  it('summarises this week: sessions, pooled first-try accuracy, approvals, sentences', () => {
    expect(weekSummary(rows, NOW)).toEqual({
      students: 3,
      sessionsThisWeek: 3, // a2, a3, s1 (a1 was last week)
      accuracyThisWeek: (4 + 2 + 5) / (5 + 3 + 5),
      answersThisWeek: 13,
      pendingApprovals: 1,
      sentencesThisWeek: 1, // "I want apple" (Siti's was last week)
    });
  });

  it('gives "no data" (null) accuracy for a week without answers', () => {
    expect(weekSummary([rows[2]], NOW).accuracyThisWeek).toBeNull();
  });

  it('builds a daily accuracy trend with gaps on days without answers', () => {
    const days = dailyAccuracy(rows, NOW, 14);
    expect(days).toHaveLength(14);
    expect(days.at(-1)).toMatchObject({ accuracy: 2 / 3, answers: 3 }); // today
    expect(days.find((d) => d.date === '2026-11-11')).toMatchObject({ accuracy: 1, answers: 5 });
    expect(days.find((d) => d.date === '2026-11-05')?.accuracy).toBeNull();
  });

  it('counts sessions per day for Monday to Sunday of this week', () => {
    expect(sessionsPerDay(rows, NOW).map((d) => d.sessions)).toEqual([0, 1, 1, 1, 0, 0, 0]);
  });

  it('lists recent activity newest first, in plain words', () => {
    expect(activityFeed(rows, 3).map((a) => a.text)).toEqual([
      'Adam stopped Fruit after 3 of 5',
      'Adam said “I want apple”',
      'Siti finished Drinks, 5 of 5',
    ]);
  });

  it('adds up the most used words over all students', () => {
    const using = (...cards: Array<[string, number]>) => ({ ...rows[0], report: { ...rows[0].report!, aac: { sentences: [], topCards: cards.map(([label, count]) => ({ cardId: label, label, imageUrl: null, count })) } } });
    const top = topWords([using(['water', 3], ['milk', 1]), using(['more', 4], ['water', 2]), rows[2]], 2);
    expect(top.map((w) => [w.label, w.count])).toEqual([
      ['water', 5],
      ['more', 4],
    ]);
  });

  it('knows when each student was last active', () => {
    expect(lastActive(rows[0].report)).toBe(at(12));
    expect(lastActive(null)).toBeNull();
  });
});

describe('students table', () => {
  const table = toRows(rows);

  it('searches by name or unit', () => {
    expect(filterRows(table, 'sit').map((r) => r.name)).toEqual(['Siti']);
    expect(filterRows(table, 'FRUIT').map((r) => r.name)).toEqual(['Adam']);
    expect(filterRows(table, '  ')).toHaveLength(3);
  });

  it('sorts by any column, empty values always last', () => {
    expect(sortRows(table, 'stars', 'desc').map((r) => r.name)).toEqual(['Adam', 'Siti', 'Ravi']);
    expect(sortRows(table, 'lastActive', 'asc').map((r) => r.name)).toEqual(['Siti', 'Adam', 'Ravi']);
    expect(sortRows(table, 'lastActive', 'desc').map((r) => r.name)).toEqual(['Adam', 'Siti', 'Ravi']);
    expect(sortRows(table, 'units', 'asc').map((r) => r.name)).toEqual(['Siti', 'Adam', 'Ravi']);
  });
});

describe('time ago', () => {
  const now = new Date(2026, 10, 12, 10, 0).getTime();
  it('reads naturally', () => {
    expect(timeAgo(now - 20_000, now)).toBe('just now');
    expect(timeAgo(now - 5 * 60_000, now)).toBe('5 min ago');
    expect(timeAgo(now - 3 * 3_600_000, now)).toBe('3 h ago');
    expect(timeAgo(now - 30 * 3_600_000, now)).toBe('yesterday');
  });
});
