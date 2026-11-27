import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/windwings-products/' : '/',
  plugins: [
    react(),
    {
      name: 'redirect-windwings-products-subpath',
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (req.url && req.url.startsWith('/windwings-products')) {
            req.url = req.url.replace(/^\/windwings-products/, '') || '/';
          }
          next();
        });
      },
    },
  ],
  server: {
    port: 5175,
    host: true,
    strictPort: true,
    allowedHosts: true,
  },
}));

