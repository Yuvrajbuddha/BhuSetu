import { Router } from 'express';
import { and, asc, count, desc, eq, ilike, or } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import { auditLogs, roles, users } from '../../db/schema.ts';
import { ensureRoleId, writeAuditLog } from '../../db/users.ts';
import { asyncHandler, HttpError } from '../../middleware/errors.ts';
import { requireAuth, requirePermission, type AuthRequest } from '../../middleware/auth.ts';
import {
  buildPaginationMeta,
  paginationQuerySchema,
  parsePositiveIntId,
  validateBody,
} from '../../middleware/validate.ts';

const router = Router();
router.use(requireAuth);

const updateUserAccessSchema = z.object({
  role: z.enum(['admin', 'state_admin', 'officer', 'agency', 'citizen']).optional(),
  status: z.enum(['Active', 'Invited', 'Suspended']).optional(),
});

router.get(
  '/roles',
  requirePermission('users:manage'),
  asyncHandler(async (_req, res) => {
    const rows = await db.select().from(roles).orderBy(asc(roles.id));
    res.json({ data: rows });
  })
);

router.get(
  '/',
  requirePermission('users:manage'),
  asyncHandler(async (req, res) => {
    const q = paginationQuerySchema.parse(req.query);
    const filters = [];
    if (q.status) filters.push(eq(users.status, q.status));
    if (q.q) {
      filters.push(
        or(ilike(users.name, `%${q.q}%`), ilike(users.email, `%${q.q}%`), ilike(users.department, `%${q.q}%`))
      );
    }
    const where = filters.length ? and(...filters) : undefined;
    const offset = (q.page - 1) * q.pageSize;

    const [rows, totalRows] = await Promise.all([
      db
        .select({
          id: users.id,
          email: users.email,
          name: users.name,
          role: roles.code,
          roleLabel: roles.label,
          designation: users.designation,
          department: users.department,
          jurisdiction: users.jurisdiction,
          status: users.status,
          lastActiveAt: users.lastActiveAt,
        })
        .from(users)
        .innerJoin(roles, eq(users.roleId, roles.id))
        .where(where)
        .orderBy(desc(users.lastActiveAt))
        .limit(q.pageSize)
        .offset(offset),
      db.select({ total: count() }).from(users).where(where),
    ]);

    res.json({
      data: rows,
      pagination: buildPaginationMeta(q.page, q.pageSize, Number(totalRows[0]?.total ?? 0)),
    });
  })
);

router.patch(
  '/:id',
  requirePermission('users:manage'),
  validateBody(updateUserAccessSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveIntId(req.params.id, 'user ID');
    const body = req.body as z.infer<typeof updateUserAccessSchema>;

    const patch: Record<string, unknown> = { updatedAt: new Date() };
    if (body.status) patch.status = body.status;
    if (body.role) patch.roleId = await ensureRoleId(body.role);

    const [existing] = await db
      .select({ id: users.id, email: users.email, status: users.status, roleCode: roles.code })
      .from(users)
      .innerJoin(roles, eq(users.roleId, roles.id))
      .where(eq(users.id, id))
      .limit(1);
    if (!existing) throw new HttpError(404, 'User not found.', 'NOT_FOUND');

    const [updated] = await db.update(users).set(patch).where(eq(users.id, id)).returning({
      id: users.id,
      email: users.email,
      name: users.name,
      status: users.status,
      updatedAt: users.updatedAt,
    });

    await writeAuditLog({
      actorUserId: req.authActor?.dbUserId,
      actorUid: req.authActor?.uid ?? '',
      actorName: req.authActor?.name ?? '',
      actorEmail: req.authActor?.email ?? '',
      actorRole: req.authActor?.role ?? '',
      action: 'user.access_updated',
      category: 'access_control',
      entityType: 'user',
      entityId: String(updated.id),
      recordLabel: updated.email,
      previousValue: { role: existing.roleCode, status: existing.status },
      updatedValue: { role: body.role ?? existing.roleCode, status: updated.status },
      visibility: 'internal',
      summary: `Updated access for ${updated.email}.`,
      metadata: body,
    });

    res.json({ data: updated });
  })
);

router.get(
  '/audit-logs',
  requirePermission('audit:view'),
  asyncHandler(async (req, res) => {
    const q = paginationQuerySchema.parse(req.query);
    const filters = [];
    if (q.q) {
      filters.push(
        or(
          ilike(auditLogs.action, `%${q.q}%`),
          ilike(auditLogs.entityType, `%${q.q}%`),
          ilike(auditLogs.summary, `%${q.q}%`)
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

    res.json({
      data: rows,
      pagination: buildPaginationMeta(q.page, q.pageSize, Number(totalRows[0]?.total ?? 0)),
    });
  })
);

export default router;
