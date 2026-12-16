import { API_BASE, IS_API_CONFIGURED } from './config';
import { filterMovies, getCertification, isExplicit } from './contentFilter';
import { buildDiscoverRequest } from './discover';
import { isValidYouTubeKey } from './format';

const LANGUAGE = 'en-US';

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'unknown' } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

const ERROR_MESSAGES = {
  not_configured:
    'Movie data is unavailable: the TMDB proxy is not configured. See "Deploying" in the README.',
  network: "Couldn't reach the movie database. Check your connection and try again.",
  not_found: "We couldn't find that title.",
  rate_limited: 'Too many requests right now. Give it a few seconds and try again.',
  forbidden: 'This site is not allowed to use the movie proxy (check ALLOWED_ORIGINS in proxy/wrangler.toml).',
  proxy_not_configured: 'The movie proxy has no TMDB credentials. Add TMDB_ACCESS_TOKEN or TMDB_API_KEY (see .env.example).',
  upstream_auth: 'The TMDB credentials on the proxy were rejected. Check or rotate the key.',
  server: 'The movie database is having trouble right now. Please try again shortly.',
};

function toApiError(status, body) {
  const proxyCode = body?.error;
  let code = 'server';
  if (status === 404) code = 'not_found';
  else if (status === 429) code = 'rate_limited';
  else if (status === 403 && proxyCode === 'origin_not_allowed') code = 'forbidden';
  else if (proxyCode === 'proxy_not_configured') code = 'proxy_not_configured';
  else if (proxyCode === 'upstream_auth_failed') code = 'upstream_auth';
  return new ApiError(ERROR_MESSAGES[code], { status, code });
}

