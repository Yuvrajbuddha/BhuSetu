import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { handleAuthApi } from './server/auth.js';

const bhusetuAuthPlugin = () => ({
  name: 'bhusetu-auth-api',
  configureServer(server: {
    middlewares: {
      use: (
        route: string,
        handler: (req: unknown, res: unknown, next: () => void) => void
      ) => void;
    };
  }) {
    server.middlewares.use('/api/auth', (req, res) => {
      const r = req as { url?: string; originalUrl?: string };
      // Restore full path so handleAuthApi routes reliably
      r.url = r.originalUrl || `/api/auth${r.url || ''}`;
      handleAuthApi(r as never, res as never);
    });
  },
});

export default defineConfig({
  plugins: [react(), tailwindcss(), bhusetuAuthPlugin()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
  },
});
