/**
 * Central configuration, read once from environment variables (backend/.env
 * locally, the Render dashboard in production). Every variable is documented
 * in backend/.env.example.
 */
import 'dotenv/config';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * backend/: src/config.ts in development (tsx) and dist/server.mjs in
 * production (esbuild bundle) are both one level below it.
 */
export const backendRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

const DEV_JWT_SECRET = 'change-me-echolink-dev-secret';
const env = process.env;

export const config = {
  port: Number(env.PORT ?? 4000),
  isProduction: env.NODE_ENV === 'production',
  jwtSecret: env.JWT_SECRET ?? DEV_JWT_SECRET,
  /** Scripted question order for the Section 5 demo (see prisma/seed-data/demoScript.json). */
  demoMode: (env.DEMO_MODE ?? 'true') === 'true',
  /**
   * Child tokens last 30 days so the tablet keeps working offline between
   * syncs. Staff tokens are short-lived because they unlock student data.
   */
  childTokenTtl: '30d',
  staffTokenTtl: '8h',
  mediaDir: join(backendRoot, 'media'),
  /** Local uploads (STORAGE=local). Tests point this at a throwaway folder (UPLOADS_DIR). */
  uploadsDir: env.UPLOADS_DIR ? join(backendRoot, env.UPLOADS_DIR) : join(backendRoot, 'media', 'uploads'),

  // ---- deployment (Render): one web service serves the API and the built app
  /** true = Express also serves frontend/dist (the PWA), so there is one origin. */
  serveFrontend: env.SERVE_FRONTEND === 'true',
  frontendDist: join(backendRoot, '..', 'frontend', 'dist'),
  /** true = load the demo data on start-up when the database is empty (first deploy). */
  autoSeed: env.AUTO_SEED === 'true',

  // ---- where teacher uploads go (services/storage/)
  storage: (env.STORAGE ?? 'local') as 'local' | 'cloudinary',
  cloudinary: {
    cloudName: env.CLOUDINARY_CLOUD_NAME ?? '',
    apiKey: env.CLOUDINARY_API_KEY ?? '',
    apiSecret: env.CLOUDINARY_API_SECRET ?? '',
    /** Uploads are stored as <folder>/<uuid> in the Cloudinary account. */
    folder: env.CLOUDINARY_FOLDER ?? 'echolink',
  },
} as const;

/**
 * Settings that must be right before a production server starts. Returns the
 * problems (empty = fine); server.ts refuses to start when there are any.
 */
export function productionProblems(c = config): string[] {
  if (!c.isProduction) return [];
  const problems: string[] = [];
  if (c.jwtSecret === DEV_JWT_SECRET || c.jwtSecret.length < 32) problems.push('JWT_SECRET must be set to a long random value');
  if (!env.DATABASE_URL) problems.push('DATABASE_URL is not set');
  if (c.storage === 'cloudinary' && !(c.cloudinary.cloudName && c.cloudinary.apiKey && c.cloudinary.apiSecret)) {
    problems.push('STORAGE=cloudinary needs CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET');
  }
  if (c.storage !== 'local' && c.storage !== 'cloudinary') problems.push(`STORAGE must be "local" or "cloudinary", not "${c.storage}"`);
  return problems;
}
