import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command, isPreview }) => {
  const isRootTarget = process.env.VITE_DEPLOY_TARGET === 'root';
  return {
    base: isRootTarget ? '/' : command === 'build' || isPreview ? '/windwings-products/' : '/',
    build: {
      rollupOptions: {
        input: {
          main: resolve(__dirname, 'index.html'),
          studio: resolve(__dirname, 'studio.html'),
        },
      },
    },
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
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:8787',
          changeOrigin: true,
        },
      },
    },
  };
});
