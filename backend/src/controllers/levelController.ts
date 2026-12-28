import type { Request, Response } from 'express';
import * as levelService from '../services/levelService';

/** GET /api/levels/suggestions: children ready for the next level (own students only). */
export async function listPending(req: Request, res: Response) {
  res.json(await levelService.listPendingLevels(req.user!));
}

/** POST /api/levels/suggestions/:id/approve ("Move up") */
export async function approve(req: Request<{ id: string }>, res: Response) {
  res.json(await levelService.approveLevel(req.user!, req.params.id));
}

/** POST /api/levels/suggestions/:id/reject ("Not yet") */
export async function reject(req: Request<{ id: string }>, res: Response) {
  res.json(await levelService.rejectLevel(req.user!, req.params.id));
}
