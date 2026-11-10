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
  // Express's own middleware (static files, JSON body parser) marks client
  // errors with a 4xx `status`: a missing image is a 404, malformed JSON a
  // 400, not a server failure. Only a generic message is sent back.
  const status = typeof err?.status === 'number' ? err.status : 0;
  if (status >= 400 && status < 500) {
    res.status(status).json({ error: status === 404 ? 'Not found' : 'Bad request' });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
};
