import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { handleAuthApi } from './server/auth.js';
import { errorHandler } from './src/middleware/errors.ts';
import healthRouter from './src/server/routes/health.ts';
import geographyRouter from './src/server/routes/geography.ts';
import parcelsRouter from './src/server/routes/parcels.ts';
import projectsRouter from './src/server/routes/projects.ts';
import compensationRouter from './src/server/routes/compensation.ts';
import documentsRouter from './src/server/routes/documents.ts';
import grievancesRouter from './src/server/routes/grievances.ts';
import notificationsRouter from './src/server/routes/notifications.ts';
import usersRouter from './src/server/routes/users.ts';
import auditRouter from './src/server/routes/audit.ts';
import intelligenceRouter from './src/server/routes/intelligence.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.join(__dirname, 'dist');
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const HOST = '0.0.0.0';

  app.use(express.json({ limit: '4mb' }));

  // Preserve existing BhuSetu portal auth & demo session endpoints
  app.use('/api/auth', (req, res) => {
    req.url = req.originalUrl || `/api/auth${req.url || ''}`;
    handleAuthApi(req, res);
  });

  // Versioned PostgreSQL-backed REST API (/api/v1/*)
  const apiV1 = express.Router();
  apiV1.use('/health', healthRouter);
  apiV1.use('/intelligence', intelligenceRouter);
  apiV1.use('/', geographyRouter);
  apiV1.use('/parcels', parcelsRouter);
  apiV1.use('/projects', projectsRouter);
  apiV1.use('/compensation', compensationRouter);
  apiV1.use('/documents', documentsRouter);
  apiV1.use('/grievances', grievancesRouter);
  apiV1.use('/notifications', notificationsRouter);
  apiV1.use('/users', usersRouter);
  apiV1.use('/audit', auditRouter);
  app.use('/api/v1', apiV1);

  // Unknown API route returns JSON 404 (never falls through to SPA HTML)
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.', code: 'API_NOT_FOUND' });
  });

  // Centralized error handler for API routes
  app.use(errorHandler);

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true, host: HOST, port: PORT },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir, { index: 'index.html', dotfiles: 'deny' }));
    app.use((req, res, next) => {
      if (req.method === 'GET' || req.method === 'HEAD') {
        res.sendFile(path.join(distDir, 'index.html'));
        return;
      }
      next();
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`BhuSetu server listening at http://${HOST}:${PORT} (${isProd ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start BhuSetu server:', err);
  process.exit(1);
});
