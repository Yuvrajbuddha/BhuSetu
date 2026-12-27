import { Router } from 'express';
import { and, asc, count, desc, eq, ilike, or } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import { landOwners, landParcels } from '../../db/schema.ts';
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

const createParcelSchema = z.object({
  parcelCode: z.string().trim().min(3).max(40),
  projectId: z.number().int().positive().nullable().optional(),
  stateId: z.number().int().positive(),
  districtId: z.number().int().positive(),
  tehsilId: z.number().int().positive(),
  villageId: z.number().int().positive(),
  primaryOwnerId: z.number().int().positive().nullable().optional(),
  surveyNo: z.string().trim().max(40).default(''),
  khasraNo: z.string().trim().min(1).max(40),
  khataNo: z.string().trim().min(1).max(40),
  coOwners: z.array(z.string().trim().max(80)).default([]),
  areaHectares: z.number().positive(),
  classification: z.enum(['Agricultural', 'Commercial', 'Residential', 'Industrial', 'Gram Sabha']).default('Agricultural'),
  acquisitionStatus: z.string().trim().max(40).default('Identified'),
  circleRatePerHaLakhs: z.number().nonnegative().default(0),
  remarks: z.string().trim().max(500).default(''),
});

const updateParcelSchema = createParcelSchema.partial().omit({ parcelCode: true });

router.get(
  '/',
  requirePermission('records:view'),
  asyncHandler(async (req, res) => {
    const q = paginationQuerySchema.parse(req.query);
    const filters = [];
    if (q.projectId) filters.push(eq(landParcels.projectId, q.projectId));
    if (q.stateId) filters.push(eq(landParcels.stateId, q.stateId));
    if (q.districtId) filters.push(eq(landParcels.districtId, q.districtId));
    if (q.tehsilId) filters.push(eq(landParcels.tehsilId, q.tehsilId));
    if (q.villageId) filters.push(eq(landParcels.villageId, q.villageId));
    if (q.status) filters.push(eq(landParcels.acquisitionStatus, q.status));
    if (q.q) {
      const pattern = `%${q.q}%`;
      filters.push(
        or(
          ilike(landParcels.parcelCode, pattern),
          ilike(landParcels.khasraNo, pattern),
          ilike(landParcels.khataNo, pattern),
          ilike(landParcels.surveyNo, pattern)
        )
      );
    }
    const where = filters.length ? and(...filters) : undefined;
    const offset = (q.page - 1) * q.pageSize;
    const orderCol =
      q.sortBy === 'khasraNo'
        ? landParcels.khasraNo
        : q.sortBy === 'areaHectares'
        ? landParcels.areaHectares
        : q.sortBy === 'parcelCode'
        ? landParcels.parcelCode
        : landParcels.updatedAt;
    const orderExpr = q.sortDir === 'asc' ? asc(orderCol) : desc(orderCol);

    const [rows, totalRows] = await Promise.all([
      db.select().from(landParcels).where(where).orderBy(orderExpr).limit(q.pageSize).offset(offset),
      db.select({ total: count() }).from(landParcels).where(where),
    ]);

    res.json({
      data: rows,
      pagination: buildPaginationMeta(q.page, q.pageSize, Number(totalRows[0]?.total ?? 0)),
    });
  })
);

router.get(
  '/owners',
  requirePermission('records:view'),
  asyncHandler(async (req, res) => {
    const q = paginationQuerySchema.parse(req.query);
    const filters = [];
    if (q.villageId) filters.push(eq(landOwners.villageId, q.villageId));
    if (q.q) {
      filters.push(
        or(ilike(landOwners.fullName, `%${q.q}%`), ilike(landOwners.ownerCode, `%${q.q}%`))
      );
    }
    const where = filters.length ? and(...filters) : undefined;
    const offset = (q.page - 1) * q.pageSize;

    const [rows, totalRows] = await Promise.all([
      db.select().from(landOwners).where(where).orderBy(asc(landOwners.fullName)).limit(q.pageSize).offset(offset),
      db.select({ total: count() }).from(landOwners).where(where),
    ]);

    res.json({
      data: rows,
      pagination: buildPaginationMeta(q.page, q.pageSize, Number(totalRows[0]?.total ?? 0)),
    });
  })
);

