import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError, NotFoundError } from '../errors';

/** Unknown /api routes get the same JSON error shape as everything else. */
export function apiNotFound(_req: Request, _res: Response, next: NextFunction) {
  next(new NotFoundError('Route'));
}

/** Single place where errors become HTTP responses: { error: { code, message, details? } }. */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }));
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: details[0]?.message ?? 'Invalid request', details } });
  }
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: { code: err.code, message: err.message, details: err.details } });
  }
  // body-parser throws this for malformed JSON
  if ((err as { type?: string })?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Request body is not valid JSON' } });
  }
  console.error('Unexpected error:', err);
  return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong on our side' } });
}
