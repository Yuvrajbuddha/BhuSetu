import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export class HttpError extends Error {
  status: number;
  code: string;
  details?: Record<string, string[]>;

  constructor(
    status: number,
    message: string,
    code = 'REQUEST_ERROR',
    details?: Record<string, string[]>
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const asyncHandler =
  <Req extends Request = Request>(
    fn: (req: Req, res: Response, next: NextFunction) => Promise<unknown>
  ) =>
  (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req as Req, res, next)).catch(next);
  };

export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (err instanceof HttpError) {
    res.status(err.status).json({
      error: err.message,
      code: err.code,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    const details: Record<string, string[]> = {};
    for (const issue of err.issues) {
      const key = issue.path.join('.') || 'body';
      details[key] = [...(details[key] ?? []), issue.message];
    }
    res.status(400).json({
      error: 'Validation failed. Please check the submitted fields.',
      code: 'VALIDATION_ERROR',
      details,
    });
    return;
  }

  const mulErr = err as { code?: string; message?: string };
  if (mulErr?.code === 'LIMIT_FILE_SIZE') {
    res.status(413).json({ error: 'Uploaded file exceeds the 10 MB limit.', code: 'FILE_TOO_LARGE' });
    return;
  }

  console.error('Unhandled API error:', err);
  res.status(500).json({
    error: 'Internal server error. Please try again later.',
    code: 'INTERNAL_ERROR',
  });
};
