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
  /** Only the card's maker or an admin may change its recordings. */
  canEditAudio: boolean;
  audio: Record<Lang, Record<ClipKind, string | null>>;
}

export interface Library {
  folders: Array<{ id: string; key: string; nameEn: string; nameMs: string }>;
  units: Array<{ id: string; key: string; nameEn: string; nameMs: string }>;
  cards: LibraryCard[];
}
