/**
 * How the Talk board is arranged on a screen size (pure, tested).
 *
 * Each screen size gets ONE fixed arrangement, so card positions never shift
 * while the child uses the board; only a rotation or a window resize changes
 * it. Every touch target stays at least 64 px (the strip's remove buttons 48).
 *
 *   wide (tablet / desktop / smartboard), the original layout:
 *     [ strip ............................ ] [Clear] [Speak]
 *     [ core row: 5 cards ]
 *     [folder tabs]  ‹ [grid] ›             (tabs in a column, with names)
 *
 *   stacked (portrait phone):
 *     [home] (avatar)            [Clear] [Speak]   <- top bar
 *     [ strip: 3-5 slots ]
 *     [ core: 5 in a row, or 3 + 2 on a small phone ]
 *     [tab][tab][tab][tab]                          <- folder tabs as a row
 *     ‹ [grid] ›   or   [grid] + ‹ › below it (when the grid needs the width)
 *   A grid that does not fit at 64 px a card shows fewer cards per page
 *   (pageGrid, e.g. 3 x 3 as 2 x 3 on a small phone): the board never scrolls.
 *
 *   compact (landscape phone, short window):
 *     [home] (avatar) [ strip: 3-6 slots ] [Clear] [Speak]   <- one row
 *     [ core row: 5 cards ]
 *     [tabs block] ‹ [grid] ›     (tab block: as many rows as fit, then columns)
 *
 * Sizes here are CSS pixels and mirror the CSS (16 px = 1rem).
 */
import type { ChildLayout } from '../../app/childLayout';
import type { Grid } from './boardLayout';
import { STRIP_SLOTS } from './sentence';

export const TOUCH = 64; // minimum touch target
const GAP = 8;

export interface BoardArrangement {
  layout: ChildLayout;
  /** Cards the strip holds (it never grows: a full strip still speaks a tapped card). */
  stripSlots: number;
  /** Core row columns: 5, or 3 (two rows) when 5 x 64 px doesn't fit. */
  coreCols: 3 | 5;
  /** Page buttons beside the grid, or in a row below it. */
  pager: 'side' | 'below';
  /** compact: rows in the folder-tab block (more folders add columns). */
  tabRows: number;
  /**
   * Cards per page on this screen: the teacher's grid when it fits, else the
   * largest smaller grid that fits without scrolling (e.g. 3 x 3 becomes
   * 2 x 3 on a small phone). The existing paging shows the rest; positions
   * are fixed on each page.
   */
  pageGrid: Grid;
}

/** The child-gutter: clamp(1rem, 4vw, 2rem) on each side. */
export function gutter(width: number): number {
  return Math.min(32, Math.max(16, 0.04 * width));
}

/** child-bottom: clamp(0.5rem, 2.5vh, 1.25rem). */
function bottomMargin(height: number): number {
  return Math.min(20, Math.max(8, 0.025 * height));
}

/** How many chips of at least 64 px (with gaps) fit in `room` px: 2 to 6. */
export function slotsFor(room: number): number {
  return Math.max(2, Math.min(STRIP_SLOTS, Math.floor((room + GAP) / (TOUCH + GAP))));
}

/** Height of `rows` card rows (64 px minimum each, 8 px gaps). */
const rowsHeight = (rows: number) => rows * TOUCH + (rows - 1) * GAP;
/** Do `cols` columns of at least 64 px fit in `room` px (8 px gaps)? */
const colsFit = (cols: number, room: number) => (room - (cols - 1) * GAP) / cols >= TOUCH;
const SIDE_PAGERS = 2 * TOUCH + 2 * GAP; // two 64 px page buttons and their gaps

/**
 * The page grid to use: the teacher's grid, or the one with the most cards
 * (then the most columns, i.e. closest to the teacher's) that fits.
 */
