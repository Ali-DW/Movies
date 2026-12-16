/**
 * Strict sanitisers for everything that is read from localStorage or from an
 * imported backup file. Untrusted data is reduced to known fields with known
 * types and sizes, so a corrupted or malicious file cannot inject unexpected
 * values (e.g. odd URLs, huge strings, prototype keys) into the app.
 */
import { genreIdsOf } from './genres';
import { isValidImagePath } from './images';
import { isSupportedRegion } from './regions';

export const LIMITS = {
  list: 5000,
  collections: 200,
  collectionMovies: 2000,
  title: 300,
  overview: 1200,
  collectionName: 50,
  collectionDescription: 200,
  searchQuery: 100,
  searchHistory: 10,
  importBytes: 10 * 1024 * 1024,
};

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

export function cleanString(value, max) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';
}

function cleanText(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function cleanNumber(value, min, max) {
  const number = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(number)) return null;
  return Math.min(max, Math.max(min, number));
}

export function cleanMovieId(value) {
  const number = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
  return Number.isInteger(number) && number > 0 && number < 1e9 ? number : null;
}

export function cleanTimestamp(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const date = new Date(value);
  const time = date.getTime();
  if (Number.isNaN(time) || time < Date.UTC(1990, 0, 1) || time > Date.now() + 366 * 86400000) return null;
  return date.toISOString();
}

function cleanReleaseDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}

export function cleanRating(value) {
  const number = typeof value === 'string' ? Number(value) : value;
  return Number.isInteger(number) && number >= 1 && number <= 10 ? number : null;
}

/** Reduces any movie-like object (TMDB list item, details, stored entry) to the stored shape. */
export function sanitizeMovie(raw) {
  if (!isObject(raw)) return null;
  const id = cleanMovieId(raw.id);
  const title = cleanString(raw.title ?? raw.name, LIMITS.title);
  if (!id || !title) return null;

  // TMDB reports an unknown runtime as 0: keep that as "unknown", not as a one-minute film.
  const runtime = Number(raw.runtime) >= 1 ? cleanNumber(raw.runtime, 1, 1000) : null;
  const voteCount = cleanNumber(raw.vote_count, 0, 1e9);

  return {
    id,
    title,
    poster_path: isValidImagePath(raw.poster_path) ? raw.poster_path : null,
    backdrop_path: isValidImagePath(raw.backdrop_path) ? raw.backdrop_path : null,
    vote_average: Math.round((cleanNumber(raw.vote_average, 0, 10) ?? 0) * 10) / 10,
    vote_count: voteCount === null ? 0 : Math.round(voteCount),
    release_date: cleanReleaseDate(raw.release_date),
    overview: cleanText(raw.overview, LIMITS.overview),
    genre_ids: genreIdsOf(raw)
      .filter((genreId) => Number.isInteger(genreId) && genreId > 0)
      .slice(0, 10),
    runtime: runtime === null ? null : Math.round(runtime),
  };
}

function sanitizeList(value, mapEntry, max = LIMITS.list) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const result = [];
  for (const raw of value) {
    if (result.length >= max) break;
    const entry = mapEntry(raw);
    if (!entry || seen.has(entry.id)) continue;
    seen.add(entry.id);
    result.push(entry);
  }
  return result;
}

const nowIso = () => new Date().toISOString();

export function sanitizeSavedMovies(value, max) {
  return sanitizeList(
    value,
    (raw) => {
      const movie = sanitizeMovie(raw);
      return movie ? { ...movie, dateAdded: cleanTimestamp(raw.dateAdded) || nowIso() } : null;
    },
    max,
  );
}

export function sanitizeWatched(value) {
  return sanitizeList(value, (raw) => {
    const movie = sanitizeMovie(raw);
    if (!movie) return null;
    return {
      ...movie,
      watchedDate: cleanTimestamp(raw.watchedDate) || cleanTimestamp(raw.dateAdded) || nowIso(),
      userRating: cleanRating(raw.userRating),
    };
  });
}

export function sanitizeRatings(value) {
  const ratings = {};
  if (!isObject(value)) return ratings;
  let count = 0;
  for (const [key, entry] of Object.entries(value)) {
    if (count >= LIMITS.list) break;
    const id = cleanMovieId(key);
    const rating = cleanRating(isObject(entry) ? entry.rating : entry);
    if (!id || !rating) continue; // also drops legacy `{ rating: null }` entries
    ratings[id] = { rating, dateRated: cleanTimestamp(entry?.dateRated) || nowIso() };
    count += 1;
  }
  return ratings;
}

export function cleanCollectionId(value) {
  if (typeof value === 'number' && Number.isInteger(value)) value = String(value);
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(value) ? value : null;
}

export function sanitizeCollections(value) {
  if (!Array.isArray(value)) return [];
  const seenIds = new Set();
  const seenNames = new Set();
  const result = [];
  for (const raw of value) {
    if (result.length >= LIMITS.collections) break;
    if (!isObject(raw)) continue;
    const id = cleanCollectionId(raw.id);
    const name = cleanString(raw.name, LIMITS.collectionName);
    if (!id || !name || seenIds.has(id) || seenNames.has(name.toLowerCase())) continue;
    seenIds.add(id);
    seenNames.add(name.toLowerCase());
    const createdAt = cleanTimestamp(raw.createdAt) || nowIso();
    result.push({
      id,
      name,
      description: cleanString(raw.description, LIMITS.collectionDescription),
      movies: sanitizeSavedMovies(raw.movies, LIMITS.collectionMovies),
      createdAt,
      updatedAt: cleanTimestamp(raw.updatedAt) || createdAt,
    });
  }
  return result;
}

export function sanitizeSearchHistory(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const result = [];
  for (const raw of value) {
    if (result.length >= LIMITS.searchHistory) break;
    const query = cleanString(typeof raw === 'string' ? raw : raw?.query, LIMITS.searchQuery);
    if (!query || seen.has(query.toLowerCase())) continue;
    seen.add(query.toLowerCase());
    result.push({ query, date: cleanTimestamp(raw?.date) || nowIso() });
  }
  return result;
}

export const THEMES = ['dark', 'light', 'system'];
export const VIEW_MODES = ['grid', 'list'];

export function sanitizeTheme(value) {
  return THEMES.includes(value) ? value : 'dark';
}

export function defaultPreferences(detectedRegion = 'US') {
  return {
    familyMode: true,
    region: detectedRegion,
    defaultView: 'grid',
    saveSearchHistory: true,
    heroAutoplay: true,
  };
}

export function sanitizePreferences(value, detectedRegion = 'US') {
  const defaults = defaultPreferences(detectedRegion);
  if (!isObject(value)) return defaults;
  return {
    // The legacy `showAdultContent` flag (never exposed in the old UI) maps onto family mode.
    familyMode:
      typeof value.familyMode === 'boolean'
        ? value.familyMode
        : typeof value.showAdultContent === 'boolean'
          ? !value.showAdultContent
          : defaults.familyMode,
    region: isSupportedRegion(value.region) ? value.region : defaults.region,
    defaultView: VIEW_MODES.includes(value.defaultView) ? value.defaultView : defaults.defaultView,
    saveSearchHistory:
      typeof value.saveSearchHistory === 'boolean' ? value.saveSearchHistory : defaults.saveSearchHistory,
    heroAutoplay: typeof value.heroAutoplay === 'boolean' ? value.heroAutoplay : defaults.heroAutoplay,
  };
}
