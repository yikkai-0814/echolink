/**
 * Landscape: how to place the pictures to count so that they are as big as
 * the screen allows. The speaker is on the left and Next on the right
 * (LearningEngine), so the pictures and the numbers have the full height.
 *
 * One row, or two: 5 is 5, or 3 above 2. More than five always keep rows of
 * five (7 is 5 and 2), like the dots under the numbers.
 */
const ROW = 5;
const REM = 16;

/** Shares of the height: pictures, and number cards (the rest is the gap). */
export const SHARES = { 1: { pictures: 52, cards: 42 }, 2: { pictures: 62, cards: 32 } } as const;
export type Rows = keyof typeof SHARES;

/** Pictures side by side in a group of `n` in this many rows. */
export function columns(n: number, rows: Rows): number {
  if (n > ROW) return rows === 1 ? n : ROW;
  return rows === 1 ? n : Math.ceil(n / 2);
}

/** The better number of rows for these groups on a landscape screen of this size (px). */
export function bestRows(groups: number[], width: number, height: number, compact: boolean): Rows {
  // About what the page leaves between the speaker and Next, below the stars.
  const gutter = 2 * Math.min(40, Math.max(16, width * 0.04));
  const w = width - gutter - (compact ? 280 : 344);
  const h = height - (compact ? 82 : 132);
  const size = (rows: Rows) => {
    const cols = groups.reduce((sum, n) => sum + columns(n, rows), 0);
    const edges = groups.length > 1 ? 9.5 * REM : 2.5 * REM;
    return Math.min(15 * REM, (w - edges) / cols, ((h * SHARES[rows].pictures) / 100 - 2 * REM) / rows);
  };
  return size(2) > size(1) ? 2 : 1;
}
