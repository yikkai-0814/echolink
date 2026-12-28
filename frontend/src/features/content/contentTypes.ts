/** Shapes returned by GET /api/content/library (the shared card library). */

export type Lang = 'en' | 'ms';
export type ClipKind = 'word' | 'prompt';

export interface LibraryCard {
  id: string;
  key: string;
  labelEn: string;
  labelMs: string | null;
  imageUrl: string;
  imageCredit: string | null;
  unitId: string | null;
  folderId: string | null;
  isCore: boolean;
  createdBy: { id: string; name: string } | null;
  /** On how many children's Talk boards it is. */
  boardCount: number;
  /** Only the card's maker or an admin may change or delete it, or change its recordings. */
  canEdit: boolean;
  audio: Record<Lang, Record<ClipKind, string | null>>;
}

export interface Library {
  /** Talk categories. `cardCount`: only an empty one can be deleted. */
  folders: Array<{ id: string; key: string; nameEn: string; nameMs: string; cardCount: number }>;
  units: Array<{ id: string; key: string; nameEn: string; nameMs: string }>;
  cards: LibraryCard[];
}
