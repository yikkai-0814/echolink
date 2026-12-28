/**
 * Screen sizes: every size in the test matrix gets one layout, and on every
 * size the Talk board keeps all touch targets at least 64 px.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COMPACT_QUERY, STACKED_QUERY, layoutFor } from '../../app/childLayout';
import { TOUCH, boardArrangement, gutter, slotsFor } from './boardArrangement';
import { addToStrip, type StripItem } from './sentence';
import type { CardData } from '../../services/childBundle';

const SIZES: Array<[number, number, string]> = [
  [320, 568, 'stacked'], [360, 640, 'stacked'], [390, 844, 'stacked'], [412, 915, 'stacked'],
  [568, 320, 'compact'], [640, 360, 'compact'], [844, 390, 'compact'], [915, 412, 'compact'],
  [640, 400, 'compact'], // 1280 x 800 at 200% zoom
  [768, 1024, 'wide'], [1024, 768, 'wide'], [820, 1180, 'wide'], [1180, 820, 'wide'], [1024, 1366, 'wide'], [1366, 1024, 'wide'],
  [1366, 650, 'wide'], [1280, 800, 'wide'], [1920, 1080, 'wide'], [2560, 1440, 'wide'], [3840, 2160, 'wide'],
];
const GRIDS = [
  { rows: 2, cols: 2 },
  { rows: 2, cols: 3 },
  { rows: 3, cols: 3 },
];

describe('screen-size layouts', () => {
  it.each(SIZES)('%i x %i is %s', (w, h, expected) => {
    expect(layoutFor(w, h)).toBe(expected);
  });

  it('CSS uses exactly the same media queries as JavaScript', () => {
    const css = readFileSync(new URL('../../components/theme.css', import.meta.url), 'utf8');
    // The long form: with a comma, the short form keeps only the first part.
    expect(css.replace(/\s+/g, ' ')).toContain(`@custom-variant stacked { @media ${STACKED_QUERY} { @slot; } }`);
    expect(css).toContain(`@custom-variant compact (@media ${COMPACT_QUERY});`);
  });
});

describe('Talk board arrangement', () => {
  it.each(SIZES)('%i x %i: every target at least 64 px, for every grid', (w, h) => {
    for (const grid of GRIDS) {
      const a = boardArrangement(layoutFor(w, h), w, h, grid);
      const inner = w - 2 * gutter(w);
      expect(a.stripSlots).toBeGreaterThanOrEqual(2);
      expect(a.stripSlots).toBeLessThanOrEqual(6);
      // core cards: the row's width shared by its columns (minus the section padding and gaps)
      const coreWidth = Math.min(inner - 12, 768);
      expect((coreWidth - (a.coreCols - 1) * 6) / a.coreCols).toBeGreaterThanOrEqual(TOUCH);
      // cards per page: never more than the teacher's grid, never fewer than 4
      expect(a.pageGrid.rows).toBeLessThanOrEqual(grid.rows);
      expect(a.pageGrid.cols).toBeLessThanOrEqual(grid.cols);
      expect(a.pageGrid.rows * a.pageGrid.cols).toBeGreaterThanOrEqual(4);
      // grid columns on a phone (beside the page buttons when they sit at the side)
      if (a.layout === 'stacked') {
        const room = inner - (a.pager === 'side' ? 2 * TOUCH + 16 : 0) - (a.pageGrid.cols - 1) * 8;
        expect(room / a.pageGrid.cols).toBeGreaterThanOrEqual(TOUCH);
      }
    }
  });

  it('gives phones fewer strip slots, wide screens the full six', () => {
    expect(boardArrangement('stacked', 390, 844, GRIDS[0]).stripSlots).toBe(4);
    expect(boardArrangement('stacked', 320, 568, GRIDS[0]).stripSlots).toBe(3);
    expect(boardArrangement('compact', 568, 320, GRIDS[0]).stripSlots).toBe(3);
    expect(boardArrangement('wide', 1024, 768, GRIDS[0]).stripSlots).toBe(6);
    expect(boardArrangement('wide', 1920, 1080, GRIDS[0]).stripSlots).toBe(6);
  });

  it('puts the core words in one row when 5 x 64 px fits, else 3 + 2', () => {
    expect(boardArrangement('stacked', 390, 844, GRIDS[0]).coreCols).toBe(5);
    expect(boardArrangement('stacked', 360, 640, GRIDS[0]).coreCols).toBe(3);
    expect(boardArrangement('stacked', 320, 568, GRIDS[0]).coreCols).toBe(3);
  });

  it('moves the page buttons under the grid only when the grid needs the width', () => {
    expect(boardArrangement('stacked', 390, 844, GRIDS[2]).pager).toBe('side');
    expect(boardArrangement('stacked', 360, 640, GRIDS[2]).pager).toBe('below');
    expect(boardArrangement('stacked', 320, 568, GRIDS[0]).pager).toBe('side');
  });

  it('fits more folder-tab rows on taller landscape phones', () => {
    expect(boardArrangement('compact', 568, 320, GRIDS[0]).tabRows).toBe(2);
    expect(boardArrangement('compact', 915, 412, GRIDS[0]).tabRows).toBe(3);
  });

  it('is the same every time for the same size (cards never move while in use)', () => {
    expect(boardArrangement('stacked', 412, 915, GRIDS[1])).toEqual(boardArrangement('stacked', 412, 915, GRIDS[1]));
  });

  it('a chip is at least 64 px for the slots it allows', () => {
    for (let room = 100; room < 900; room += 7) {
      const n = slotsFor(room);
      if (room >= 2 * TOUCH + 8) expect((room - (n - 1) * 8) / n).toBeGreaterThanOrEqual(TOUCH);
    }
  });

  it('a full phone strip still accepts no more cards', () => {
    const card = (id: string) => ({ id, label: id }) as CardData;
    let strip: StripItem[] = [];
    for (const id of ['a', 'b', 'c', 'd', 'e']) strip = addToStrip(strip, card(id), 3);
    expect(strip.map((i) => i.card.id)).toEqual(['a', 'b', 'c']);
  });

  it('shows fewer cards per page where the grid does not fit, so the board never scrolls', () => {
    const g33 = GRIDS[2];
    const page = (w: number, h: number, g = g33) => boardArrangement(layoutFor(w, h), w, h, g).pageGrid;
    expect(page(360, 640)).toEqual({ rows: 2, cols: 3 });
    expect(page(568, 320)).toEqual({ rows: 2, cols: 3 });
    expect(page(640, 360)).toEqual({ rows: 2, cols: 3 });
    expect(page(320, 568)).toEqual({ rows: 2, cols: 2 });
    // where it fits, the teacher's grid as it is
    for (const [w, h] of [[390, 844], [412, 915], [844, 390], [915, 412], [640, 400], [1024, 768], [1366, 650], [3840, 2160]]) {
      expect(page(w, h)).toEqual(g33);
    }
    expect(page(390, 844, GRIDS[0])).toEqual(GRIDS[0]);
  });
});
