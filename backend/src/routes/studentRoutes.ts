/**
 * /api/students: teacher + admin only (enforced in routes/index.ts).
 * Every route with :id also passes through ownsStudent.
 */
import { Router } from 'express';
import * as students from '../controllers/studentController';
import { ownsStudent } from '../middleware/ownsStudent';

export const studentRoutes = Router();

studentRoutes.get('/', students.list);
studentRoutes.get('/:id', ownsStudent, students.getOne);
