import { describe, expect, it } from 'vitest';
import { ANIMALS, isAnimal, pickAnimal } from '../src/services/avatarAnimals';
import { ANIMALS as FRONTEND_ANIMALS } from '../../frontend/src/components/avatarChoice';

describe('pickAnimal', () => {
  it('picks the animal fewest children have, first in list order on a tie', () => {
    expect(pickAnimal([])).toBe('cat');
    expect(pickAnimal(['cat', 'dog'])).toBe('bear');
    expect(pickAnimal([...ANIMALS, 'cat'])).toBe('dog');
    expect(pickAnimal([null, 'unknown'])).toBe('cat');
  });

  it('knows the same animals as the frontend', () => {
    expect([...ANIMALS]).toEqual([...FRONTEND_ANIMALS]);
    expect(isAnimal('fox')).toBe(true);
    expect(isAnimal('dragon')).toBe(false);
  });
});
