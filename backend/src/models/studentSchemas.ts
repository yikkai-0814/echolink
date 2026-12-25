/**
 * Request schemas for the teacher's student tools (Proposal Module 5:
 * Student Profile & Sensory Settings).
 */
import { z } from 'zod';
import { MAX_LEVEL } from '../services/levelRules';

/** Fraction 0..1 rounded to 2 decimals (sliders send e.g. 0.30000000000000004). */
const fraction = z.number().min(0).max(1).transform((n) => Math.round(n * 100) / 100);

/**
 * Every field is optional (PATCH). The cross-field rule "volume may not be
 * above the maximum" is checked in the service after merging with the
 * stored profile, so changing only one of the two is still validated.
 */
export const settingsPatchSchema = z
  .object({
    volume: fraction,
    maxVolume: fraction,
    animationsOn: z.boolean(),
    /** 0 = automatic: follows the child's Learn level. */
    matchingChoices: z.union([z.literal(0), z.literal(2), z.literal(3), z.literal(4)]),
    /** When the word shows in Learn (labelsOn is for the Talk board). */
    showWord: z.enum(['after', 'always', 'never']),
    boardGrid: z.enum(['2x2', '2x3', '3x3']),
    labelsOn: z.boolean(),
    /** Calm hills and clouds on the child home screen (phase g). */
    backgroundPictures: z.boolean(),
    language: z.enum(['en', 'ms']),
    /** Below 50% a "mastered" card would be mostly guessed, so that is the floor. */
    masteryThreshold: z.number().min(0.5).max(1).transform((n) => Math.round(n * 100) / 100),
  })
  .partial()
  .strict();

export type SettingsPatch = z.infer<typeof settingsPatchSchema>;

/** PUT /api/students/:id/levels: only levels that are built. */
export const levelSchema = z.discriminatedUnion('area', [
  z.object({ area: z.literal('learn'), level: z.number().int().min(1).max(MAX_LEVEL.learn) }),
  z.object({ area: z.literal('numbers'), level: z.number().int().min(1).max(MAX_LEVEL.numbers) }),
]);

export const unitAssignmentSchema = z.object({
  unitIds: z.array(z.string().min(1)).max(50),
});

export const boardCardSchema = z.object({
  cardId: z.string().min(1),
});

/** ?days=7 | 30 | ... (missing = all time) */
export const progressQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(365).optional(),
});
