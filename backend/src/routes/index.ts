/**
 * THE ACCESS-CONTROL MAP of the API (Security & Privacy evidence).
 *
 * Every protected route group passes through the same chain:
 *   authenticate  -> who are you?             (401 if not logged in)
 *   requireRole   -> is your role allowed?    (403, e.g. child on /admin)
 *   ownsStudent   -> is this your student?    (404, applied per :id route)
 *
 * | Path prefix   | Roles allowed     |
 * |---------------|-------------------|
 * | /health       | public            |
 * | /auth         | public (+ /me, and /password for staff) |
 * | /me           | CHILD (own data)  |
 * | /sync         | CHILD (own data)  |
 * | /students     | TEACHER, ADMIN    |
 * | /mastery      | TEACHER, ADMIN    |
 * | /levels       | TEACHER, ADMIN    |
 * | /content      | TEACHER, ADMIN    |
 * | /admin        | ADMIN             |
 */
import { Router } from 'express';
import { authenticate } from '../middleware/authenticate';
import { requireRole } from '../middleware/requireRole';
import { HttpError } from '../middleware/errorHandler';
import { authRoutes } from './authRoutes';
import { meRoutes } from './meRoutes';
import { studentRoutes } from './studentRoutes';
import { adminRoutes } from './adminRoutes';
import { masteryRoutes } from './masteryRoutes';
import { levelRoutes } from './levelRoutes';
import { contentRoutes } from './contentRoutes';
import { syncRoutes } from '../sync/syncRoutes';
import { prisma } from '../db';

export const apiRouter = Router();

/**
 * Health check for the host (Render): the API is up AND the database
 * answers. 503 when the database can't be reached, so a broken deploy is not
 * put live. Public, and says nothing about the data.
 */
apiRouter.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ ok: true, database: 'up' });
  } catch {
    res.status(503).json({ ok: false, database: 'down' });
  }
});

apiRouter.use('/auth', authRoutes);
apiRouter.use('/me', authenticate, requireRole('CHILD'), meRoutes);
apiRouter.use('/sync', authenticate, requireRole('CHILD'), syncRoutes);
apiRouter.use('/students', authenticate, requireRole('TEACHER', 'ADMIN'), studentRoutes);
apiRouter.use('/mastery', authenticate, requireRole('TEACHER', 'ADMIN'), masteryRoutes);
apiRouter.use('/levels', authenticate, requireRole('TEACHER', 'ADMIN'), levelRoutes);
apiRouter.use('/content', authenticate, requireRole('TEACHER', 'ADMIN'), contentRoutes);
apiRouter.use('/admin', authenticate, requireRole('ADMIN'), adminRoutes);

apiRouter.use((_req, _res) => {
  throw new HttpError(404, 'Not found');
});
