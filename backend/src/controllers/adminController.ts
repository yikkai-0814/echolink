import type { Request, Response } from 'express';
import * as adminService from '../services/adminService';
import { createStudentSchema, createTeacherSchema, updateStudentSchema, updateTeacherSchema } from '../models/adminSchemas';

type IdReq = Request<{ id: string }>;

export async function listTeachers(_req: Request, res: Response) {
  res.json(await adminService.listTeachers());
}

/** POST /api/admin/teachers { name, email, password } */
export async function createTeacher(req: Request, res: Response) {
  res.status(201).json(await adminService.createTeacher(createTeacherSchema.parse(req.body)));
}

/** PATCH /api/admin/teachers/:id { name?, active?, password? } */
export async function updateTeacher(req: IdReq, res: Response) {
  res.json(await adminService.updateTeacher(req.params.id, updateTeacherSchema.parse(req.body)));
}

/** POST /api/admin/students (multipart: name, teacherId?, avatarAnimal?, photo?) */
export async function createStudent(req: Request, res: Response) {
  res.status(201).json(await adminService.createStudent(createStudentSchema.parse(req.body ?? {}), req.file));
}

/** PATCH /api/admin/students/:id { name?, teacherId?, active? } */
export async function updateStudent(req: IdReq, res: Response) {
  res.json(await adminService.updateStudent(req.params.id, updateStudentSchema.parse(req.body)));
}
