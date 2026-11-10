import { describe, expect, it } from 'vitest';
import { splitPrompt } from './promptHighlight';
import pictureMatching from './activities/pictureMatching';
import type { CardData } from '../../services/childBundle';

describe('prompt highlight', () => {
  it('splits the prompt around the target word (English and Bahasa Melayu)', () => {
    expect(splitPrompt('Find the papaya', 'papaya')).toEqual(['Find the ', 'papaya', '']);
    expect(splitPrompt('Cari epal', 'epal')).toEqual(['Cari ', 'epal', '']);
  });

  it('works for multi-word labels and ignores letter case', () => {
    expect(splitPrompt('Find the Orange juice', 'orange juice')).toEqual(['Find the ', 'Orange juice', '']);
  });

  it('picks the last match, so a word inside "Find the" is never highlighted', () => {
    expect(splitPrompt('Find the the', 'the')).toEqual(['Find the ', 'the', '']);
  });

  it('shows plain text when there is no word or it is not in the prompt', () => {
    expect(splitPrompt('Find the apple', undefined)).toBeNull();
    expect(splitPrompt('Find the apple', '')).toBeNull();
    expect(splitPrompt('Find the apple', 'pear')).toBeNull();
  });

  it('picture matching names its target as the word to highlight', () => {
    const papaya = { id: 'p', key: 'papaya', label: 'papaya', promptText: 'Find the papaya' } as CardData;
    const q = { target: papaya, choices: [papaya] };
    expect(splitPrompt(pictureMatching.promptFor(q).text, pictureMatching.promptWord?.(q))).toEqual(['Find the ', 'papaya', '']);
  });
});
