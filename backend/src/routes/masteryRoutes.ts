/**
 * /api/mastery: teacher + admin only (enforced in routes/index.ts).
 * Suggestions are scoped to the caller's own students inside the service
 * (a suggestion id from another teacher's student gives 404).
 */
import { Router } from 'express';
import * as mastery from '../controllers/masteryController';

export const masteryRoutes = Router();

masteryRoutes.get('/suggestions', mastery.listPending);
masteryRoutes.post('/suggestions/:id/approve', mastery.approve);
masteryRoutes.post('/suggestions/:id/reject', mastery.reject);
