/**
 * The illustrated animal a child without a photo sees as "me".
 *
 * It is stored on the child's account (User.avatarAnimal), so it never
 * changes: not when another child is enrolled, not after a database reset
 * (the seed data names each demo child's animal), not on another tablet.
 * A child learns to find "my fox" the same way they learn card positions.
 *
 * Same list and order as frontend/src/components/avatarChoice.ts.
 */
export const ANIMALS = ['cat', 'dog', 'bear', 'rabbit', 'fox', 'panda', 'owl', 'frog'] as const;
export type Animal = (typeof ANIMALS)[number];

export function isAnimal(value: unknown): value is Animal {
  return typeof value === 'string' && (ANIMALS as readonly string[]).includes(value);
}

/**
 * For a newly enrolled child: the animal fewest children already have
 * (first in list order on a tie), so children in a class look different.
 */
export function pickAnimal(taken: Array<string | null>): Animal {
  const count = new Map<string, number>(ANIMALS.map((a) => [a, 0]));
  for (const a of taken) if (a && count.has(a)) count.set(a, count.get(a)! + 1);
  return ANIMALS.reduce((best, a) => (count.get(a)! < count.get(best)! ? a : best), ANIMALS[0]);
}
