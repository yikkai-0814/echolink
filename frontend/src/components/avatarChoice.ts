/**
 * Which picture a child sees as "me" (pure, unit-tested in avatar.test.ts).
 *
 * - A real photo (JPG / PNG / WebP enrolled by the admin) is always used.
 * - Otherwise (no photo: the seeded placeholder or the generated letter
 *   circle, both SVG) the child gets an illustrated animal.
 * - The animal comes from the student's id, so it never changes: not when
 *   another child is enrolled, not on another tablet. A child learns to
 *   find "my fox" the same way they learn card positions.
 */
export const ANIMALS = ['cat', 'dog', 'bear', 'rabbit', 'fox', 'panda', 'owl', 'frog'] as const;
export type Animal = (typeof ANIMALS)[number];

/** Server-made placeholders are SVG; uploaded photos are never SVG (mediaStore.ts refuses SVG uploads). */
export function hasPhoto(avatarUrl: string | null | undefined): avatarUrl is string {
  return !!avatarUrl && !/\.svg(\?|$)/i.test(avatarUrl);
}

/** Stable animal for a student id (FNV-1a hash). */
export function animalFor(studentId: string): Animal {
  let h = 0x811c9dc5;
  for (let i = 0; i < studentId.length; i++) {
    h ^= studentId.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return ANIMALS[(h >>> 0) % ANIMALS.length];
}
