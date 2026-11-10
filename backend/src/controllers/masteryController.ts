import type { Request, Response } from 'express';
import * as masteryService from '../services/masteryService';

/** GET /api/mastery/suggestions: the approval queue (own students only). */
export async function listPending(req: Request, res: Response) {
  res.json(await masteryService.listPendingSuggestions(req.user!));
}

/** POST /api/mastery/suggestions/:id/approve */
export async function approve(req: Request<{ id: string }>, res: Response) {
  res.json(await masteryService.approveSuggestion(req.user!, req.params.id));
}

/** POST /api/mastery/suggestions/:id/reject ("Not yet") */
export async function reject(req: Request<{ id: string }>, res: Response) {
  res.json(await masteryService.rejectSuggestion(req.user!, req.params.id));
}
