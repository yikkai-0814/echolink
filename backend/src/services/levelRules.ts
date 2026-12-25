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
