import type { Request, Response } from 'express';
import { getChildBundle } from '../services/bundleService';

/** GET /api/me/bundle: always the logged-in child's own data (id from the token). */
export async function bundle(req: Request, res: Response) {
  res.json(await getChildBundle(req.user!.id));
}