router.get(
  '/:id',
  requirePermission('records:view'),
  asyncHandler(async (req, res) => {
    const id = parsePositiveIntId(req.params.id, 'parcel ID');
    const [row] = await db.select().from(landParcels).where(eq(landParcels.id, id)).limit(1);
    if (!row) throw new HttpError(404, 'Land parcel not found.', 'NOT_FOUND');
    res.json({ data: row });
  })
);

router.post(
  '/',
  requirePermission('records:edit'),
  validateBody(createParcelSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const body = req.body as z.infer<typeof createParcelSchema>;
    const [created] = await db
      .insert(landParcels)
      .values({
        ...body,
        areaHectares: String(body.areaHectares),
        circleRatePerHaLakhs: String(body.circleRatePerHaLakhs),
      })
      .returning();

    await writeAuditLog({
      actorUserId: req.authActor?.dbUserId,
      actorUid: req.authActor?.uid ?? '',
      actorName: req.authActor?.name ?? '',
      actorEmail: req.authActor?.email ?? '',
      actorRole: req.authActor?.role ?? '',
      action: 'parcel.created',
      category: 'status_change',
      entityType: 'land_parcel',
      entityId: String(created.id),
      recordLabel: `${created.parcelCode} · Khasra ${created.khasraNo}`,
      projectId: created.projectId,
      previousValue: null,
      updatedValue: {
        acquisitionStatus: created.acquisitionStatus,
        classification: created.classification,
        areaHectares: created.areaHectares,
      },
      visibility: 'public_summary',
      summary: `Created parcel ${created.parcelCode} (Khasra ${created.khasraNo}).`,
    });

    res.status(201).json({ data: created });
  })
);

router.patch(
  '/:id',
  requirePermission('records:edit'),
  validateBody(updateParcelSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveIntId(req.params.id, 'parcel ID');
    const body = req.body as z.infer<typeof updateParcelSchema>;
    const updatePayload: Record<string, unknown> = {
      ...body,
      updatedAt: new Date(),
    };
    if (body.areaHectares !== undefined) updatePayload.areaHectares = String(body.areaHectares);
    if (body.circleRatePerHaLakhs !== undefined) {
      updatePayload.circleRatePerHaLakhs = String(body.circleRatePerHaLakhs);
    }

    const [existing] = await db.select().from(landParcels).where(eq(landParcels.id, id)).limit(1);
    if (!existing) throw new HttpError(404, 'Land parcel not found.', 'NOT_FOUND');

    const [updated] = await db
      .update(landParcels)
      .set(updatePayload)
      .where(eq(landParcels.id, id))
      .returning();

    await writeAuditLog({
      actorUserId: req.authActor?.dbUserId,
      actorUid: req.authActor?.uid ?? '',
      actorName: req.authActor?.name ?? '',
      actorEmail: req.authActor?.email ?? '',
      actorRole: req.authActor?.role ?? '',
      action: 'parcel.updated',
      category: 'status_change',
      entityType: 'land_parcel',
      entityId: String(updated.id),
      recordLabel: `${updated.parcelCode} · Khasra ${updated.khasraNo}`,
      projectId: updated.projectId,
      previousValue: {
        acquisitionStatus: existing.acquisitionStatus,
        areaHectares: existing.areaHectares,
        remarks: existing.remarks,
      },
      updatedValue: {
        acquisitionStatus: updated.acquisitionStatus,
        areaHectares: updated.areaHectares,
        remarks: updated.remarks,
      },
      visibility: 'public_summary',
      summary: `Updated parcel ${updated.parcelCode} (${existing.acquisitionStatus} → ${updated.acquisitionStatus}).`,
    });

    res.json({ data: updated });
  })
);

export default router;
