import { Router } from 'express';
import { and, count, desc, eq, ilike } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import { notifications } from '../../db/schema.ts';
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

const createNotificationSchema = z.object({
  title: z.string().trim().min(3).max(160),
  category: z.enum([
    'Statutory Notice',
    'Compensation',
    'Verification',
    'Grievance',
    'Project Update',
  ]),
  message: z.string().trim().min(4).max(1000),
  districtId: z.number().int().positive().nullable().optional(),
  parcelId: z.number().int().positive().nullable().optional(),
  targetRoles: z
    .array(z.enum(['admin', 'state_admin', 'officer', 'agency', 'citizen']))
    .min(1),
});

router.get(
  '/',
  requirePermission('notifications:view'),
  asyncHandler(async (req, res) => {
    const q = paginationQuerySchema.parse(req.query);
    const filters = [];
    if (q.districtId) filters.push(eq(notifications.districtId, q.districtId));
    if (q.category) filters.push(eq(notifications.category, q.category));
    if (q.q) filters.push(ilike(notifications.title, `%${q.q}%`));
    const where = filters.length ? and(...filters) : undefined;
    const offset = (q.page - 1) * q.pageSize;

    const [rows, totalRows] = await Promise.all([
      db
        .select()
        .from(notifications)
        .where(where)
        .orderBy(desc(notifications.publishedAt))
        .limit(q.pageSize)
        .offset(offset),
      db.select({ total: count() }).from(notifications).where(where),
    ]);

    res.json({
      data: rows,
      pagination: buildPaginationMeta(q.page, q.pageSize, Number(totalRows[0]?.total ?? 0)),
    });
  })
);

router.post(
  '/',
  requirePermission('notifications:publish'),
  validateBody(createNotificationSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const body = req.body as z.infer<typeof createNotificationSchema>;
    const [created] = await db
      .insert(notifications)
      .values({
        ...body,
        districtId: body.districtId ?? null,
        parcelId: body.parcelId ?? null,
        createdByUserId: req.authActor?.dbUserId ?? null,
      })
      .returning();

    res.status(201).json({ data: created });
  })
);

router.patch(
  '/:id/read',
  requirePermission('notifications:view'),
  asyncHandler(async (req, res) => {
    const id = parsePositiveIntId(req.params.id, 'notification ID');
    const [updated] = await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.id, id))
      .returning();
    if (!updated) throw new HttpError(404, 'Notification not found.', 'NOT_FOUND');
    res.json({ data: updated });
  })
);

export default router;
