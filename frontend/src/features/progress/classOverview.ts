/**
 * Class-level numbers for the Teacher Dashboard, Students table and Reports,
 * built in the browser from data the API already returns (one progress
 * report per student, GET /api/students/:id/progress). Pure functions, so
 * every figure is unit-tested (classOverview.test.ts).
 *
 * Definitions match the per-student report (backend progressReport.ts):
 * accuracy = answers right on the first tap / all answers.
 *
 * Limits (prototype): each student's report lists their latest 20 sessions
 * and 50 sentences, so "this week" and the 4-week trend count at most those.
 */
import type { StudentSummary } from '../profile/studentTypes';
import type { ProgressReport } from './progressTypes';

export interface StudentOverview {
  student: StudentSummary;
  units: string[];
  /** The child's levels (1 when the details could not be loaded). */
  learnLevel?: number;
  numbersLevel?: number;
  report: ProgressReport | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Monday 00:00 (local time) of the week containing `now`. */
export function startOfWeek(now: Date): Date {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const sinceMonday = (d.getDay() + 6) % 7;
  return new Date(d.getTime() - sinceMonday * DAY_MS);
}

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Most recent session or sentence of a student (ISO string), or null. */
export function lastActive(report: ProgressReport | null): string | null {
  if (!report) return null;
  const times = [report.sessions[0]?.startedAt, report.aac.sentences[0]?.createdAt].filter((t): t is string => !!t);
  return times.length ? times.reduce((a, b) => (a > b ? a : b)) : null;
}

export function weekSummary(rows: StudentOverview[], now: Date) {
  const from = startOfWeek(now).getTime();
  let sessions = 0;
  let answered = 0;
  let firstTry = 0;
  let sentences = 0;
  for (const { report } of rows) {
    if (!report) continue;
    for (const s of report.sessions) {
      if (new Date(s.startedAt).getTime() < from) continue;
      sessions++;
      answered += s.answered;
      firstTry += s.firstTryCorrect;
    }
    sentences += report.aac.sentences.filter((x) => new Date(x.createdAt).getTime() >= from).length;
  }
  return {
    students: rows.length,
    sessionsThisWeek: sessions,
    accuracyThisWeek: answered ? firstTry / answered : null,
    answersThisWeek: answered,
    pendingApprovals: rows.reduce((n, r) => n + r.student.pendingSuggestions, 0),
    sentencesThisWeek: sentences,
  };
}

export interface DayPoint {
  date: string;
  label: string;
  accuracy: number | null;
  answers: number;
}

const shortDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });

/** First-try accuracy per day over the last `days` days, all students pooled. null = no answers that day. */
export function dailyAccuracy(rows: StudentOverview[], now: Date, days = 28): DayPoint[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const totals = new Map<string, { answers: number; firstTry: number }>();
  for (const { report } of rows) {
    for (const s of report?.sessions ?? []) {
      const k = dayKey(new Date(s.startedAt));
      const t = totals.get(k) ?? { answers: 0, firstTry: 0 };
      t.answers += s.answered;
      t.firstTry += s.firstTryCorrect;
      totals.set(k, t);
    }
  }
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(today.getTime() - (days - 1 - i) * DAY_MS);
    const t = totals.get(dayKey(d));
    return { date: dayKey(d), label: shortDate.format(d), accuracy: t?.answers ? t.firstTry / t.answers : null, answers: t?.answers ?? 0 };
  });
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Learning sessions per day of the current week (Mon–Sun). */
export function sessionsPerDay(rows: StudentOverview[], now: Date) {
  const monday = startOfWeek(now);
  const counts = WEEKDAYS.map((day, i) => ({ day, date: dayKey(new Date(monday.getTime() + i * DAY_MS)), sessions: 0 }));
  const index = new Map(counts.map((c, i) => [c.date, i]));
  for (const { report } of rows) {
    for (const s of report?.sessions ?? []) {
      const i = index.get(dayKey(new Date(s.startedAt)));
      if (i !== undefined) counts[i].sessions++;
    }
  }
  return counts;
}

