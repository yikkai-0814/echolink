import type { Request, Response } from 'express';
import * as studentService from '../services/studentService';

export async function list(req: Request, res: Response) {
  res.json(await studentService.listStudents(req.user!));
}

export async function getOne(req: Request<{ id: string }>, res: Response) {
  res.json(await studentService.getStudent(req.params.id));
}
