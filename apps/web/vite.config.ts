import { defineConfig, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

/**
 * Two pages: index.html is the public landing page (static, built from the taste kit in public/assets, no app
 * code), so "/" serves it on any host with no rewrite; app.html is the React app. Every other page route falls
 * back to app.html, here in the dev and preview servers, and in production through vercel.json.
 */
function appFallback(): Plugin {
  const rewrite: Connect.NextHandleFunction = (req, _res, next) => {
    const [path = '', query] = (req.url ?? '').split('?');
    const isPage =
      req.method === 'GET' &&
      (req.headers.accept ?? '').includes('text/html') &&
      path !== '/' &&
      path !== '/index.html' &&
      !path.includes('.') &&
      !/^\/(api|@|node_modules|src)(\/|$)/.test(path);
    if (isPage) req.url = '/app.html' + (query ? `?${query}` : '');
    next();
  };
  return {
    name: 'medistore-app-fallback',
    configureServer: (server) => void server.middlewares.use(rewrite),
    configurePreviewServer: (server) => void server.middlewares.use(rewrite),
  };
}

export default defineConfig({
  plugins: [appFallback(), react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    // public/assets holds the landing page's kit files, so the app's own bundles go elsewhere.
    assetsDir: 'app',
    rollupOptions: {
      input: {
        landing: fileURLToPath(new URL('./index.html', import.meta.url)),
        app: fileURLToPath(new URL('./app.html', import.meta.url)),
      },
    },
  },
  server: {
    port: 5173,
    // Same-origin in development, so the refresh cookie works without cross-site settings.
    proxy: { '/api': 'http://localhost:4000' },
  },
});
