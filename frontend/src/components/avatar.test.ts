import { describe, expect, it } from 'vitest';
import { ANIMALS, animalFor, childAnimal, hasPhoto } from './avatarChoice';

describe('child avatar choice', () => {
  it('uses an enrolled photo (JPG / PNG / WebP)', () => {
    expect(hasPhoto('/media/uploads/1b2c.jpg')).toBe(true);
    expect(hasPhoto('/media/uploads/1b2c.png')).toBe(true);
    expect(hasPhoto('/media/uploads/1b2c.webp')).toBe(true);
  });

  it('treats the seeded placeholder and the generated letter circle as "no photo"', () => {
    expect(hasPhoto('/media/avatars/adam.svg')).toBe(false);
    expect(hasPhoto('/media/uploads/9f8e.svg')).toBe(false);
    expect(hasPhoto(null)).toBe(false);
    expect(hasPhoto('')).toBe(false);
  });

  it('always gives the same child the same animal', () => {
    expect(animalFor('cmwa6vk03003n3krw9jpsglan')).toBe(animalFor('cmwa6vk03003n3krw9jpsglan'));
    expect(ANIMALS).toContain(animalFor('anything'));
  });

  it('spreads children over the different animals', () => {
    const used = new Set(Array.from({ length: 40 }, (_, i) => animalFor(`student-${i}`)));
    expect(used.size).toBeGreaterThanOrEqual(6);
  });

  it('uses the animal stored with the child, whatever their id (same after a database reset)', () => {
    expect(childAnimal('id-before-reset', 'fox')).toBe('fox');
    expect(childAnimal('a-new-id-after-reset', 'fox')).toBe('fox');
  });

  it('falls back to the id only for older data without a stored animal', () => {
    expect(childAnimal('student-1', null)).toBe(animalFor('student-1'));
    expect(childAnimal('student-1', undefined)).toBe(animalFor('student-1'));
    expect(childAnimal('student-1', 'dragon')).toBe(animalFor('student-1'));
  });
});
