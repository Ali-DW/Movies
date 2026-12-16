// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { handleTmdbRequest, isAllowedPath, normalizePath, parseAllowedOrigins } from './handler.js';
import worker from './worker.js';

const SITE = 'https://ali-dw.github.io';
const API_KEY = '0123456789abcdef0123456789abcdef'; // fake

function upstream(body = { ok: true }, status = 200) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { 'Set-Cookie': 'tracking=1' } }));
}

function request(path, { method = 'GET', origin = SITE, headers = {} } = {}) {
  return new Request(`https://proxy.example.workers.dev${path}`, {
    method,
    headers: { ...(origin ? { Origin: origin } : {}), ...headers },
  });
}

const options = (extra = {}) => ({
  apiKey: API_KEY,
  allowedOrigins: parseAllowedOrigins(`${SITE}, http://localhost:3000/`),
  fetchImpl: upstream(),
  ...extra,
});

describe('paths', () => {
  it('normalises prefixes and slashes', () => {
    expect(normalizePath('/3/movie/550/')).toBe('/movie/550');
    expect(normalizePath('//movie//550')).toBe('/movie/550');
    expect(normalizePath('/')).toBe('/');
  });

  it.each(['/movie/550', '/movie/550/credits', '/discover/movie', '/search/person', '/trending/movie/week', '/person/525/movie_credits'])(
    'allows %s',
    (path) => expect(isAllowedPath(path)).toBe(true),
  );

  it.each([
    '/account',
    '/authentication/token/new',
    '/movie/550/rating',
    '/movie/550/account_states',
    '/list/1',
    '/movie/abc',
    '/movie/550/../../account',
    '/search/tv',
  ])('blocks %s', (path) => expect(isAllowedPath(path)).toBe(false));
});

describe('handleTmdbRequest', () => {
  it('adds the API key server-side and strips client credentials', async () => {
    const fetchImpl = upstream();
    const response = await handleTmdbRequest(
      request('/movie/550?language=en-US&api_key=attacker&Session_ID=abc&access_token=x'),
      options({ fetchImpl }),
    );
    expect(response.status).toBe(200);
    const url = new URL(fetchImpl.mock.calls[0][0]);
    expect(url.origin + url.pathname).toBe('https://api.themoviedb.org/3/movie/550');
    expect(url.searchParams.getAll('api_key')).toEqual([API_KEY]);
    expect(url.searchParams.has('Session_ID')).toBe(false);
    expect(url.searchParams.has('access_token')).toBe(false);
    expect(url.searchParams.get('language')).toBe('en-US');
  });

  it('prefers a bearer token and keeps it out of the URL', async () => {
    const fetchImpl = upstream();
    await handleTmdbRequest(request('/movie/550'), options({ apiKey: undefined, accessToken: 'token-abc', fetchImpl }));
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).not.toContain('token-abc');
    expect(url).not.toContain('api_key');
    expect(init.headers.Authorization).toBe('Bearer token-abc');
  });

  it('never forwards upstream headers such as cookies', async () => {
    const response = await handleTmdbRequest(request('/movie/550'), options());
    expect(response.headers.get('Set-Cookie')).toBeNull();
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe(SITE);
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=300');
  });

  it('rejects other websites and requests without an Origin', async () => {
    const fetchImpl = upstream();
    expect((await handleTmdbRequest(request('/movie/550', { origin: 'https://evil.example' }), options({ fetchImpl }))).status).toBe(403);
    expect((await handleTmdbRequest(request('/movie/550', { origin: null }), options({ fetchImpl }))).status).toBe(403);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('accepts allowed origins regardless of case or trailing slash', async () => {
    const response = await handleTmdbRequest(request('/movie/550', { origin: 'http://LOCALHOST:3000' }), options());
    expect(response.status).toBe(200);
  });

  it('answers CORS preflight without calling TMDB', async () => {
    const fetchImpl = upstream();
    const response = await handleTmdbRequest(request('/movie/550', { method: 'OPTIONS' }), options({ fetchImpl }));
    expect(response.status).toBe(204);
    expect(response.headers.get('Access-Control-Allow-Methods')).toBe('GET, HEAD, OPTIONS');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it.each(['POST', 'PUT', 'DELETE', 'PATCH'])('refuses %s', async (method) => {
    const response = await handleTmdbRequest(request('/movie/550', { method }), options());
    expect(response.status).toBe(405);
  });

  it('refuses paths outside the allowlist', async () => {
    const fetchImpl = upstream();
    const response = await handleTmdbRequest(request('/account'), options({ fetchImpl }));
    expect(response.status).toBe(404);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('refuses very long query strings', async () => {
    const response = await handleTmdbRequest(request(`/search/movie?query=${'a'.repeat(3000)}`), options());
    expect(response.status).toBe(414);
  });

  it('applies the rate limiter', async () => {
    const fetchImpl = upstream();
    const response = await handleTmdbRequest(request('/movie/550'), options({ rateLimit: async () => false, fetchImpl }));
    expect(response.status).toBe(429);
    expect(response.headers.get('Retry-After')).toBe('60');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('reports missing credentials as a proxy configuration error', async () => {
    const response = await handleTmdbRequest(request('/movie/550'), options({ apiKey: undefined }));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'proxy_not_configured' });
  });

  it('turns a TMDB 401 into a 502 so clients see a server problem', async () => {
    const response = await handleTmdbRequest(request('/movie/550'), options({ fetchImpl: upstream({ status_code: 7 }, 401) }));
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: 'upstream_auth_failed' });
  });

  it('passes TMDB errors through without caching them', async () => {
    const response = await handleTmdbRequest(request('/movie/999999999'), options({ fetchImpl: upstream({ status_code: 34 }, 404) }));
    expect(response.status).toBe(404);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });

  it('handles an unreachable upstream', async () => {
    const response = await handleTmdbRequest(request('/movie/550'), options({ fetchImpl: vi.fn().mockRejectedValue(new Error('down')) }));
    expect(response.status).toBe(502);
  });

  it('returns no body for HEAD', async () => {
    const response = await handleTmdbRequest(request('/movie/550', { method: 'HEAD' }), options());
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('');
  });
});

describe('worker entry point', () => {
  it('fails closed when ALLOWED_ORIGINS is missing', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const response = await worker.fetch(request('/movie/550'), { TMDB_API_KEY: API_KEY });
    expect(response.status).toBe(403);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('cleans pasted secrets and caches only successful responses at the edge', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{"id":550}', { status: 200 }));
    const response = await worker.fetch(request('/movie/550'), {
      TMDB_API_KEY: ` "${API_KEY}"\n`,
      ALLOWED_ORIGINS: SITE,
    });
    expect(response.status).toBe(200);

    const [url, init] = fetchSpy.mock.calls[0];
    expect(new URL(url).searchParams.get('api_key')).toBe(API_KEY);
    expect(init.cf).not.toHaveProperty('cacheTtl');
    expect(init.cf.cacheTtlByStatus).toMatchObject({ '200-299': 600, '400-403': -1, '405-599': -1 });
  });

  it('rate limits per client IP', async () => {
    const limit = vi.fn(async () => ({ success: false }));
    const response = await worker.fetch(request('/movie/550', { headers: { 'CF-Connecting-IP': '203.0.113.7' } }), {
      TMDB_API_KEY: API_KEY,
      ALLOWED_ORIGINS: SITE,
      RATE_LIMITER: { limit },
    });
    expect(response.status).toBe(429);
    expect(limit).toHaveBeenCalledWith({ key: '203.0.113.7' });
  });
});
