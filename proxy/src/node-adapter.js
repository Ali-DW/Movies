/**
 * Adapts the platform-agnostic TMDB handler to a Node/Connect middleware so
 * the Vite dev and preview servers can run the very same proxy locally.
 * The API key stays in the Node process (read from .env.local) and is never
 * sent to the browser.
 */
import { Buffer } from 'node:buffer';
import { handleTmdbRequest } from './handler.js';

export function createNodeMiddleware(getOptions) {
  return async function tmdbProxyMiddleware(req, res) {
    try {
      const url = new URL(req.url || '/', 'http://localhost');
      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) {
        if (typeof value === 'string') headers.set(key, value);
      }

      const response = await handleTmdbRequest(
        new Request(url, { method: req.method, headers }),
        getOptions(),
      );

      res.statusCode = response.status;
      response.headers.forEach((value, key) => res.setHeader(key, value));
      res.end(response.body ? Buffer.from(await response.arrayBuffer()) : undefined);
    } catch (error) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'dev_proxy_failed', message: String(error?.message || error) }));
    }
  };
}
