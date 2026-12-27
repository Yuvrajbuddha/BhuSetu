import crypto from 'crypto';
import fs from 'fs';
import { Router } from 'express';
import { and, count, desc, eq, ilike, or } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import { documents } from '../../db/schema.ts';
import { writeAuditLog } from '../../db/users.ts';
import { asyncHandler, HttpError } from '../../middleware/errors.ts';
import { requireAuth, requirePermission, type AuthRequest } from '../../middleware/auth.ts';
import { documentUpload, resolveSafeUploadPath } from '../../middleware/upload.ts';
import {
  buildPaginationMeta,
  paginationQuerySchema,
  parsePositiveIntId,
  validateBody,
} from '../../middleware/validate.ts';

const router = Router();
router.use(requireAuth);

const reviewDocSchema = z.object({
  status: z.enum(['Pending Review', 'Verified', 'Rejected']),
  notes: z.string().trim().max(500).optional(),
});

router.get(
  '/',
  requirePermission('documents:view'),
  asyncHandler(async (req, res) => {
    const q = paginationQuerySchema.parse(req.query);
    const filters = [];
    if (q.status) filters.push(eq(documents.status, q.status));
    if (q.category) filters.push(eq(documents.category, q.category));
    if (q.projectId) filters.push(eq(documents.projectId, q.projectId));
    if (q.q) {
      filters.push(
        or(ilike(documents.title, `%${q.q}%`), ilike(documents.fileName, `%${q.q}%`))
      );
    }
    const where = filters.length ? and(...filters) : undefined;
    const offset = (q.page - 1) * q.pageSize;

    const [rows, totalRows] = await Promise.all([
      db
        .select({
          id: documents.id,
          documentCode: documents.documentCode,
          title: documents.title,
          fileName: documents.fileName,
          mimeType: documents.mimeType,
          fileSizeBytes: documents.fileSizeBytes,
          category: documents.category,
          status: documents.status,
          notes: documents.notes,
          parcelId: documents.parcelId,
          projectId: documents.projectId,
          uploadedByUserId: documents.uploadedByUserId,
          createdAt: documents.createdAt,
        })
        .from(documents)
        .where(where)
        .orderBy(desc(documents.createdAt))
        .limit(q.pageSize)
        .offset(offset),
      db.select({ total: count() }).from(documents).where(where),
    ]);

    res.json({
      data: rows,
      pagination: buildPaginationMeta(q.page, q.pageSize, Number(totalRows[0]?.total ?? 0)),
    });
  })
);

router.post(
  '/upload',
  requirePermission('documents:view'),
  documentUpload.single('file'),
  asyncHandler(async (req: AuthRequest, res) => {
    const file = req.file;
    if (!file) throw new HttpError(400, 'A file attachment is required.', 'FILE_REQUIRED');

    const title = String(req.body?.title || file.originalname).trim().slice(0, 140);
    const category = String(req.body?.category || 'Supporting Document').trim().slice(0, 60);
    const notes = String(req.body?.notes || '').trim().slice(0, 500);
    const parcelId = req.body?.parcelId ? Number(req.body.parcelId) : null;
    const projectId = req.body?.projectId ? Number(req.body.projectId) : null;

    const [created] = await db
      .insert(documents)
      .values({
        documentCode: `DOC-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
        title,
        fileName: file.originalname.slice(0, 180),
        storageKey: file.filename,
        mimeType: file.mimetype,
        fileSizeBytes: file.size,
        category,
        parcelId: parcelId && Number.isInteger(parcelId) && parcelId > 0 ? parcelId : null,
        projectId: projectId && Number.isInteger(projectId) && projectId > 0 ? projectId : null,
        uploadedByUserId: req.authActor?.dbUserId ?? null,
        status: 'Pending Review',
        notes,
      })
      .returning({
        id: documents.id,
        documentCode: documents.documentCode,
        title: documents.title,
        fileName: documents.fileName,
        mimeType: documents.mimeType,
        fileSizeBytes: documents.fileSizeBytes,
        category: documents.category,
        status: documents.status,
        notes: documents.notes,
        parcelId: documents.parcelId,
        projectId: documents.projectId,
        uploadedByUserId: documents.uploadedByUserId,
        createdAt: documents.createdAt,
      });

    await writeAuditLog({
      actorUserId: req.authActor?.dbUserId,
      actorUid: req.authActor?.uid ?? '',
      actorName: req.authActor?.name ?? '',
      actorEmail: req.authActor?.email ?? '',
      actorRole: req.authActor?.role ?? '',
      action: 'document.uploaded',
      category: 'document_update',
      entityType: 'document',
      entityId: String(created.id),
      recordLabel: `${created.documentCode} · ${created.fileName}`,
      projectId: created.projectId,
      previousValue: null,
      updatedValue: { title: created.title, category: created.category, status: created.status },
      visibility: 'citizen_own',
      summary: `Uploaded document "${created.title}".`,
    });

    res.status(201).json({ data: created });
  })
);

router.get(
  '/:id/download',
  requirePermission('documents:view'),
  asyncHandler(async (req, res) => {
    const id = parsePositiveIntId(req.params.id, 'document ID');
    const [doc] = await db.select().from(documents).where(eq(documents.id, id)).limit(1);
    if (!doc) throw new HttpError(404, 'Document not found.', 'NOT_FOUND');

    const safePath = resolveSafeUploadPath(doc.storageKey);
    if (!fs.existsSync(safePath)) {
      throw new HttpError(404, 'Stored file is no longer available.', 'FILE_MISSING');
    }

    res.setHeader('Content-Type', doc.mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${doc.fileName.replace(/["\r\n]/g, '_')}"`
    );
    fs.createReadStream(safePath).pipe(res);
  })
);

router.patch(
  '/:id/review',
  requirePermission('documents:manage'),
  validateBody(reviewDocSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const id = parsePositiveIntId(req.params.id, 'document ID');
    const body = req.body as z.infer<typeof reviewDocSchema>;
    const [existing] = await db.select().from(documents).where(eq(documents.id, id)).limit(1);
    if (!existing) throw new HttpError(404, 'Document not found.', 'NOT_FOUND');

    const [updated] = await db
      .update(documents)
      .set({
        status: body.status,
        ...(body.notes !== undefined ? { notes: body.notes } : {}),
        updatedAt: new Date(),
      })
      .where(eq(documents.id, id))
      .returning({
        id: documents.id,
        documentCode: documents.documentCode,
        title: documents.title,
        status: documents.status,
        notes: documents.notes,
        updatedAt: documents.updatedAt,
      });

    await writeAuditLog({
      actorUserId: req.authActor?.dbUserId,
      actorUid: req.authActor?.uid ?? '',
      actorName: req.authActor?.name ?? '',
      actorEmail: req.authActor?.email ?? '',
      actorRole: req.authActor?.role ?? '',
      action: body.status === 'Verified' ? 'document.verified' : 'document.reviewed',
      category: 'document_update',
      entityType: 'document',
      entityId: String(updated.id),
      recordLabel: `${updated.documentCode} · ${existing.fileName}`,
      projectId: existing.projectId,
      previousValue: { status: existing.status, notes: existing.notes },
      updatedValue: { status: updated.status, notes: updated.notes },
      visibility: 'public_summary',
      summary: `Document "${updated.title}" moved from "${existing.status}" to "${updated.status}".`,
    });

    res.json({ data: updated });
  })
);

export default router;
