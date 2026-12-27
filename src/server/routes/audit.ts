import { Router } from 'express';
import { and, count, desc, eq, gte, ilike, inArray, lte, or } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import { auditLogs } from '../../db/schema.ts';
import { asyncHandler } from '../../middleware/errors.ts';
import { requireAuth, type AuthRequest } from '../../middleware/auth.ts';
import { buildPaginationMeta } from '../../middleware/validate.ts';

const router = Router();
router.use(requireAuth);

const auditQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  q: z.string().trim().max(120).optional(),
  actor: z.string().trim().max(120).optional(),
  role: z.enum(['admin', 'state_admin', 'officer', 'agency', 'citizen']).optional(),
  projectId: z.coerce.number().int().positive().optional(),
  category: z
    .enum([
      'status_change',
      'document_update',
      'compensation',
      'verification',
      'grievance',
      'project_workflow',
      'access_control',
    ])
    .optional(),
  entityType: z.string().trim().max(60).optional(),
  dateFrom: z.string().trim().max(32).optional(),
  dateTo: z.string().trim().max(32).optional(),
});

// Helper: enforces role-based visibility so citizens only see public transparency summaries
// or records tied directly to their own account, and agencies cannot view private access logs.
function buildRoleScopeFilter(actor: NonNullable<AuthRequest['authActor']>) {
  if (actor.role === 'citizen') {
    if (actor.dbUserId) {
      return or(
        eq(auditLogs.visibility, 'public_summary'),
        and(eq(auditLogs.visibility, 'citizen_own'), eq(auditLogs.actorUserId, actor.dbUserId))
      );
    }
    return eq(auditLogs.visibility, 'public_summary');
  }
  if (actor.role === 'agency') {
    return inArray(auditLogs.category, ['project_workflow', 'status_change', 'document_update']);
  }
  return undefined;
}

// Strict read-only enforcement: audit records are created exclusively inside server workflows.
const rejectMutation = (_req: AuthRequest, res: import('express').Response) => {
  res.status(405).json({
    error: 'Audit logs are append-only and cannot be created, edited, or deleted via this endpoint.',
    code: 'AUDIT_IMMUTABLE',
  });
};

router.get(
  '/',
  asyncHandler(async (req: AuthRequest, res) => {
    const actor = req.authActor!;
    const q = auditQuerySchema.parse(req.query);
    const filters = [];

    const scopeFilter = buildRoleScopeFilter(actor);
    if (scopeFilter) filters.push(scopeFilter);

    if (q.actor) {
      const pattern = `%${q.actor}%`;
      filters.push(
        or(
          ilike(auditLogs.actorUid, pattern),
          ilike(auditLogs.actorName, pattern),
          ilike(auditLogs.actorEmail, pattern)
        )
      );
    }
    if (q.role && actor.role !== 'citizen') {
      filters.push(eq(auditLogs.actorRole, q.role));
    }
    if (q.projectId) filters.push(eq(auditLogs.projectId, q.projectId));
    if (q.category) filters.push(eq(auditLogs.category, q.category));
    if (q.entityType) filters.push(eq(auditLogs.entityType, q.entityType));
    if (q.dateFrom) {
      const d = new Date(q.dateFrom);
      if (!Number.isNaN(d.getTime())) filters.push(gte(auditLogs.createdAt, d));
    }
    if (q.dateTo) {
      const d = new Date(q.dateTo);
      if (!Number.isNaN(d.getTime())) filters.push(lte(auditLogs.createdAt, d));
    }
    if (q.q) {
      const pattern = `%${q.q}%`;
      filters.push(
        or(
          ilike(auditLogs.action, pattern),
          ilike(auditLogs.summary, pattern),
          ilike(auditLogs.recordLabel, pattern),
          ilike(auditLogs.entityType, pattern),
          ilike(auditLogs.entityId, pattern)
        )
      );
    }

    const where = filters.length ? and(...filters) : undefined;
    const offset = (q.page - 1) * q.pageSize;

    const [rows, totalRows] = await Promise.all([
      db
        .select()
        .from(auditLogs)
        .where(where)
        .orderBy(desc(auditLogs.createdAt))
        .limit(q.pageSize)
        .offset(offset),
      db.select({ total: count() }).from(auditLogs).where(where),
    ]);

    // Redact internal admin email addresses & internal metadata for citizens
    const sanitized = rows.map((row) =>
      actor.role === 'citizen'
        ? {
            ...row,
            actorEmail: row.actorRole === 'citizen' ? row.actorEmail : 'official-desk@redacted',
            metadata: {},
          }
        : row
    );

    res.json({
      data: sanitized,
      pagination: buildPaginationMeta(q.page, q.pageSize, Number(totalRows[0]?.total ?? 0)),
    });
  })
);

router.get(
  '/summary',
  asyncHandler(async (req: AuthRequest, res) => {
    const actor = req.authActor!;
    const scopeFilter = buildRoleScopeFilter(actor);

    const rows = await db
      .select({
        category: auditLogs.category,
        total: count(),
      })
      .from(auditLogs)
      .where(scopeFilter)
      .groupBy(auditLogs.category);

    const byCategory: Record<string, number> = {};
    let total = 0;
    for (const r of rows) {
      const n = Number(r.total ?? 0);
      byCategory[r.category] = n;
      total += n;
    }

    res.json({
      total,
      byCategory,
      scope: actor.role === 'citizen' ? 'authorized_public' : actor.role === 'agency' ? 'agency_project' : 'full_authorized',
    });
  })
);

router.post('/', rejectMutation);
router.put('/', rejectMutation);
router.patch('/', rejectMutation);
router.delete('/', rejectMutation);
router.put('/:id', rejectMutation);
router.patch('/:id', rejectMutation);
router.delete('/:id', rejectMutation);

export default router;
