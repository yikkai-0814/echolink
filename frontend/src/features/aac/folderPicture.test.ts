import { describe, expect, it } from 'vitest';
import type { CardData } from '../../services/childBundle';
import { folderPicture } from './folderPicture';

const card = (id: string) => ({ id, imageUrl: `/media/uploads/${id}.jpg` }) as CardData;

describe('folder pictures', () => {
  it('food shows bread and play shows a ball, whatever is inside', () => {
    expect(folderPicture('food-drinks', [card('a')])).toMatch(/svg/);
    expect(folderPicture('play', [card('a')])).toMatch(/svg/);
    expect(folderPicture('play', [card('a')])).not.toBe(folderPicture('food-drinks', [card('a')]));
  });

  it('any other folder shows its first card, and keeps it when cards are added', () => {
    expect(folderPicture('school', [card('book')])).toBe('/media/uploads/book.jpg');
    expect(folderPicture('school', [card('book'), card('pen')])).toBe('/media/uploads/book.jpg');
  });
});
