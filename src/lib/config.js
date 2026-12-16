/**
 * Runtime configuration.
 *
 * The browser never holds a TMDB key. All API calls go through a proxy that
 * adds the credentials server-side:
 *   - in development: the Vite dev server's built-in proxy at `/tmdb`
 *   - in production: the Cloudflare Worker in ./proxy (VITE_TMDB_PROXY_URL)
 */
const configuredProxy = import.meta.env.VITE_TMDB_PROXY_URL?.trim();

export const API_BASE = configuredProxy
  ? configuredProxy.replace(/\/+$/, '')
  : import.meta.env.DEV
    ? '/tmdb'
    : '';

export const IS_API_CONFIGURED = API_BASE !== '';

export const IMAGE_BASE = 'https://image.tmdb.org/t/p';

export const APP_NAME = 'YML';
export const APP_TAGLINE = 'Your Movie List';

/** Router basename: '/Movies' on GitHub Pages, '' in development. */
export const ROUTER_BASENAME = import.meta.env.BASE_URL.replace(/\/+$/, '');
