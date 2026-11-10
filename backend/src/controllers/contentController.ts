import type { Request, Response } from 'express';
import * as content from '../services/contentService';
import { cardAudioSchema, createCardSchema, createUnitSchema } from '../models/contentSchemas';

type UploadedFiles = Record<string, Express.Multer.File[] | undefined>;

/** GET /api/content/library */
export async function library(req: Request, res: Response) {
  res.json(await content.getLibrary(req.user!));
}

/** POST /api/content/units { nameEn, nameMs? } */
export async function createUnit(req: Request, res: Response) {
  res.status(201).json(await content.createUnit(createUnitSchema.parse(req.body)));
}

/** POST /api/content/cards (multipart: image, wordAudio?, promptAudio? + text fields) */
export async function createCard(req: Request, res: Response) {
  const files = (req.files ?? {}) as UploadedFiles;
  const card = await content.createCard(req.user!, createCardSchema.parse(req.body ?? {}), {
    image: files.image?.[0],
    wordAudio: files.wordAudio?.[0],
    promptAudio: files.promptAudio?.[0],
  });
  res.status(201).json(card);
}

/** PUT /api/content/cards/:id/audio (multipart: audio + kind, language) */
export async function setCardAudio(req: Request<{ id: string }>, res: Response) {
  const { kind, language } = cardAudioSchema.parse(req.body ?? {});
  res.json(await content.setCardAudio(req.user!, req.params.id, kind, language, req.file));
}
