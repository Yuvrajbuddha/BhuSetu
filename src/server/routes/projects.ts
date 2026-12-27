import { Router } from 'express';
import { and, count, desc, eq, ilike, or } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  acquisitionApplications,
  acquisitionProjects,
  workflowActivities,
} from '../../db/schema.ts';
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

const createProjectSchema = z.object({
  projectCode: z.string().trim().min(3).max(40),
  title: z.string().trim().min(4).max(160),
  agency: z.string().trim().min(2).max(120),
  sector: z.enum(['Highway Corridor', 'Industrial Park', 'Rail Expansion', 'Multi-Modal Hub']),
  stateId: z.number().int().positive(),
  districtScope: z.array(z.string().trim().max(80)).default([]),
  totalParcelsTarget: z.number().int().nonnegative().default(0),
  areaRequiredHa: z.number().nonnegative().default(0),
  budgetAllocatedCr: z.number().nonnegative().default(0),
  targetCompletion: z.string().trim().max(40).default(''),
  summary: z.string().trim().max(1000).default(''),
});

const createActivitySchema = z.object({
  stageNumber: z.number().int().min(1).max(12),
  action: z.string().trim().min(2).max(60),
  summary: z.string().trim().min(2).max(500),
});

router.get(
  '/',
  requirePermission('projects:view'),
  asyncHandler(async (req, res) => {
    const q = paginationQuerySchema.parse(req.query);
    const filters = [];
    if (q.stateId) filters.push(eq(acquisitionProjects.stateId, q.stateId));
    if (q.status) filters.push(eq(acquisitionProjects.status, q.status));
    if (q.q) {
      filters.push(
        or(
          ilike(acquisitionProjects.title, `%${q.q}%`),
          ilike(acquisitionProjects.projectCode, `%${q.q}%`),
          ilike(acquisitionProjects.agency, `%${q.q}%`)
        )
      );
    }
    const where = filters.length ? and(...filters) : undefined;
    const offset = (q.page - 1) * q.pageSize;

    const [rows, totalRows] = await Promise.all([
      db
        .select()
        .from(acquisitionProjects)
        .where(where)
        .orderBy(desc(acquisitionProjects.updatedAt))
        .limit(q.pageSize)
        .offset(offset),
      db.select({ total: count() }).from(acquisitionProjects).where(where),
    ]);

    res.json({
      data: rows,
      pagination: buildPaginationMeta(q.page, q.pageSize, Number(totalRows[0]?.total ?? 0)),
    });
  })
);

router.get(
  '/applications',
  requirePermission('projects:view'),
  asyncHandler(async (req, res) => {
    const q = paginationQuerySchema.parse(req.query);
    const filters = [];
    if (q.projectId) filters.push(eq(acquisitionApplications.projectId, q.projectId));
    if (q.status) filters.push(eq(acquisitionApplications.status, q.status));
    if (q.q) filters.push(ilike(acquisitionApplications.applicationNo, `%${q.q}%`));
    const where = filters.length ? and(...filters) : undefined;
    const offset = (q.page - 1) * q.pageSize;

    const [rows, totalRows] = await Promise.all([
      db
        .select()
        .from(acquisitionApplications)
        .where(where)
        .orderBy(desc(acquisitionApplications.updatedAt))
        .limit(q.pageSize)
        .offset(offset),
      db.select({ total: count() }).from(acquisitionApplications).where(where),
    ]);

    res.json({
      data: rows,
      pagination: buildPaginationMeta(q.page, q.pageSize, Number(totalRows[0]?.total ?? 0)),
    });
  })
);

router.get(
  '/:id',
  requirePermission('projects:view'),
  asyncHandler(async (req, res) => {
    const id = parsePositiveIntId(req.params.id, 'project ID');
    const [row] = await db
      .select()
      .from(acquisitionProjects)
      .where(eq(acquisitionProjects.id, id))
      .limit(1);
    if (!row) throw new HttpError(404, 'Acquisition project not found.', 'NOT_FOUND');
    res.json({ data: row });
  })
);

router.post(
  '/',
  requirePermission('projects:manage'),
  validateBody(createProjectSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const body = req.body as z.infer<typeof createProjectSchema>;
    const [created] = await db
      .insert(acquisitionProjects)
      .values({
        ...body,
        areaRequiredHa: String(body.areaRequiredHa),
        budgetAllocatedCr: String(body.budgetAllocatedCr),
        createdByUserId: req.authActor?.dbUserId ?? null,
      })
      .returning();

    await writeAuditLog({
      actorUserId: req.authActor?.dbUserId,
      actorUid: req.authActor?.uid ?? '',
      actorName: req.authActor?.name ?? '',
      actorEmail: req.authActor?.email ?? '',
      actorRole: req.authActor?.role ?? '',
      action: 'project.created',
      category: 'project_workflow',
      entityType: 'acquisition_project',
      entityId: String(created.id),
      recordLabel: `${created.projectCode} · ${created.title}`,
      projectId: created.id,
      previousValue: null,
      updatedValue: { status: created.status, stage: created.stage, areaRequiredHa: created.areaRequiredHa },
      visibility: 'public_summary',
      summary: `Created acquisition project ${created.projectCode}.`,
    });

    res.status(201).json({ data: created });
  })
);

router.get(
  '/:id/activities',
  requirePermission('projects:view'),
  asyncHandler(async (req, res) => {
    const projectId = parsePositiveIntId(req.params.id, 'project ID');
    const q = paginationQuerySchema.parse(req.query);
    const offset = (q.page - 1) * q.pageSize;

    const [rows, totalRows] = await Promise.all([
      db
        .select()
        .from(workflowActivities)
        .where(eq(workflowActivities.projectId, projectId))
        .orderBy(desc(workflowActivities.createdAt))
        .limit(q.pageSize)
        .offset(offset),
      db
        .select({ total: count() })
        .from(workflowActivities)
        .where(eq(workflowActivities.projectId, projectId)),
    ]);

    res.json({
      data: rows,
      pagination: buildPaginationMeta(q.page, q.pageSize, Number(totalRows[0]?.total ?? 0)),
    });
  })
);

router.post(
  '/:id/activities',
  requirePermission('projects:manage'),
  validateBody(createActivitySchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const projectId = parsePositiveIntId(req.params.id, 'project ID');
    const body = req.body as z.infer<typeof createActivitySchema>;
    const [created] = await db
      .insert(workflowActivities)
      .values({
        projectId,
        stageNumber: body.stageNumber,
        action: body.action,
        summary: body.summary,
        actorUserId: req.authActor?.dbUserId ?? null,
        actorName: req.authActor?.name ?? '',
        actorRole: req.authActor?.role ?? '',
      })
      .returning();

    res.status(201).json({ data: created });
  })
);

export default router;
