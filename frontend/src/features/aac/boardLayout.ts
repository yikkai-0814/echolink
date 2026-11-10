/**
 * Where every card goes on the communication board. Pure functions, so the
 * "card positions never change" rule is testable (Usability: motor planning).
 *
 * - Grid size comes from the profile: "2x2" = 2 rows x 2 columns (4 cards),
 *   "2x3" = 6 cards, "3x3" = 9 cards.
 * - A folder's cards keep the order in which they were unlocked, so a new
 *   card is always added AFTER the existing ones and nothing moves.
 * - Each page is always filled up to the full grid with empty slots, so the
 *   grid has the same shape on every page and in every folder.
 * - Only folders that contain at least one of the child's cards are shown
 *   (an empty folder would be a dead end for the child).
 */
import type { CardData, ChildBundle, ChildSettings } from '../../services/childBundle';

export interface Grid {
  rows: number;
  cols: number;
}

export function parseGrid(boardGrid: ChildSettings['boardGrid']): Grid {
  const [rows, cols] = boardGrid.split('x').map(Number);
  return rows > 0 && cols > 0 ? { rows, cols } : { rows: 2, cols: 2 };
}

export interface BoardFolder {
  id: string;
  name: string;
  /** In unlock order (the order the server sends them). */
  cards: CardData[];
}

/** The child's folders, in the fixed folder order, each with its cards. */
export function boardFolders(folders: ChildBundle['folders'], boardCards: CardData[]): BoardFolder[] {
  return folders
    .map((f) => ({ id: f.id, name: f.name, cards: boardCards.filter((c) => c.folderId === f.id) }))
    .filter((f) => f.cards.length > 0);
}

export function pageCount(cardCount: number, grid: Grid): number {
  return Math.max(1, Math.ceil(cardCount / (grid.rows * grid.cols)));
}

/** One page of the grid: always rows x cols slots; `null` = an empty slot. */
export function pageSlots(cards: CardData[], grid: Grid, page: number): Array<CardData | null> {
  const size = grid.rows * grid.cols;
  const slice = cards.slice(page * size, page * size + size);
  return [...slice, ...Array<null>(size - slice.length).fill(null)];
}
