/**
 * /api/me: CHILD only (enforced in routes/index.ts).
 * There is no :id anywhere here: a child can only ever read their own data,
 * because the student id comes from the verified token.
 */
import { Router } from 'express';
import * as me from '../controllers/meController';

export const meRoutes = Router();

meRoutes.get('/bundle', me.bundle);
