/**
 * Request schemas for the Content Builder (Proposal Module 6).
 * Card uploads are multipart forms, so their text fields arrive as strings.
 */
import { z } from 'zod';

const name = z.string().trim().min(1).max(40);
/** Empty form fields arrive as "" and mean "not set". */
const optional = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((v) => (v === '' || v === undefined ? undefined : v), schema.optional());

export const createUnitSchema = z.object({
  nameEn: name,
  nameMs: optional(name),
});

export const createCardSchema = z.object({
  labelEn: name,
  labelMs: optional(name),
  /** Practise it in this unit (Learn). Missing = a board-only card, e.g. the child's own water bottle. */
  unitId: optional(z.string().min(1)),
  /** Board folder it shows in once it is on a child's board. Required so it can be shown at all. */
  folderId: z.string().min(1),
  /** Language of the recordings sent with the card. */
  language: z.enum(['en', 'ms']).default('en'),
});

/** Edit a card: the same fields as a new one, all sent together (the picture is optional). */
export const updateCardSchema = createCardSchema.omit({ language: true });

/** A Talk category (board folder), e.g. Numbers. */
export const createFolderSchema = z.object({
  nameEn: name,
  nameMs: optional(name),
});

export const cardAudioSchema = z.object({
  kind: z.enum(['word', 'prompt']),
  language: z.enum(['en', 'ms']),
});

export type CreateCard = z.infer<typeof createCardSchema>;
export type UpdateCard = z.infer<typeof updateCardSchema>;
