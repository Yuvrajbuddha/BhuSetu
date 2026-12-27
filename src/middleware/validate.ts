import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { HttpError } from './errors.ts';
import type { PaginationMeta } from '../shared/types.ts';

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().max(120).optional(),
  sortBy: z.string().trim().max(40).optional(),
  sortDir: z.enum(['asc', 'desc']).default('desc'),
  status: z.string().trim().max(60).optional(),
  stateId: z.coerce.number().int().positive().optional(),
  districtId: z.coerce.number().int().positive().optional(),
  tehsilId: z.coerce.number().int().positive().optional(),
  villageId: z.coerce.number().int().positive().optional(),
  projectId: z.coerce.number().int().positive().optional(),
  category: z.string().trim().max(80).optional(),
});

export function buildPaginationMeta(
  page: number,
  pageSize: number,
  totalItems: number
): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  return {
    page,
    pageSize,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

export function validateBody<T extends z.ZodTypeAny>(schema: T) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const details: Record<string, string[]> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join('.') || 'body';
        details[key] = [...(details[key] ?? []), issue.message];
      }
      next(new HttpError(400, 'Invalid request payload.', 'VALIDATION_ERROR', details));
      return;
    }
    req.body = parsed.data;
    next();
  };
}

export function parsePositiveIntId(raw: string | string[] | undefined, label = 'ID'): number {
  const val = Array.isArray(raw) ? raw[0] : raw;
  const num = Number(val);
  if (!Number.isInteger(num) || num <= 0) {
    throw new HttpError(400, `Invalid ${label}.`, 'INVALID_ID');
  }
  return num;
}
