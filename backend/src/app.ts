/**
 * Builds the Express app (no listening here, so tests can use it directly
 * with supertest).
 *
 * Layers (Development View):
 *   routes/       URL -> middleware chain -> controller
 *   controllers/  validate input, call a service, send JSON
 *   services/     business rules (mastery, sync, progress, ...)
 *   db.ts         Prisma client = data layer
 */
import express from 'express';
import cors from 'cors';
import { config } from './config';
import { apiRouter } from './routes';
import { errorHandler } from './middleware/errorHandler';

export function createApp() {
  const app = express();

  // In development the Vite dev server proxies /api, so CORS is only needed
  // when the frontend is opened from another origin (e.g. a LAN tablet).
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  // Images and audio (card pictures, voice packs, teacher uploads).
  app.use('/media', express.static(config.mediaDir, { fallthrough: false }));

  app.use('/api', apiRouter);
  app.use(errorHandler);
  return app;
}
