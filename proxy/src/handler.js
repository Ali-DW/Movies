/**
 * TMDB proxy request handler.
 *
 * Runs in two places with the exact same rules:
 *   - production: the Cloudflare Worker in ./worker.js
 *   - development: the Vite dev/preview server (see ./node-adapter.js)
 *
 * The browser never sees the TMDB credentials. It calls this proxy with a
 * TMDB v3 path (e.g. `/movie/550?language=en-US`) and the proxy adds the
 * credentials server-side before forwarding the request to TMDB.
 *
 * Hardening:
 *   - only GET/HEAD (and CORS preflight) are accepted
 *   - only an allowlist of read-only TMDB endpoints can be reached
 *   - client-supplied credentials/session params are stripped
 *   - browsers on other websites are rejected (Origin allowlist)
 *   - optional per-client rate limiting
 *   - upstream headers (cookies etc.) are never forwarded back
 */

export const TMDB_UPSTREAM = 'https://api.themoviedb.org/3';

/** Read-only TMDB v3 endpoints the app is allowed to reach. */
export const ALLOWED_PATHS = [
  /^\/discover\/movie$/,
  /^\/search\/(?:movie|person)$/,
  /^\/trending\/(?:movie|person)\/(?:day|week)$/,
  /^\/movie\/\d{1,10}$/,
  /^\/movie\/\d{1,10}\/(?:videos|credits|similar|recommendations|release_dates|watch\/providers|keywords|external_ids)$/,
  /^\/person\/\d{1,10}$/,
  /^\/person\/\d{1,10}\/(?:movie_credits|external_ids)$/,
  /^\/collection\/\d{1,10}$/,
  /^\/genre\/movie\/list$/,
];

/** Query parameters a client must never be able to set. */
const BLOCKED_PARAMS = new Set(['api_key', 'session_id', 'guest_session_id', 'access_token']);

const MAX_QUERY_LENGTH = 2048;

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Resource-Policy': 'cross-origin',
};

/**
 * Parses a comma separated list of origins (e.g. from an env var).
 * Returns null when no list is configured, which disables the origin check
 * (only used by the local dev server).
 */
export function parseAllowedOrigins(value) {
  if (value == null) return null;
  return String(value)
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, '').toLowerCase())
    .filter(Boolean);
}

function corsHeadersFor(origin, allowedOrigins) {
  if (!allowedOrigins || !origin) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': 'Accept, Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function json(status, body, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...SECURITY_HEADERS,
      ...extraHeaders,
    },
  });
}

/** Normalises the incoming path: strips an optional `/3` prefix and trailing slashes. */
export function normalizePath(pathname) {
  let path = pathname.replace(/\/{2,}/g, '/').replace(/\/+$/, '');
  if (path === '/3' || path.startsWith('/3/')) path = path.slice(2);
  return path || '/';
}

export function isAllowedPath(path) {
  return ALLOWED_PATHS.some((pattern) => pattern.test(path));
}

/**
 * @param {Request} request
 * @param {object} options
 * @param {string} [options.apiKey]        TMDB v3 API key
 * @param {string} [options.accessToken]   TMDB v4 read access token (preferred)
 * @param {string[]|null} [options.allowedOrigins] exact origins allowed to call the proxy; null disables the check
 * @param {(request: Request) => Promise<boolean>} [options.rateLimit] returns false when the client is over its limit
 * @param {typeof fetch} [options.fetchImpl]
 * @param {number} [options.browserCacheSeconds]
 */
export async function handleTmdbRequest(request, options = {}) {
  const {
    apiKey,
    accessToken,
    allowedOrigins = null,
    rateLimit,
    fetchImpl = fetch,
    browserCacheSeconds = 300,
  } = options;

  const origin = request.headers.get('Origin')?.replace(/\/+$/, '').toLowerCase() || null;

  if (allowedOrigins && (!origin || !allowedOrigins.includes(origin))) {
    return json(403, { error: 'origin_not_allowed' });
  }

  const cors = corsHeadersFor(origin, allowedOrigins);

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: { ...SECURITY_HEADERS, ...cors } });
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json(405, { error: 'method_not_allowed' }, { ...cors, Allow: 'GET, HEAD, OPTIONS' });
  }

  const url = new URL(request.url);
  const path = normalizePath(url.pathname);

  if (!isAllowedPath(path)) {
    return json(404, { error: 'not_found' }, cors);
  }

  if (url.search.length > MAX_QUERY_LENGTH) {
    return json(414, { error: 'query_too_long' }, cors);
  }

  if (!accessToken && !apiKey) {
    return json(500, { error: 'proxy_not_configured' }, cors);
  }

  if (rateLimit && !(await rateLimit(request))) {
    return json(429, { error: 'rate_limited' }, { ...cors, 'Retry-After': '60' });
  }

  const upstreamUrl = new URL(TMDB_UPSTREAM + path);
  for (const [key, value] of url.searchParams) {
    if (!BLOCKED_PARAMS.has(key.toLowerCase())) upstreamUrl.searchParams.append(key, value);
  }

  const upstreamHeaders = { Accept: 'application/json' };
  if (accessToken) {
    upstreamHeaders.Authorization = `Bearer ${accessToken}`;
  } else {
    upstreamUrl.searchParams.set('api_key', apiKey);
  }

  let upstream;
  try {
    upstream = await fetchImpl(upstreamUrl.toString(), { method: 'GET', headers: upstreamHeaders });
  } catch {
    return json(502, { error: 'upstream_unreachable' }, cors);
  }

  // A 401 from TMDB means the proxy's own credentials are wrong: that is a
  // server misconfiguration, not something the client can fix.
  if (upstream.status === 401) {
    return json(502, { error: 'upstream_auth_failed' }, cors);
  }

  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': upstream.ok ? `public, max-age=${browserCacheSeconds}` : 'no-store',
    ...SECURITY_HEADERS,
    ...cors,
  };

  return new Response(request.method === 'HEAD' ? null : upstream.body, {
    status: upstream.status,
    headers,
  });
}
