/**
 * /api/levels: teacher + admin only (enforced in routes/index.ts).
 * Suggestions are scoped to the caller's own students inside the service.
 * Setting a level directly is PUT /api/students/:id/levels.
 */
import { Router } from 'express';
import * as levels from '../controllers/levelController';

export const levelRoutes = Router();

levelRoutes.get('/suggestions', levels.listPending);
levelRoutes.post('/suggestions/:id/approve', levels.approve);
levelRoutes.post('/suggestions/:id/reject', levels.reject);
