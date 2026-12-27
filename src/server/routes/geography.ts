import { Router } from 'express';
import { and, asc, count, eq, ilike } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import { districts, states, tehsils, villages } from '../../db/schema.ts';
import { asyncHandler } from '../../middleware/errors.ts';
import { requireAuth } from '../../middleware/auth.ts';
import { buildPaginationMeta, paginationQuerySchema } from '../../middleware/validate.ts';

const router = Router();
router.use(requireAuth);

router.get(
  '/states',
  asyncHandler(async (req, res) => {
    const q = paginationQuerySchema.parse(req.query);
    const filters = q.q ? [ilike(states.name, `%${q.q}%`)] : [];
    const where = filters.length ? and(...filters) : undefined;
    const offset = (q.page - 1) * q.pageSize;

    const [rows, totalRows] = await Promise.all([
      db.select().from(states).where(where).orderBy(asc(states.name)).limit(q.pageSize).offset(offset),
      db.select({ total: count() }).from(states).where(where),
    ]);

    res.json({
      data: rows,
      pagination: buildPaginationMeta(q.page, q.pageSize, Number(totalRows[0]?.total ?? 0)),
    });
  })
);

router.get(
  '/districts',
  asyncHandler(async (req, res) => {
    const q = paginationQuerySchema.parse(req.query);
    const filters = [];
    if (q.stateId) filters.push(eq(districts.stateId, q.stateId));
    if (q.q) filters.push(ilike(districts.name, `%${q.q}%`));
    const where = filters.length ? and(...filters) : undefined;
    const offset = (q.page - 1) * q.pageSize;

    const [rows, totalRows] = await Promise.all([
      db.select().from(districts).where(where).orderBy(asc(districts.name)).limit(q.pageSize).offset(offset),
      db.select({ total: count() }).from(districts).where(where),
    ]);

    res.json({
      data: rows,
      pagination: buildPaginationMeta(q.page, q.pageSize, Number(totalRows[0]?.total ?? 0)),
    });
  })
);

router.get(
  '/tehsils',
  asyncHandler(async (req, res) => {
    const q = paginationQuerySchema.parse(req.query);
    const filters = [];
    if (q.districtId) filters.push(eq(tehsils.districtId, q.districtId));
    if (q.q) filters.push(ilike(tehsils.name, `%${q.q}%`));
    const where = filters.length ? and(...filters) : undefined;
    const offset = (q.page - 1) * q.pageSize;

    const [rows, totalRows] = await Promise.all([
      db.select().from(tehsils).where(where).orderBy(asc(tehsils.name)).limit(q.pageSize).offset(offset),
      db.select({ total: count() }).from(tehsils).where(where),
    ]);

    res.json({
      data: rows,
      pagination: buildPaginationMeta(q.page, q.pageSize, Number(totalRows[0]?.total ?? 0)),
    });
  })
);

router.get(
  '/villages',
  asyncHandler(async (req, res) => {
    const q = paginationQuerySchema.parse(req.query);
    const filters = [];
    if (q.tehsilId) filters.push(eq(villages.tehsilId, q.tehsilId));
    if (q.q) filters.push(ilike(villages.name, `%${q.q}%`));
    const where = filters.length ? and(...filters) : undefined;
    const offset = (q.page - 1) * q.pageSize;

    const [rows, totalRows] = await Promise.all([
      db.select().from(villages).where(where).orderBy(asc(villages.name)).limit(q.pageSize).offset(offset),
      db.select({ total: count() }).from(villages).where(where),
    ]);

    res.json({
      data: rows,
      pagination: buildPaginationMeta(q.page, q.pageSize, Number(totalRows[0]?.total ?? 0)),
    });
  })
);

export default router;
