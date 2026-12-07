import { defineConfig, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

/**
 * The public landing page is its own static page (landing.html, built from the taste kit in
 * public/assets), so it loads no app code. "/" serves it; every other route falls through to the
 * React app as before. vercel.json does the same rewrite in production.
 */
function landingAtRoot(): Plugin {
  const rewrite: Connect.NextHandleFunction = (req, _res, next) => {
    const [path, query] = (req.url ?? '').split('?');
    if (path === '/' || path === '/index.html') req.url = '/landing.html' + (query ? `?${query}` : '');
    next();
  };
  return {
    name: 'medistore-landing-at-root',
    configureServer: (server) => void server.middlewares.use(rewrite),
    configurePreviewServer: (server) => void server.middlewares.use(rewrite),
  };
}

export default defineConfig({
  plugins: [landingAtRoot(), react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    // public/assets holds the landing page's kit files, so the app's own bundles go elsewhere.
    assetsDir: 'app',
    rollupOptions: {
      input: {
        app: fileURLToPath(new URL('./index.html', import.meta.url)),
        landing: fileURLToPath(new URL('./landing.html', import.meta.url)),
      },
    },
  },
  server: {
    port: 5173,
    // Same-origin in development, so the refresh cookie works without cross-site settings.
    proxy: { '/api': 'http://localhost:4000' },
  },
});
