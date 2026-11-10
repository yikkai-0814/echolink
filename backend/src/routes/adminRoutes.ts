/**
 * /api/admin: admin only (enforced in routes/index.ts).
 * The student list for admins is GET /api/students (an admin sees all).
 */
import { Router } from 'express';
import * as admin from '../controllers/adminController';
import { upload } from '../middleware/upload';

export const adminRoutes = Router();

adminRoutes.get('/teachers', admin.listTeachers);
adminRoutes.post('/teachers', admin.createTeacher);
adminRoutes.patch('/teachers/:id', admin.updateTeacher);
adminRoutes.post('/students', upload.single('photo'), admin.createStudent);
adminRoutes.patch('/students/:id', admin.updateStudent);
