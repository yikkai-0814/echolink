/**
 * /api/admin: admin only (enforced in routes/index.ts).
 */
import { Router } from 'express';
import * as admin from '../controllers/adminController';

export const adminRoutes = Router();

adminRoutes.get('/teachers', admin.listTeachers);
