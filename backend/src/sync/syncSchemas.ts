/**
 * Shape of the records a tablet uploads to POST /api/sync.
 *
 * Every record carries an `id` generated on the tablet (UUID). Uploading the
 * same record again simply overwrites the same row, so retries after a lost
 * connection never create duplicates (idempotent sync).
 */
import { z } from 'zod';
import { MAX_LEVEL } from '../services/levelRules';

const isoDate = z.string().datetime({ offset: true });

/**
 * `area` and `level` are optional: a tablet may still hold sessions saved
 * offline by an app version from before levels existed. They are stored as
 * Learn sessions without a level.
 */
const sessionFields = {
  activityId: z.string().min(1).max(64),
  startedAt: isoDate,
  endedAt: isoDate.nullable().optional(),
  questionCount: z.number().int().min(1).max(50),
  scriptedPlanId: z.string().nullable().optional(),
};
export const sessionPayload = z.preprocess(
  (p) => (p && typeof p === 'object' && !('area' in p) ? { ...p, area: 'learn' } : p),
  z.discriminatedUnion('area', [
    z.object({
      ...sessionFields,
      area: z.literal('learn'),
      unitId: z.string().min(1),
      level: z.number().int().min(1).max(MAX_LEVEL.learn).nullable().optional(),
    }),
    /** Numbers has no unit. */
    z.object({
      ...sessionFields,
      area: z.literal('numbers'),
      unitId: z.null().optional(),
      level: z.number().int().min(1).max(MAX_LEVEL.numbers),
    }),
  ]),
);

export const attemptPayload = z.object({
  sessionId: z.string().min(1),
  targetCardId: z.string().min(1),
  firstSelectedCardId: z.string().min(1),
  wrongTaps: z.number().int().min(0).max(2),
  responseMs: z.number().int().min(0).max(10 * 60 * 1000),
  createdAt: isoDate,
});

/** One sentence spoken from the AAC sentence strip, e.g. [I want] + [water]. */
export const aacPayload = z.object({
  cardIds: z.array(z.string().min(1)).min(1).max(12),
  sentenceText: z.string().min(1).max(500),
  language: z.enum(['en', 'ms']),
  createdAt: isoDate,
});

export const syncRecord = z.discriminatedUnion('type', [
  z.object({ id: z.string().min(8).max(64), type: z.literal('session'), payload: sessionPayload }),
  z.object({ id: z.string().min(8).max(64), type: z.literal('attempt'), payload: attemptPayload }),
  z.object({ id: z.string().min(8).max(64), type: z.literal('aac'), payload: aacPayload }),
]);

export const syncBody = z.object({
  records: z.array(syncRecord).max(500),
});

export type SyncRecord = z.infer<typeof syncRecord>;
