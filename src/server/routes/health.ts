import { Router } from 'express';

const router = Router();

// Lightweight liveness check — intentionally does not probe PostgreSQL on startup/polling.
router.get('/', (_req, res) => {
  res.json({ status: 'ok', service: 'bhusetu-api', timestamp: new Date().toISOString() });
});

export default router;
