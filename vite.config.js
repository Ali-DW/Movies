import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { contentSecurityPolicy, tmdbDevProxy } from './scripts/vite-plugins.js';

export default defineConfig(({ command, mode, isPreview }) => {
  // Loads every variable (not only VITE_*) for use in this Node config.
  // Only VITE_* variables are ever exposed to the browser bundle.
  const env = loadEnv(mode, process.cwd(), '');
  const proxyUrl = env.VITE_TMDB_PROXY_URL?.trim();

  if (command === 'build' && mode !== 'test' && !proxyUrl) {
    const message =
      'VITE_TMDB_PROXY_URL is not set: the built site will not be able to load movie data.\n' +
      'Deploy the proxy in ./proxy and set VITE_TMDB_PROXY_URL (see README → "Deploying").';
    if (process.env.CI) throw new Error(message);
    console.warn(`\n⚠️  ${message}\n`);
  }

  return {
    // GitHub Pages serves the site from https://ali-dw.github.io/Movies/ (`vite preview` mirrors that).
    base: command === 'build' || isPreview ? env.BASE_PATH || '/Movies/' : '/',
    plugins: [react(), tailwindcss(), tmdbDevProxy(env), contentSecurityPolicy({ proxyUrl })],
    server: {
      port: 3000,
      strictPort: false,
    },
    preview: {
      port: 4173,
    },
    build: {
      target: 'es2022',
      // Do not publish source maps: they expose the full original source.
      sourcemap: false,
      chunkSizeWarningLimit: 600,
    },
    test: {
      environment: 'jsdom',
      globals: false,
      setupFiles: ['./src/test/setup.js'],
      include: ['src/**/*.test.{js,jsx}', 'proxy/src/**/*.test.js', 'scripts/**/*.test.js'],
      restoreMocks: true,
    },
  };
});
