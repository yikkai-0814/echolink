import type { Request, Response } from 'express';
import * as studentService from '../services/studentService';
import { getProgress } from '../services/progressService';
import { boardCardSchema, levelSchema, progressQuerySchema, settingsPatchSchema, unitAssignmentSchema } from '../models/studentSchemas';

type IdReq = Request<{ id: string }>;

export async function list(req: Request, res: Response) {
  res.json(await studentService.listStudents(req.user!));
}

export async function getOne(req: IdReq, res: Response) {
  res.json(await studentService.getStudent(req.params.id));
}

/** PATCH /api/students/:id/settings: sensory settings (any subset of fields). */
export async function updateSettings(req: IdReq, res: Response) {
  res.json(await studentService.updateSettings(req.params.id, settingsPatchSchema.parse(req.body)));
}

/** PUT /api/students/:id/levels { area, level }: the teacher sets a level directly. */
export async function setLevel(req: IdReq, res: Response) {
  const { area, level } = levelSchema.parse(req.body);
  res.json(await studentService.setLevel(req.user!, req.params.id, area, level));
}

/** PUT /api/students/:id/units: the full list of assigned unit ids. */
export async function setUnits(req: IdReq, res: Response) {
  const { unitIds } = unitAssignmentSchema.parse(req.body);
  res.json(await studentService.setUnits(req.params.id, unitIds));
}

/** GET /api/students/:id/progress?days=7: Teacher Dashboard report. */
export async function progress(req: IdReq, res: Response) {
  const { days } = progressQuerySchema.parse(req.query);
  res.json(await getProgress(req.params.id, days));
}

export async function boardCards(req: IdReq, res: Response) {
  res.json(await studentService.listBoardCards(req.params.id));
}

/** POST /api/students/:id/board-cards { cardId }: teacher adds a card directly. */
export async function addBoardCard(req: IdReq, res: Response) {
  const { cardId } = boardCardSchema.parse(req.body);
  res.status(201).json(await studentService.addBoardCard(req.user!, req.params.id, cardId));
}

export async function removeBoardCard(req: Request<{ id: string; cardId: string }>, res: Response) {
  res.json(await studentService.removeBoardCard(req.params.id, req.params.cardId));
}
