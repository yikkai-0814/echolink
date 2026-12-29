/**
 * Request body schemas for authentication. Every request body in the API is
 * validated with zod before it reaches a service.
 */
import { z } from 'zod';

export const staffLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

/** A staff member changing their own password. */
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(12, 'Use at least 12 characters').max(72),
});

export const childLoginSchema = z.object({
  studentId: z.string().min(1),
});
