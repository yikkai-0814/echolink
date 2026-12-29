/**
 * Builds the Express app (no listening here, so tests can use it directly
 * with supertest).
 *
 * Layers (Development View):
 *   routes/       URL -> middleware chain -> controller
 *   controllers/  validate input, call a service, send JSON
 *   services/     business rules (mastery, sync, progress, ...)
 *   db.ts         Prisma client = data layer
 *
 * In production (Render) one web service serves everything from one HTTPS
 * origin, so no CORS is needed:
 *   /api/*    the REST API
 *   /media/*  seeded pictures and audio (+ local uploads in development)
 *   /*        the built PWA (frontend/dist), when SERVE_FRONTEND=true
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import express, { type Response } from 'express';
import cors from 'cors';
import { config } from './config';
import { pictureUrl } from './services/builtInPictures';
import { serveDatabaseUpload } from './services/storage/databaseStorage';
import { apiRouter } from './routes';
import { errorHandler } from './middleware/errorHandler';

export interface AppOptions {
  /** Serve the built PWA too (production). Defaults to SERVE_FRONTEND. */
  serveFrontend?: boolean;
  frontendDist?: string;
}

export function createApp({ serveFrontend: withFrontend = config.serveFrontend, frontendDist = config.frontendDist }: AppOptions = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // Render terminates HTTPS in front of the app

  // In development the Vite dev server proxies /api, so CORS is only needed
  // when the frontend is opened from another origin (e.g. a LAN tablet).
  if (!withFrontend) app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  // Images and audio. Uploads have their own mount because tests keep them in
  // a separate folder; with STORAGE=cloudinary they live in Cloudinary instead.
  // Only files whose type was checked on upload (mediaStore.ts) end up there.
  app.use('/media/uploads', express.static(config.uploadsDir));
  app.get('/media/uploads/:file', serveDatabaseUpload); // kept in the database when Cloudinary refused them
  // An old built-in picture address gives the new picture (builtInPictures.ts).
  app.get('/media/images/:file', (req, res, next) => {
    const old = `/media/images/${req.params.file}`;
    const url = pictureUrl(old);
    if (url === old) return next();
    res.sendFile(url.slice('/media/'.length), { root: config.mediaDir });
  });
  app.use('/media', express.static(config.mediaDir, { fallthrough: false }));

  app.use('/api', apiRouter);

  if (withFrontend) serveFrontend(app, frontendDist);

  app.use(errorHandler);
  return app;
}

/**
 * The built PWA. Caching:
 * - assets/* have a content hash in their name: cache for a year
 * - index.html, sw.js, the manifest and everything else: always revalidate,
 *   so a new deploy reaches tablets (the service worker then applies it at a
 *   safe moment, see frontend/src/services/pwa.ts)
 * Any other GET that is not /api or /media is an app route (/child/talk ...):
 * send index.html and let the client router handle it.
 */
function serveFrontend(app: express.Express, dist: string) {
  const index = join(dist, 'index.html');
  if (!existsSync(index)) {
    throw new Error(`SERVE_FRONTEND=true but ${index} does not exist. Run the frontend build first.`);
  }
  const noCache = (res: Response) => res.setHeader('Cache-Control', 'no-cache');

  app.use(
    express.static(dist, {
      index: false,
      setHeaders(res, path) {
        if (/[\\/]assets[\\/]/.test(path)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        else noCache(res);
      },
    }),
  );
  // A script of an older version is gone: say so, never answer with a web page.
  app.use('/assets', (_req, res) => {
    noCache(res);
    res.status(404).end();
  });
  app.use((req, res, next) => {
    if ((req.method !== 'GET' && req.method !== 'HEAD') || req.path.startsWith('/api/') || req.path.startsWith('/media/')) return next();
    noCache(res);
    res.sendFile(index);
  });
}
