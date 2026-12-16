/**
 * Cloudflare Worker entry point for the TMDB proxy.
 *
 * Secrets (never commit these — set them with wrangler):
 *   npx wrangler secret put TMDB_ACCESS_TOKEN   (TMDB "API Read Access Token", preferred)
 *   npx wrangler secret put TMDB_API_KEY        (TMDB v3 "API Key", alternative)
 *
 * Plain variables live in wrangler.toml:
 *   ALLOWED_ORIGINS  comma separated list of sites allowed to use this proxy
 */
import { handleTmdbRequest, parseAllowedOrigins } from './handler.js';

const EDGE_CACHE_SECONDS = 600;

/**
 * Edge cache lifetime by TMDB status code. Successful responses are cached;
 * errors (bad credentials, TMDB rate limits, outages) never are, so a fix or
 * recovery shows up immediately. A negative value means "do not cache".
 */
export const EDGE_CACHE_BY_STATUS = {
  '200-299': EDGE_CACHE_SECONDS,
  '300-399': -1,
  '400-403': -1,
  '404': 60,
  '405-599': -1,
};

// Secrets pasted into a terminal prompt can carry stray whitespace or quotes.
const cleanSecret = (value) => value?.trim().replace(/^(['"])(.*)\1$/, '$2') || undefined;

export default {
  async fetch(request, env) {
    const allowedOrigins = parseAllowedOrigins(env.ALLOWED_ORIGINS ?? '');

    return handleTmdbRequest(request, {
      apiKey: cleanSecret(env.TMDB_API_KEY),
      accessToken: cleanSecret(env.TMDB_ACCESS_TOKEN),
      allowedOrigins,
      rateLimit: env.RATE_LIMITER
        ? async (req) => {
            const client = req.headers.get('CF-Connecting-IP') || 'unknown';
            const { success } = await env.RATE_LIMITER.limit({ key: client });
            return success;
          }
        : undefined,
      // Cache successful TMDB responses at Cloudflare's edge: faster for
      // visitors and far fewer calls against the TMDB key.
      fetchImpl: (url, init) =>
        fetch(url, {
          ...init,
          cf: { cacheEverything: true, cacheTtlByStatus: EDGE_CACHE_BY_STATUS },
        }),
    });
  },
};