/** Low-level GET against the proxy. Params are sorted so URLs are cache-friendly. */
export async function tmdbGet(path, params = {}) {
  if (!IS_API_CONFIGURED) {
    throw new ApiError(ERROR_MESSAGES.not_configured, { code: 'not_configured' });
  }

  const merged = { language: LANGUAGE, ...params };
  const search = new URLSearchParams();
  for (const key of Object.keys(merged).sort()) {
    const value = merged[key];
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  const url = `${API_BASE}${path}${query ? `?${query}` : ''}`;

  let response;
  try {
    response = await fetch(url, { headers: { Accept: 'application/json' }, credentials: 'omit' });
  } catch {
    throw new ApiError(ERROR_MESSAGES.network, { code: 'network' });
  }

  if (!response.ok) {
    let body = null;
    try {
      body = await response.json();
    } catch {
      /* non-JSON error body */
    }
    throw toApiError(response.status, body);
  }

  return response.json();
}

function toPage(data) {
  return {
    results: filterMovies(data?.results),
    page: data?.page ?? 1,
    totalPages: Math.max(1, Math.min(data?.total_pages ?? 1, 500)),
    totalResults: data?.total_results ?? 0,
  };
}

/* ── Lists ───────────────────────────────────────────────────────────────── */

export async function discoverMovies(filters, options) {
  const { path, params } = buildDiscoverRequest(filters, options);
  const page = toPage(await tmdbGet(path, params));

  // Regional theatrical data is thin for some countries; fall back to the US.
  const isTheatrical = filters.category === 'now_playing';
  if (isTheatrical && page.totalResults === 0 && options?.region && options.region !== 'US') {
    return discoverMovies(filters, { ...options, region: 'US' });
  }
  return page;
}

export async function getTrending(window = 'week', page = 1) {
  return toPage(await tmdbGet(`/trending/movie/${window === 'day' ? 'day' : 'week'}`, { page }));
}

export async function getRecommendations(movieId) {
  const data = await tmdbGet(`/movie/${Number(movieId)}/recommendations`, { page: 1 });
  return filterMovies(data?.results);
}

/* ── Search ──────────────────────────────────────────────────────────────── */

export async function searchMovies(query, page = 1) {
  const trimmed = String(query || '').trim().slice(0, 100);
  if (!trimmed) return { results: [], page: 1, totalPages: 1, totalResults: 0 };
  return toPage(await tmdbGet('/search/movie', { query: trimmed, page, include_adult: false }));
}

function toPerson(person) {
  return {
    id: person.id,
    name: person.name,
    profile_path: person.profile_path ?? null,
    known_for_department: person.known_for_department ?? null,
    known_for: (person.known_for || [])
      .filter((item) => item?.media_type === 'movie' && !isExplicit(item))
      .map((item) => item.title)
      .filter(Boolean)
      .slice(0, 3),
  };
}

export async function searchPeople(query) {
  const trimmed = String(query || '').trim().slice(0, 100);
  if (!trimmed) return [];
  const data = await tmdbGet('/search/person', { query: trimmed, page: 1, include_adult: false });
  return (data?.results || [])
    .filter((person) => person && !person.adult && Number.isInteger(person.id))
    .map(toPerson);
}

/* ── Movie details ───────────────────────────────────────────────────────── */

const VIDEO_TYPES = ['Trailer', 'Teaser', 'Clip', 'Featurette', 'Behind the Scenes', 'Bloopers'];

export function pickVideos(results) {
  const score = (video) =>
    (video.type === 'Trailer' ? 100 : video.type === 'Teaser' ? 60 : 0) +
    (video.official ? 20 : 0) +
    (/official trailer/i.test(video.name || '') ? 10 : 0);

  return (results || [])
    .filter(
      (video) =>
        video?.site === 'YouTube' &&
        isValidYouTubeKey(video.key) &&
        VIDEO_TYPES.includes(video.type) &&
        !/red band/i.test(video.name || ''),
    )
    .sort((a, b) => score(b) - score(a) || String(b.published_at).localeCompare(String(a.published_at)))
    .map((video) => ({
      id: video.id,
      key: video.key,
      name: video.name,
      type: video.type,
      official: Boolean(video.official),
      published_at: video.published_at,
    }));
}

const WRITING_JOBS = ['Screenplay', 'Writer', 'Story', 'Novel', 'Author', 'Characters'];

function uniqueBy(items, key) {
  const seen = new Set();
  return items.filter((item) => {
    const value = key(item);
    if (seen.has(value)) return false;
    seen.add(value);
    return true;
  });
}

export async function getMovieDetails(id) {
  const movieId = Number(id);
  if (!Number.isInteger(movieId) || movieId <= 0) {
    throw new ApiError(ERROR_MESSAGES.not_found, { status: 404, code: 'not_found' });
  }

  const data = await tmdbGet(`/movie/${movieId}`, {
    append_to_response: 'videos,credits,recommendations,similar,release_dates,watch/providers,keywords,external_ids',
    include_video_language: 'en,null',
  });
  // Adult titles are never shown, even from a direct link.
  if (data.adult) throw new ApiError(ERROR_MESSAGES.not_found, { status: 404, code: 'not_found' });

  const crew = data.credits?.crew || [];
  const cast = (data.credits?.cast || []).slice().sort((a, b) => (a.order ?? 999) - (b.order ?? 999));

  return {
    ...data,
    certification: getCertification(data.release_dates),
    videos: pickVideos(data.videos?.results),
    cast,
    crew,
    directors: uniqueBy(crew.filter((person) => person.job === 'Director'), (person) => person.id),
    writers: uniqueBy(crew.filter((person) => WRITING_JOBS.includes(person.job)), (person) => person.id).slice(0, 4),
    composers: uniqueBy(crew.filter((person) => person.job === 'Original Music Composer'), (person) => person.id),
    recommendations: filterMovies(data.recommendations?.results),
    similar: filterMovies(data.similar?.results),
    providers: data['watch/providers']?.results || {},
    keywordList: (data.keywords?.keywords || []).slice(0, 18),
    imdbId: /^tt\d{5,10}$/.test(data.external_ids?.imdb_id || data.imdb_id || '')
      ? data.external_ids?.imdb_id || data.imdb_id
      : null,
  };
}

/** Plain movie details (runtime, genres) without the extras; used to complete saved movies. */
export async function getMovieBasics(id) {
  const movieId = Number(id);
  if (!Number.isInteger(movieId) || movieId <= 0) {
    throw new ApiError(ERROR_MESSAGES.not_found, { status: 404, code: 'not_found' });
  }
  const data = await tmdbGet(`/movie/${movieId}`);
  if (data.adult) throw new ApiError(ERROR_MESSAGES.not_found, { status: 404, code: 'not_found' });
  return data;
}

export async function getMovieVideos(id) {
  const data = await tmdbGet(`/movie/${Number(id)}/videos`, { include_video_language: 'en,null' });
  return pickVideos(data?.results);
}

/** A franchise ("Harry Potter Collection") — not to be confused with the user's own collections. */
export async function getFranchise(id) {
  const data = await tmdbGet(`/collection/${Number(id)}`);
  const parts = filterMovies(data?.parts).sort((a, b) =>
    String(a.release_date || '9999').localeCompare(String(b.release_date || '9999')),
  );
  return { id: data.id, name: data.name, overview: data.overview, backdrop_path: data.backdrop_path, parts };
}

/* ── People ──────────────────────────────────────────────────────────────── */

export async function getPersonDetails(id) {
  const personId = Number(id);
  if (!Number.isInteger(personId) || personId <= 0) {
    throw new ApiError(ERROR_MESSAGES.not_found, { status: 404, code: 'not_found' });
  }

  const data = await tmdbGet(`/person/${personId}`, { append_to_response: 'movie_credits,external_ids' });
  if (data.adult) throw new ApiError(ERROR_MESSAGES.not_found, { status: 404, code: 'not_found' });

  const cast = (data.movie_credits?.cast || []).filter((credit) => !isExplicit(credit));
  const crew = (data.movie_credits?.crew || []).filter((credit) => !isExplicit(credit));

  const knownFor = uniqueBy(
    [...cast, ...crew].filter((credit) => credit.poster_path),
    (credit) => credit.id,
  )
    .sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0))
    .slice(0, 16);

  return {
    ...data,
    cast,
    crew,
    knownFor,
    imdbId: /^nm\d{5,10}$/.test(data.external_ids?.imdb_id || data.imdb_id || '')
      ? data.external_ids?.imdb_id || data.imdb_id
      : null,
  };
}
