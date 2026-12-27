import { Router } from 'express';
import { and, count, desc, eq, ilike, or } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import { compensationRecords } from '../../db/schema.ts';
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

const stageEnum = z.enum([
  'Assessment Pending',
  'Under Review',
  'Approved',
  'Payment Processing',
  'Disbursed',
  'On Hold',
]);

const updateStageSchema = z.object({
  paymentStage: stageEnum,
  disbursedLakhs: z.number().nonnegative().optional(),
  transactionRef: z.string().trim().max(80).optional(),
  note: z.string().trim().max(400).optional(),
});

router.get(
  '/',
  requirePermission('compensation:view'),
  asyncHandler(async (req, res) => {
    const q = paginationQuerySchema.parse(req.query);
    const filters = [];
    if (q.status) filters.push(eq(compensationRecords.paymentStage, q.status));
    if (q.q) {
      filters.push(
        or(
          ilike(compensationRecords.recordCode, `%${q.q}%`),
          ilike(compensationRecords.transactionRef, `%${q.q}%`)
        )
      );
    }
    const where = filters.length ? and(...filters) : undefined;
    const offset = (q.page - 1) * q.pageSize;

    const [rows, totalRows] = await Promise.all([
      db
        .select()
        .from(compensationRecords)
        .where(where)
        .orderBy(desc(compensationRecords.updatedAt))
        .limit(q.pageSize)
        .offset(offset),
      db.select({ total: count() }).from(compensationRecords).where(where),
    ]);

    res.json({
      data: rows,
      pagination: buildPaginationMeta(q.page, q.pageSize, Number(totalRows[0]?.total ?? 0)),
    });
  })
);

router.patch(
  '/:id/stage',
  requirePermission('compensation:manage'),
  validateBody(updateStageSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveIntId(req.params.id, 'compensation ID');
    const body = req.body as z.infer<typeof updateStageSchema>;

    const [existing] = await db
      .select()
      .from(compensationRecords)
      .where(eq(compensationRecords.id, id))
      .limit(1);
    if (!existing) throw new HttpError(404, 'Compensation record not found.', 'NOT_FOUND');

    const newLog = [
      ...(existing.transactionsLog ?? []),
      {
        date: new Date().toISOString().slice(0, 10),
        amountLakhs: body.disbursedLakhs ?? Number(existing.disbursedLakhs),
        referenceNo: body.transactionRef ?? existing.transactionRef,
        status: body.paymentStage,
        note: body.note ?? `Stage moved to ${body.paymentStage}.`,
        recordedBy: req.authActor?.name || req.authActor?.email || 'Officer',
      },
    ];

    const [updated] = await db
      .update(compensationRecords)
      .set({
        paymentStage: body.paymentStage,
        ...(body.disbursedLakhs !== undefined ? { disbursedLakhs: String(body.disbursedLakhs) } : {}),
        ...(body.transactionRef ? { transactionRef: body.transactionRef } : {}),
        ...(body.paymentStage === 'Approved' ? { approvedByUserId: req.authActor?.dbUserId ?? null } : {}),
        transactionsLog: newLog,
        updatedAt: new Date(),
      })
      .where(eq(compensationRecords.id, id))
      .returning();

    await writeAuditLog({
      actorUserId: req.authActor?.dbUserId,
      actorUid: req.authActor?.uid ?? '',
      actorName: req.authActor?.name ?? '',
      actorEmail: req.authActor?.email ?? '',
      actorRole: req.authActor?.role ?? '',
      action: 'compensation.stage_updated',
      category: 'compensation',
      entityType: 'compensation_record',
      entityId: String(updated.id),
      recordLabel: updated.recordCode,
      previousValue: {
        paymentStage: existing.paymentStage,
        disbursedLakhs: existing.disbursedLakhs,
        transactionRef: existing.transactionRef,
      },
      updatedValue: {
        paymentStage: updated.paymentStage,
        disbursedLakhs: updated.disbursedLakhs,
        transactionRef: updated.transactionRef,
      },
      visibility: 'internal',
      summary: `Moved ${updated.recordCode} from "${existing.paymentStage}" to "${body.paymentStage}".`,
    });

    res.json({ data: updated });
  })
);

export default router;
