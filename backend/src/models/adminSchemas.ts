/**
 * Request schemas for user management (Proposal Module 4, admin only).
 */
import { z } from 'zod';

const personName = z.string().trim().min(1).max(60);
/** Staff passwords: at least 8 characters (bcrypt-hashed, never stored as text). */
const password = z.string().min(8, 'Use at least 8 characters').max(72);

export const createTeacherSchema = z.object({
  name: personName,
  email: z.string().trim().toLowerCase().email(),
  password,
});

export const updateTeacherSchema = z
  .object({ name: personName, active: z.boolean(), password })
  .partial()
  .strict();

/** Multipart form (a photo may come with it), so values arrive as strings. */
export const createStudentSchema = z.object({
  name: personName,
  teacherId: z.preprocess((v) => (v === '' ? undefined : v), z.string().min(1).optional()),
});

export const updateStudentSchema = z
  .object({
    name: personName,
    /** null = not assigned to any teacher */
    teacherId: z.string().min(1).nullable(),
    active: z.boolean(),
  })
  .partial()
  .strict();
