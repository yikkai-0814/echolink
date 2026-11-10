/**
 * AAC Engine logic: grid sizes, folders, fixed card positions, sentence strip.
 */
import { describe, expect, it } from 'vitest';
import type { CardData } from '../../services/childBundle';
import { boardFolders, pageCount, pageSlots, parseGrid } from './boardLayout';
import { STRIP_SLOTS, addToStrip, removeItem, removeLast, sentenceText, type StripItem } from './sentence';

const card = (key: string, folderId: string | null = 'food', label = key): CardData => ({
  id: `id-${key}`,
  key,
  label,
  imageUrl: `/media/images/${key}.png`,
  folderId,
  isCore: false,
  coreOrder: null,
  wordAudioUrl: null,
  promptAudioUrl: null,
  promptText: '',
});

const folders = [
  { id: 'food', key: 'food-drinks', name: 'Food & Drinks' },
  { id: 'school', key: 'school', name: 'School Activities' },
  { id: 'emotions', key: 'emotions', name: 'Emotions' },
];

describe('board grid', () => {
  it('reads the grid size from the profile (rows x columns)', () => {
    expect(parseGrid('2x2')).toEqual({ rows: 2, cols: 2 });
    expect(parseGrid('2x3')).toEqual({ rows: 2, cols: 3 });
    expect(parseGrid('3x3')).toEqual({ rows: 3, cols: 3 });
  });

  it('always fills a page to the full grid, so its shape never changes', () => {
    const slots = pageSlots([card('water'), card('milk')], parseGrid('2x3'), 0);
    expect(slots).toHaveLength(6);
    expect(slots.map((c) => c?.key ?? null)).toEqual(['water', 'milk', null, null, null, null]);
  });

  it('pages a folder that has more cards than the grid', () => {
    const cards = ['a', 'b', 'c', 'd', 'e'].map((k) => card(k));
    const grid = parseGrid('2x2');
    expect(pageCount(cards.length, grid)).toBe(2);
    expect(pageSlots(cards, grid, 1).map((c) => c?.key ?? null)).toEqual(['e', null, null, null]);
  });

  it('a newly unlocked card is added after the others: no existing card moves', () => {
    const grid = parseGrid('2x2');
    const before = pageSlots([card('water'), card('milk')], grid, 0);
    const after = pageSlots([card('water'), card('milk'), card('apple')], grid, 0);
    expect(after.slice(0, 2)).toEqual(before.slice(0, 2));
    expect(after[2]?.key).toBe('apple');
  });
});

describe('board folders', () => {
  it('shows only folders that contain the child’s cards, in the fixed folder order', () => {
    const result = boardFolders(folders, [card('happy', 'emotions'), card('water', 'food')]);
    expect(result.map((f) => f.name)).toEqual(['Food & Drinks', 'Emotions']);
    expect(result[0].cards.map((c) => c.key)).toEqual(['water']);
  });

  it('has no folders when nothing is unlocked yet', () => {
    expect(boardFolders(folders, [])).toEqual([]);
  });
});

describe('sentence strip', () => {
  const iWant = { ...card('core-i-want', null, 'I want'), isCore: true };

  it('adds tapped cards in order and builds the sentence text', () => {
    let strip: StripItem[] = [];
    strip = addToStrip(strip, iWant);
    strip = addToStrip(strip, card('water'));
    expect(sentenceText(strip)).toBe('I want water');
  });

  it('allows the same card twice ("more more")', () => {
    const more = card('core-more', null, 'More');
    const strip = addToStrip(addToStrip([], more), more);
    expect(strip).toHaveLength(2);
    expect(strip[0].key).not.toBe(strip[1].key);
  });

  it(`stops adding at ${STRIP_SLOTS} cards, so the strip never grows`, () => {
    let strip: StripItem[] = [];
    for (let i = 0; i < STRIP_SLOTS + 3; i++) strip = addToStrip(strip, card(`c${i}`));
    expect(strip).toHaveLength(STRIP_SLOTS);
  });

  it('removes the last card', () => {
    const strip = removeLast(addToStrip(addToStrip([], iWant), card('water')));
    expect(sentenceText(strip)).toBe('I want');
    expect(removeLast([])).toEqual([]);
  });

  it('removes one chosen chip (its x button), even when the same card is there twice', () => {
    let strip = addToStrip(addToStrip(addToStrip([], iWant), card('more')), card('more'));
    strip = removeItem(strip, strip[1].key);
    expect(sentenceText(strip)).toBe('I want more');
    expect(strip).toHaveLength(2);
    expect(removeItem(strip, -1)).toEqual(strip); // unknown key: nothing changes
  });
});
