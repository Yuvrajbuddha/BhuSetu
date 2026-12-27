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
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('recharts') || id.includes('d3-')) return 'vendor-charts';
            if (id.includes('leaflet')) return 'vendor-leaflet';
            if (id.includes('framer-motion')) return 'vendor-motion';
            if (id.includes('lucide-react')) return 'vendor-icons';
            if (id.includes('react-router') || id.includes('/react/') || id.includes('/react-dom/')) {
              return 'vendor-react';
            }
          }
          return undefined;
        },
      },
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
  },
});
