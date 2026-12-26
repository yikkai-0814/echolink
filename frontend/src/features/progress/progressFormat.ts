/**
 * Pure formatting and sorting for the progress report (unit-tested in
 * progress.test.ts). "No data yet" is shown as an en dash, never as 0%.
 */
import type { WordProgress } from './progressTypes';

export const NO_DATA = '–';

export const pct = (fraction: number | null) => (fraction === null ? NO_DATA : `${Math.round(fraction * 100)}%`);

/** 2345 -> "2.3 s" */
export const seconds = (ms: number | null) => (ms === null ? NO_DATA : `${(ms / 1000).toFixed(1)} s`);

const dateFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
/** "Tue 10 Nov, 14:05" */
export const dateTime = (iso: string) => dateFmt.format(new Date(iso)).replace(/ at /, ', ');

export type WordSort = 'attention' | 'unit';

/**
 * - "attention": lowest accuracy first, then most hints, so the words that
 *   need practice are at the top
 * - "unit": by unit, then alphabetically (the order the server sends)
 */
export function sortWords(words: WordProgress[], mode: WordSort): WordProgress[] {
  if (mode === 'unit') return words;
  return [...words].sort(
    (a, b) => (a.accuracy ?? 2) - (b.accuracy ?? 2) || b.hinted - a.hinted || a.label.localeCompare(b.label),
  );
}

/** The sentences spoken most, most often first; the same count: newest first (the order the server sends). */
export function topSentences(sentences: Array<{ text: string }>, limit = 5): Array<{ text: string; count: number }> {
  const counts = new Map<string, number>();
  for (const s of sentences) counts.set(s.text, (counts.get(s.text) ?? 0) + 1);
  return [...counts].map(([text, count]) => ({ text, count })).sort((a, b) => b.count - a.count).slice(0, limit);
}

/** Fill width for a meter, 0..100 (%), clamped. */
export const meterWidth = (value: number, max: number) => (max <= 0 ? 0 : Math.max(0, Math.min(100, (value / max) * 100)));