function bestFit(grid: Grid, fits: (rows: number, cols: number) => 'side' | 'below' | null): { pageGrid: Grid; pager: 'side' | 'below' } {
  let best: { pageGrid: Grid; pager: 'side' | 'below' } | null = null;
  for (let rows = grid.rows; rows >= 1; rows--) {
    for (let cols = grid.cols; cols >= 1; cols--) {
      const pager = fits(rows, cols);
      if (!pager) continue;
      const cards = rows * cols;
      const bestCards = best ? best.pageGrid.rows * best.pageGrid.cols : 0;
      if (cards > bestCards || (cards === bestCards && best && cols > best.pageGrid.cols)) best = { pageGrid: { rows, cols }, pager };
    }
  }
  return best ?? { pageGrid: { rows: 1, cols: 1 }, pager: 'side' };
}

export function boardArrangement(layout: ChildLayout, width: number, height: number, grid: Grid, folders = 4): BoardArrangement {
  const inner = width - 2 * gutter(width);
  const bottom = bottomMargin(height);

  if (layout === 'wide') {
    // strip padding and border 2 x 17, Clear 104, Speak 168, two 16 px gaps
    return { layout, stripSlots: slotsFor(inner - 34 - 104 - 168 - 32), coreCols: 5, pager: 'side', tabRows: 0, pageGrid: grid };
  }

  if (layout === 'compact') {
    // one top row (72): home 64, avatar 48, Clear 64, Speak 80; three 12 px gaps in
    // the top bar, 8 px between Clear and Speak, strip padding 2 x 6
    const stripRoom = inner - 64 - 48 - 64 - 80 - 3 * 12 - 8 - 12;
    // below it: 4 px, the core row (64 + padding 16), 8 px, then tabs | board, bottom margin
    const boardHeight = height - 72 - 4 - 80 - GAP - bottom - 8;
    const tabRows = Math.max(1, Math.floor((boardHeight + GAP) / (TOUCH + GAP)));
    const tabCols = Math.ceil(folders / tabRows);
    const tabsWidth = tabCols * 72 + (tabCols - 1) * GAP;
    const gridRoom = inner - tabsWidth - GAP - SIDE_PAGERS;
    const fit = bestFit(grid, (rows, cols) => (rowsHeight(rows) <= boardHeight && colsFit(cols, gridRoom) ? 'side' : null));
    return { layout, stripSlots: slotsFor(stripRoom), coreCols: 5, tabRows, ...fit };
  }

  // stacked: Clear and Speak are in the top bar, so the strip has the full width
  const coreCols = inner - 12 >= 5 * TOUCH + 4 * 6 ? 5 : 3;
  const coreRows = coreCols === 5 ? 1 : 2;
  const coreRowHeight = Math.min(96, Math.max(64, 0.09 * height)); // clamp(4rem, 9vh, 6rem)
  const coreHeight = 16 + coreRows * coreRowHeight + (coreRows - 1) * 10;
  const tabsPerRow = Math.max(1, Math.floor((inner + 6) / (TOUCH + 6)));
  const tabLines = Math.ceil(folders / tabsPerRow);
  const tabsHeight = tabLines * TOUCH + (tabLines - 1) * 6;
  // top bar 80, strip 72 + 8, 4 px, core, 8, tabs, 8, board, bottom margin
  const boardHeight = height - 80 - 80 - 4 - coreHeight - GAP - tabsHeight - GAP - bottom - 8; // 8: the last cards' lower edge
  const fit = bestFit(grid, (rows, cols) => {
    if (colsFit(cols, inner - SIDE_PAGERS) && rowsHeight(rows) <= boardHeight) return 'side';
    // page buttons in their own row under the grid: the full width, 72 px less height
    if (colsFit(cols, inner) && rowsHeight(rows) <= boardHeight - GAP - TOUCH) return 'below';
    return null;
  });
  return { layout, stripSlots: slotsFor(inner - 12), coreCols, tabRows: tabLines, ...fit };
}
