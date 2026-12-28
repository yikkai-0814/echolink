/**
 * /api/content: Content Builder, teacher + admin only (enforced in
 * routes/index.ts). Uploads are parsed AFTER the role check, so an anonymous
 * or child request is rejected before any file is read.
 */
import { Router } from 'express';
import * as content from '../controllers/contentController';
import { upload } from '../middleware/upload';

export const contentRoutes = Router();

const cardFiles = upload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'wordAudio', maxCount: 1 },
  { name: 'promptAudio', maxCount: 1 },
]);

contentRoutes.get('/library', content.library);
contentRoutes.post('/units', content.createUnit);
contentRoutes.post('/folders', content.createFolder);
contentRoutes.delete('/folders/:id', content.deleteFolder);
contentRoutes.post('/cards', cardFiles, content.createCard);
contentRoutes.patch('/cards/:id', upload.single('image'), content.updateCard);
contentRoutes.delete('/cards/:id', content.deleteCard);
contentRoutes.put('/cards/:id/audio', upload.single('audio'), content.setCardAudio);