/** The cards used most in Talk sentences, all students together (of each student's own top cards). */
export function topWords(rows: StudentOverview[], limit = 4) {
  const words = new Map<string, { cardId: string; label: string; imageUrl: string | null; count: number }>();
  for (const { report } of rows) {
    for (const c of report?.aac.topCards ?? []) {
      const seen = words.get(c.cardId);
      if (seen) seen.count += c.count;
      else words.set(c.cardId, { ...c });
    }
  }
  return [...words.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)).slice(0, limit);
}

export interface Activity {
  id: string;
  at: string;
  student: { id: string; name: string; avatarUrl: string | null; avatarAnimal?: string | null };
  area: 'Learn' | 'Numbers' | 'Talk';
  text: string;
}

/** Newest first: finished / stopped sessions and spoken sentences of all students. */
export function activityFeed(rows: StudentOverview[], limit = 10): Activity[] {
  const items: Activity[] = [];
  for (const { student, report } of rows) {
    const who = { id: student.id, name: student.name, avatarUrl: student.avatarUrl, avatarAnimal: student.avatarAnimal };
    for (const s of report?.sessions ?? []) {
      items.push({
        id: `s-${s.id}`,
        at: s.startedAt,
        student: who,
        area: s.activityId === 'numbers' ? 'Numbers' : 'Learn',
        text: s.completed
          ? `${student.name} finished ${s.unitName}, ${s.firstTryCorrect} of ${s.questionCount}`
          : `${student.name} stopped ${s.unitName} after ${s.answered} of ${s.questionCount}`,
      });
    }
    for (const x of report?.aac.sentences ?? []) {
      items.push({ id: `a-${x.id}`, at: x.createdAt, student: who, area: 'Talk', text: `${student.name} said “${x.text}”` });
    }
  }
  return items.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)).slice(0, limit);
}

// ------------------------------------------------------------ students table

export interface StudentRow {
  id: string;
  name: string;
  avatarUrl: string | null;
  avatarAnimal?: string | null;
  active: boolean;
  units: string;
  learn: number;
  numbers: number;
  lastActive: string | null;
  accuracy: number | null;
  /** The child's own mastery threshold. */
  threshold: number;
  stars: number;
  pending: number;
}

export type SortKey = 'name' | 'units' | 'learn' | 'numbers' | 'lastActive' | 'accuracy' | 'stars' | 'pending';

export function toRows(rows: StudentOverview[]): StudentRow[] {
  return rows.map(({ student, units, learnLevel = 1, numbersLevel = 1, report }) => ({
    id: student.id,
    name: student.name,
    avatarUrl: student.avatarUrl,
    avatarAnimal: student.avatarAnimal,
    active: student.active,
    units: units.join(', '),
    learn: learnLevel,
    numbers: numbersLevel,
    lastActive: lastActive(report),
    accuracy: report?.summary.accuracy ?? null,
    threshold: report?.masteryThreshold ?? 0.8,
    stars: student.starTotal,
    pending: student.pendingSuggestions,
  }));
}

/** Search by name or unit (case-insensitive). */
export function filterRows(rows: StudentRow[], query: string): StudentRow[] {
  const q = query.trim().toLowerCase();
  return q ? rows.filter((r) => r.name.toLowerCase().includes(q) || r.units.toLowerCase().includes(q)) : rows;
}

/** Sort by a column; empty values ("no data yet") always go last, whatever the direction. */
export function sortRows(rows: StudentRow[], key: SortKey, dir: 'asc' | 'desc'): StudentRow[] {
  const sign = dir === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const x = a[key];
    const y = b[key];
    if (x === null || x === '') return y === null || y === '' ? a.name.localeCompare(b.name) : 1;
    if (y === null || y === '') return -1;
    const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y));
    return c * sign || a.name.localeCompare(b.name);
  });
}
