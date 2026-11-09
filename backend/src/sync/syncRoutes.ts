/**
 * POST /api/sync: CHILD only (enforced in routes/index.ts).
 * Accepts a batch of queued records from the tablet and reports which were
 * stored (`accepted`) and which must stay queued (`rejected`).
 */
import { Router, type Request, type Response } from 'express';
import { syncBody } from './syncSchemas';
import { ingestRecords } from './syncService';

export const syncRoutes = Router();

syncRoutes.post('/', async (req: Request, res: Response) => {
  const { records } = syncBody.parse(req.body);
  res.json(await ingestRecords(req.user!.id, records));
});
