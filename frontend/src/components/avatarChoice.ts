/**
 * Which picture a child sees as "me" (pure, unit-tested in avatar.test.ts).
 *
 * - A real photo (JPG / PNG / WebP enrolled by the admin) is always used.
 * - Otherwise (no photo: the seeded placeholder or the generated letter
 *   circle, both SVG) the child gets an illustrated animal.
 * - The animal is stored with the child on the server (avatarAnimal: from
 *   the seed data, or chosen once at enrolment), so it never changes: not
 *   when another child is enrolled, not on another tablet, not after a
 *   database reset. A child learns to find "my fox" the same way they learn
 *   card positions. Data from before that field existed (e.g. a bundle saved
 *   on a tablet) falls back to an animal derived from the id.
 */
export const ANIMALS = ['cat', 'dog', 'bear', 'rabbit', 'fox', 'panda', 'owl', 'frog'] as const;
export type Animal = (typeof ANIMALS)[number];

/** Server-made placeholders are SVG; uploaded photos are never SVG (mediaStore.ts refuses SVG uploads). */
export function hasPhoto(avatarUrl: string | null | undefined): avatarUrl is string {
  return !!avatarUrl && !/\.svg(\?|$)/i.test(avatarUrl);
}

/** The child's stored animal, or (older data without one) the one derived from their id. */
export function childAnimal(studentId: string, stored: string | null | undefined): Animal {
  return (ANIMALS as readonly string[]).includes(stored ?? '') ? (stored as Animal) : animalFor(studentId);
}

/** Fallback only: an animal derived from a student id (FNV-1a hash). */
export function animalFor(studentId: string): Animal {
  let h = 0x811c9dc5;
  for (let i = 0; i < studentId.length; i++) {
    h ^= studentId.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return ANIMALS[(h >>> 0) % ANIMALS.length];
}
