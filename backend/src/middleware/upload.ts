/**
 * File uploads (Content Builder photos and voice clips, student photos).
 *
 * Files are kept in memory, not written straight to disk: mediaStore.ts first
 * checks what the bytes really are, and only then saves them. A rejected
 * upload therefore never leaves a file behind.
 *
 * Limits: 5 MB per file, at most 3 files per request. Breaking a limit gives
 * 413 / 400 (see errorHandler.ts).
 */
import multer from 'multer';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 3, fields: 20 },
});
