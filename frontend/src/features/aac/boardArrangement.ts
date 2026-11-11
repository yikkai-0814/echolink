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
}

/** The child-gutter: clamp(1rem, 4vw, 2rem) on each side. */
export function gutter(width: number): number {
  return Math.min(32, Math.max(16, 0.04 * width));
}

/** How many chips of at least 64 px (with gaps) fit in `room` px: 2 to 6. */
export function slotsFor(room: number): number {
  return Math.max(2, Math.min(STRIP_SLOTS, Math.floor((room + GAP) / (TOUCH + GAP))));
}

export function boardArrangement(layout: ChildLayout, width: number, height: number, grid: Grid): BoardArrangement {
  const inner = width - 2 * gutter(width);

  if (layout === 'wide') {
    // strip padding 2 x 12, Clear 96, Speak 160, two 12 px gaps
    return { layout, stripSlots: slotsFor(inner - 24 - 96 - 160 - 24), coreCols: 5, pager: 'side', tabRows: 0 };
  }

  if (layout === 'compact') {
    // one top row: home 64, avatar 48, Clear 64, Speak 80; three 12 px gaps in the
    // top bar, 8 px between Clear and Speak, strip padding 2 x 6
    const stripRoom = inner - 64 - 48 - 64 - 80 - 3 * 12 - 8 - 12;
    // below it: core row (64 + padding 12) and the board, with gaps and the bottom margin
    const boardHeight = height - 72 - 76 - 3 * GAP;
    return { layout, stripSlots: slotsFor(stripRoom), coreCols: 5, pager: 'side', tabRows: Math.max(1, Math.floor((boardHeight + GAP) / (TOUCH + GAP))) };
  }

  // stacked: Clear and Speak are in the top bar, so the strip has the full width
  const coreRoom = inner - 12; // core section padding
  const sideRoom = (inner - 2 * TOUCH - 2 * GAP) / grid.cols;
  return {
    layout,
    stripSlots: slotsFor(inner - 12),
    coreCols: coreRoom >= 5 * TOUCH + 4 * 6 ? 5 : 3,
    pager: sideRoom >= TOUCH ? 'side' : 'below',
    tabRows: 1,
  };
}
