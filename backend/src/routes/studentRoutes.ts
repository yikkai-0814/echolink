/**
 * /api/students: teacher + admin only (enforced in routes/index.ts).
 * Every route with :id also passes through ownsStudent, so a teacher can
 * only read or change their OWN students (another teacher's student = 404).
 */
import { Router } from 'express';
import * as students from '../controllers/studentController';
import { ownsStudent } from '../middleware/ownsStudent';

export const studentRoutes = Router();

studentRoutes.get('/', students.list);
studentRoutes.get('/:id', ownsStudent, students.getOne);
studentRoutes.patch('/:id/settings', ownsStudent, students.updateSettings);
studentRoutes.put('/:id/levels', ownsStudent, students.setLevel);
studentRoutes.put('/:id/units', ownsStudent, students.setUnits);
studentRoutes.get('/:id/progress', ownsStudent, students.progress);
studentRoutes.get('/:id/board-cards', ownsStudent, students.boardCards);
studentRoutes.post('/:id/board-cards', ownsStudent, students.addBoardCard);
studentRoutes.delete('/:id/board-cards/:cardId', ownsStudent, students.removeBoardCard);
