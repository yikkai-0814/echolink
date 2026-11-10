/**
 * Central configuration, read once from environment variables (backend/.env).
 */
import 'dotenv/config';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const backendRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

export const config = {
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? 'change-me-echolink-dev-secret',
  /** Scripted question order for the Section 5 demo (see prisma/seed-data/demoScript.json). */
  demoMode: (process.env.DEMO_MODE ?? 'true') === 'true',
  /**
   * Child tokens last 30 days so the tablet keeps working offline between
   * syncs. Staff tokens are short-lived because they unlock student data.
   */
  childTokenTtl: '30d',
  staffTokenTtl: '8h',
  mediaDir: join(backendRoot, 'media'),
  /** Content Builder uploads. Tests point this at a throwaway folder (UPLOADS_DIR). */
  uploadsDir: process.env.UPLOADS_DIR ? join(backendRoot, process.env.UPLOADS_DIR) : join(backendRoot, 'media', 'uploads'),
} as const;
