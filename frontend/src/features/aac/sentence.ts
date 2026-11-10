/**
 * The sentence strip (Proposal Module 2): tapped cards are added in order,
 * e.g. [I want] + [water]. Pure functions, used by useState in the board.
 *
 * The strip has a fixed number of slots so it never grows and pushes the
 * board around. When it is full, a tapped card is still spoken but not added.
 */
import type { CardData } from '../../services/childBundle';

export const STRIP_SLOTS = 6;

export interface StripItem {
  /** Unique per tap, so the same card can appear twice ("more, more"). */
  key: number;
  card: CardData;
}

let nextKey = 1;

export function addToStrip(strip: StripItem[], card: CardData): StripItem[] {
  if (strip.length >= STRIP_SLOTS) return strip;
  return [...strip, { key: nextKey++, card }];
}

export function removeLast(strip: StripItem[]): StripItem[] {
  return strip.slice(0, -1);
}

/** Remove one chip (its small x button). The chips after it move up one place. */
export function removeItem(strip: StripItem[], key: number): StripItem[] {
  return strip.filter((i) => i.key !== key);
}

/** The sentence as text: "I want water". Saved with the record and used by TTS. */
export function sentenceText(strip: StripItem[]): string {
  return strip.map((i) => i.card.label).join(' ');
}
