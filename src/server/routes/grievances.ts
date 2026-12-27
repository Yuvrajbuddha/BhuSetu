import crypto from 'crypto';
import { Router } from 'express';
import { and, count, desc, eq, ilike, or } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import { grievances } from '../../db/schema.ts';
import { writeAuditLog } from '../../db/users.ts';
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

const createGrievanceSchema = z.object({
  parcelId: z.number().int().positive().nullable().optional(),
  districtId: z.number().int().positive().nullable().optional(),
  category: z.enum([
    'Valuation Dispute',
    'Boundary Mismatch',
    'Ownership Claim',
    'Payment Delay',
    'Documentation',
  ]),
  subject: z.string().trim().min(4).max(160),
  description: z.string().trim().min(10).max(2000),
  priority: z.enum(['High', 'Medium', 'Standard']).default('Standard'),
});

const updateGrievanceSchema = z.object({
  status: z.enum(['Open', 'In Review', 'Hearing Scheduled', 'Resolved']),
  resolutionNote: z.string().trim().max(1000).optional(),
});

router.get(
  '/',
  requirePermission('grievances:view'),
  asyncHandler(async (req: AuthRequest, res) => {
    const q = paginationQuerySchema.parse(req.query);
    const filters = [];
    if (req.authActor?.role === 'citizen' && req.authActor.dbUserId) {
      filters.push(eq(grievances.claimantUserId, req.authActor.dbUserId));
    }
    if (q.status) filters.push(eq(grievances.status, q.status));
    if (q.districtId) filters.push(eq(grievances.districtId, q.districtId));
    if (q.category) filters.push(eq(grievances.category, q.category));
    if (q.q) {
      filters.push(
        or(
          ilike(grievances.ticketNo, `%${q.q}%`),
          ilike(grievances.subject, `%${q.q}%`),
          ilike(grievances.claimantName, `%${q.q}%`)
        )
      );
    }
    const where = filters.length ? and(...filters) : undefined;
    const offset = (q.page - 1) * q.pageSize;

    const [rows, totalRows] = await Promise.all([
      db
        .select()
        .from(grievances)
        .where(where)
        .orderBy(desc(grievances.createdAt))
        .limit(q.pageSize)
        .offset(offset),
      db.select({ total: count() }).from(grievances).where(where),
    ]);

    res.json({
      data: rows,
      pagination: buildPaginationMeta(q.page, q.pageSize, Number(totalRows[0]?.total ?? 0)),
    });
  })
);

router.post(
  '/',
  requirePermission('grievances:view'),
  validateBody(createGrievanceSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const body = req.body as z.infer<typeof createGrievanceSchema>;
    const actorName = req.authActor?.name || req.authActor?.email || 'Citizen';
    const [created] = await db
      .insert(grievances)
      .values({
        ticketNo: `GRV-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        parcelId: body.parcelId ?? null,
        districtId: body.districtId ?? null,
        claimantUserId: req.authActor?.dbUserId ?? null,
        claimantName: actorName,
        category: body.category,
        subject: body.subject,
        description: body.description,
        priority: body.priority,
        status: 'Open',
        timeline: [
          {
            date: new Date().toISOString().slice(0, 10),
            actor: actorName,
            text: 'Grievance submitted through BhuSetu API.',
          },
        ],
      })
      .returning();

    await writeAuditLog({
      actorUserId: req.authActor?.dbUserId,
      actorUid: req.authActor?.uid ?? '',
      actorName: actorName,
      actorEmail: req.authActor?.email ?? '',
      actorRole: req.authActor?.role ?? '',
      action: 'grievance.created',
      category: 'grievance',
      entityType: 'grievance',
      entityId: String(created.id),
      recordLabel: `${created.ticketNo} · ${created.category}`,
      previousValue: null,
      updatedValue: { status: created.status, priority: created.priority, category: created.category },
      visibility: 'citizen_own',
      summary: `Submitted grievance ${created.ticketNo}.`,
    });

    res.status(201).json({ data: created });
  })
);

router.patch(
  '/:id',
  requirePermission('grievances:manage'),
  validateBody(updateGrievanceSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveIntId(req.params.id, 'grievance ID');
    const body = req.body as z.infer<typeof updateGrievanceSchema>;

    const [existing] = await db.select().from(grievances).where(eq(grievances.id, id)).limit(1);
    if (!existing) throw new HttpError(404, 'Grievance not found.', 'NOT_FOUND');

    const timeline = [
      ...(existing.timeline ?? []),
      {
        date: new Date().toISOString().slice(0, 10),
        actor: req.authActor?.name || req.authActor?.email || 'Officer',
        text: body.resolutionNote || `Status changed to ${body.status}.`,
      },
    ];

    const [updated] = await db
      .update(grievances)
      .set({
        status: body.status,
        ...(body.resolutionNote !== undefined ? { resolutionNote: body.resolutionNote } : {}),
        timeline,
        updatedAt: new Date(),
      })
      .where(eq(grievances.id, id))
      .returning();

    await writeAuditLog({
      actorUserId: req.authActor?.dbUserId,
      actorUid: req.authActor?.uid ?? '',
      actorName: req.authActor?.name ?? '',
      actorEmail: req.authActor?.email ?? '',
      actorRole: req.authActor?.role ?? '',
      action: 'grievance.status_updated',
      category: 'grievance',
      entityType: 'grievance',
      entityId: String(updated.id),
      recordLabel: `${updated.ticketNo} · ${updated.category}`,
      previousValue: { status: existing.status, resolutionNote: existing.resolutionNote },
      updatedValue: { status: updated.status, resolutionNote: updated.resolutionNote },
      visibility: 'public_summary',
      summary: `Grievance ${updated.ticketNo} moved from "${existing.status}" to "${updated.status}".`,
    });

    res.json({ data: updated });
  })
);

export default router;
