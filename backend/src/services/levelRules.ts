/**
 * Levels in Learn and Numbers. Each child has one level for each area, and
 * only a teacher changes it.
 */
export type Area = 'learn' | 'numbers';

/** Highest level that is BUILT. Nothing above it is suggested or accepted. */
export const MAX_LEVEL: Record<Area, number> = { learn: 2, numbers: 2 };
