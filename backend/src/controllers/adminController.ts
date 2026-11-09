import type { Request, Response } from 'express';
import * as adminService from '../services/adminService';

export async function listTeachers(_req: Request, res: Response) {
  res.json(await adminService.listTeachers());
}
