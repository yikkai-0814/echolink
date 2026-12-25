/**
 * Levels in Learn and Numbers. Each child has one level for each area, and
 * only a teacher changes it.
 */
export type Area = 'learn' | 'numbers';

/** Highest level that is BUILT. Nothing above it is suggested or accepted. */
export const MAX_LEVEL: Record<Area, number> = { learn: 2, numbers: 2 };

/**
 * Word mastery uses answers from this Learn level up. At level 1 the two
 * pictures are so different that a right answer does not show the child knows
 * the word. Those answers are saved, reported, and count for the level itself.
 * Sessions with no level (from before levels existed) count as before.
 */
export const MASTERY_FROM_LEVEL = 2;

/** Numbers levels 1 and 2 ask for 1 to 5. An answer is stored as "number:3" where Learn stores a card id. */
export const isNumberAnswer = (id: string) => /^number:[1-5]$/.test(id);
