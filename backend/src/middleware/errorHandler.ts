/**
 * Error handling. Services throw HttpError for expected failures (401, 403,
 * 404, ...). Anything else is logged and returned as a generic 500 so internal
 * details never leak to the client.
 *
 * Express 5 forwards errors thrown in async handlers here automatically.
 */
import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { MulterError } from 'multer';

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  if (err instanceof MulterError) {
    // Upload limits (middleware/upload.ts): too big, too many files, unknown field.
    const tooBig = err.code === 'LIMIT_FILE_SIZE';
    res.status(tooBig ? 413 : 400).json({ error: tooBig ? 'That file is too big' : `Upload problem: ${err.message}` });
    return;
  }
  if (err instanceof ZodError) {
    res.status(400).json({ error: 'Invalid request', details: err.issues.map((i) => `${i.path.join('.')}: ${i.message}`) });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
};
