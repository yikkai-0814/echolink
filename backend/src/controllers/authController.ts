/**
 * Controllers are thin: validate input, call a service, send JSON.
 */
import type { Request, Response } from 'express';
import { childLoginSchema, staffLoginSchema } from '../models/authSchemas';
import * as authService from '../services/authService';

export async function avatars(_req: Request, res: Response) {
  res.json(await authService.listAvatars());
}

export async function childLogin(req: Request, res: Response) {
  const { studentId } = childLoginSchema.parse(req.body);
  res.json(await authService.loginChild(studentId));
}

export async function staffLogin(req: Request, res: Response) {
  const { email, password } = staffLoginSchema.parse(req.body);
  res.json(await authService.loginStaff(email, password));
}

export function me(req: Request, res: Response) {
  res.json(req.user);
}
