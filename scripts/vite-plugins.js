import { createHash } from 'node:crypto';
import { createNodeMiddleware } from '../proxy/src/node-adapter.js';

/**
 * Serves the TMDB proxy at `/tmdb` on the Vite dev and preview servers.
 * Credentials come from `.env.local` (TMDB_ACCESS_TOKEN or TMDB_API_KEY) and
 * are deliberately NOT prefixed with VITE_, so Vite never bundles them.
 */
export function tmdbDevProxy(env) {
  const middleware = createNodeMiddleware(() => ({
    apiKey: env.TMDB_API_KEY,
    accessToken: env.TMDB_ACCESS_TOKEN,
    allowedOrigins: null, // same-origin requests from the local dev server
    browserCacheSeconds: 0,
  }));

  return {
    name: 'yml-tmdb-dev-proxy',
    configureServer(server) {
      if (!env.TMDB_API_KEY && !env.TMDB_ACCESS_TOKEN) {
        server.config.logger.warn(
          '\n  [tmdb] No TMDB credentials found. Add TMDB_ACCESS_TOKEN or TMDB_API_KEY to .env.local (see .env.example).\n',
        );
      }
      server.middlewares.use('/tmdb', middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/tmdb', middleware);
    },
  };
}

/**
 * Injects a strict Content-Security-Policy <meta> tag into the production
 * index.html. GitHub Pages cannot send custom HTTP headers, so a meta tag is
 * the only way to ship a CSP there. Inline scripts are allowed by hash only.
 */
export function contentSecurityPolicy({ proxyUrl }) {
  let proxyOrigin = null;
  if (proxyUrl && /^https?:\/\//i.test(proxyUrl)) {
    proxyOrigin = new URL(proxyUrl).origin;
  }

  return {
    name: 'yml-content-security-policy',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const inlineScriptHashes = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)]
          .map(([, body]) => `'sha256-${createHash('sha256').update(body).digest('base64')}'`);

        const directives = {
          'default-src': ["'self'"],
          'script-src': ["'self'", ...inlineScriptHashes],
          'style-src': ["'self'"],
          'img-src': ["'self'", 'data:', 'https://image.tmdb.org', 'https://i.ytimg.com'],
          'font-src': ["'self'"],
          'connect-src': ["'self'", ...(proxyOrigin ? [proxyOrigin] : [])],
          'frame-src': ['https://www.youtube-nocookie.com'],
          'media-src': ["'none'"],
          'object-src': ["'none'"],
          'base-uri': ["'self'"],
          'form-action': ["'self'"],
          'manifest-src': ["'self'"],
          'worker-src': ["'none'"],
          'upgrade-insecure-requests': [],
        };

        const policy = Object.entries(directives)
          .map(([name, values]) => (values.length ? `${name} ${values.join(' ')}` : name))
          .join('; ');

        const meta = `<meta http-equiv="Content-Security-Policy" content="${policy}" />`;
        if (!/<meta charset="UTF-8" \/>/i.test(html)) {
          throw new Error('[csp] Could not find <meta charset="UTF-8" /> in index.html to anchor the CSP.');
        }
        return html.replace(/<meta charset="UTF-8" \/>/i, (match) => `${match}\n    ${meta}`);
      },
    },
  };
}
