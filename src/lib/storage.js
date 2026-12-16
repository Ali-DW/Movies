/**
 * The user's library: favourites, watchlist, watched history, ratings,
 * collections and preferences. Everything lives in localStorage — nothing
 * is sent to a server.
 *
 * Storage keys and record shapes are unchanged from the original app, so
 * existing data keeps working after the upgrade. All data passes through the
 * sanitisers in ./validate.js on the way in.
 *
 * Components read through `useStore(selector)` (useSyncExternalStore), so
 * every card, counter and page stays in sync — including across tabs.
 */
import { useSyncExternalStore } from 'react';
import { genreName } from './genres';
import { detectRegion } from './regions';
import {
  LIMITS,
  cleanMovieId,
  cleanRating,
  cleanString,
  cleanTimestamp,
  defaultPreferences,
  sanitizeCollections,
  sanitizeMovie,
  sanitizePreferences,
  sanitizeRatings,
  sanitizeSavedMovies,
  sanitizeSearchHistory,
  sanitizeTheme,
  sanitizeWatched,
} from './validate';

export const STORAGE_KEYS = {
  favorites: 'moviehub-favorites',
  collections: 'moviehub-collections',
  watched: 'moviehub-watched',
  watchlist: 'moviehub-watchlist',
  ratings: 'moviehub-user-ratings',
  theme: 'moviehub-theme',
  preferences: 'moviehub-preferences',
  searchHistory: 'moviehub-search-history',
};

const SLICE_BY_KEY = Object.fromEntries(Object.entries(STORAGE_KEYS).map(([slice, key]) => [key, slice]));

const hasStorage = () => {
  try {
    return typeof window !== 'undefined' && Boolean(window.localStorage);
  } catch {
    return false;
  }
};

function readRaw(key) {
  if (!hasStorage()) return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function readJSON(key, fallback) {
  const raw = readRaw(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

let persistErrorHandler = null;
/** Lets the UI surface "storage is full" errors (e.g. via a toast). */
export function onPersistError(handler) {
  persistErrorHandler = handler;
}

function persist(slice, value) {
  if (!hasStorage()) return;
  try {
    const key = STORAGE_KEYS[slice];
    if (slice === 'theme') window.localStorage.setItem(key, value); // raw string, as before
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Could not save ${slice}:`, error);
    persistErrorHandler?.(error);
  }
}

function loadSlice(slice) {
  const key = STORAGE_KEYS[slice];
  switch (slice) {
    case 'favorites':
    case 'watchlist':
      return sanitizeSavedMovies(readJSON(key, []));
    case 'watched':
      return sanitizeWatched(readJSON(key, []));
    case 'ratings':
      return sanitizeRatings(readJSON(key, {}));
    case 'collections':
      return sanitizeCollections(readJSON(key, []));
    case 'preferences':
      return sanitizePreferences(readJSON(key, null), detectRegion());
    case 'searchHistory':
      return sanitizeSearchHistory(readJSON(key, []));
    case 'theme':
      return sanitizeTheme(readRaw(key));
    default:
      return undefined;
  }
}

/** Ratings used to live only on watched entries; make the ratings map the single source of truth. */
function migrateRatings(watched, ratings) {
  let next = ratings;
  for (const entry of watched) {
    if (entry.userRating && !next[entry.id]) {
      if (next === ratings) next = { ...ratings };
      next[entry.id] = { rating: entry.userRating, dateRated: entry.watchedDate };
    }
  }
  return next;
}

function loadState() {
  const watched = loadSlice('watched');
  return {
    favorites: loadSlice('favorites'),
    watchlist: loadSlice('watchlist'),
    watched,
    ratings: migrateRatings(watched, loadSlice('ratings')),
    collections: loadSlice('collections'),
    preferences: loadSlice('preferences'),
    searchHistory: loadSlice('searchHistory'),
    theme: loadSlice('theme'),
  };
}

let state = loadState();
const listeners = new Set();

function emit() {
  listeners.forEach((listener) => listener());
}

function commit(patch) {
  state = { ...state, ...patch };
  for (const [slice, value] of Object.entries(patch)) persist(slice, value);
  emit();
}

export function getState() {
  return state;
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === null) {
      state = loadState();
      emit();
      return;
    }
    const slice = SLICE_BY_KEY[event.key];
    if (!slice) return;
    state = { ...state, [slice]: loadSlice(slice) };
    if (slice === 'watched') state.ratings = migrateRatings(state.watched, state.ratings);
    emit();
  });
}

/** Subscribe to a slice of the store. The selector must return stable values. */
export function useStore(selector) {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(state),
  );
}

/* ── Fast lookups ────────────────────────────────────────────────────────── */

let indexCache = { source: null, value: null };
function indexes(source) {
  if (indexCache.source !== source) {
    indexCache = {
      source,
      value: {
        favorites: new Set(source.favorites.map((movie) => movie.id)),
        watchlist: new Set(source.watchlist.map((movie) => movie.id)),
        watched: new Set(source.watched.map((movie) => movie.id)),
      },
    };
  }
  return indexCache.value;
}

export function useMovieStatus(id) {
  const isFavorite = useStore((s) => indexes(s).favorites.has(id));
  const inWatchlist = useStore((s) => indexes(s).watchlist.has(id));
  const isWatched = useStore((s) => indexes(s).watched.has(id));
  const rating = useStore((s) => s.ratings[id]?.rating ?? null);
  return { isFavorite, inWatchlist, isWatched, rating };
}

export const useFavorites = () => useStore((s) => s.favorites);
export const useWatchlist = () => useStore((s) => s.watchlist);
export const useWatched = () => useStore((s) => s.watched);
export const useRatings = () => useStore((s) => s.ratings);
export const useCollections = () => useStore((s) => s.collections);
export const usePreferences = () => useStore((s) => s.preferences);
export const useThemePreference = () => useStore((s) => s.theme);
export const useSearchHistory = () => useStore((s) => s.searchHistory);

export function useCollection(id) {
  return useStore((s) => s.collections.find((collection) => collection.id === id) ?? null);
}

/* ── Undo support ────────────────────────────────────────────────────────── */

const MOVIE_SLICES = ['favorites', 'watchlist', 'watched'];

function captureMovie(id) {
  const snapshot = { id, rating: state.ratings[id] ?? null };
  for (const slice of MOVIE_SLICES) {
    const index = state[slice].findIndex((movie) => movie.id === id);
    snapshot[slice] = index < 0 ? null : { item: state[slice][index], index };
  }
  return snapshot;
}

/** Restores one movie's library state exactly, without touching other movies. */
function restoreMovie(snapshot) {
  const patch = {};
  for (const slice of MOVIE_SLICES) {
    const list = state[slice];
    const currentIndex = list.findIndex((movie) => movie.id === snapshot.id);
    const saved = snapshot[slice];
    let next = list;
    if (saved && currentIndex >= 0) next = list.map((movie, i) => (i === currentIndex ? saved.item : movie));
    else if (saved) {
      next = [...list];
      next.splice(Math.min(saved.index, list.length), 0, saved.item);
    } else if (currentIndex >= 0) next = list.filter((movie) => movie.id !== snapshot.id);
    if (next !== list) patch[slice] = next;
  }
  const currentRating = state.ratings[snapshot.id] ?? null;
  if (currentRating !== snapshot.rating) {
    const ratings = { ...state.ratings };
    if (snapshot.rating) ratings[snapshot.id] = snapshot.rating;
    else delete ratings[snapshot.id];
    patch.ratings = ratings;
  }
  if (Object.keys(patch).length) commit(patch);
}

const now = () => new Date().toISOString();

/* ── Favorites & watchlist ───────────────────────────────────────────────── */

function addTo(slice, movie) {
  const stored = sanitizeMovie(movie);
  if (!stored) return null;
  if (indexes(state)[slice].has(stored.id)) return null;
  const snapshot = captureMovie(stored.id);
  commit({ [slice]: [...state[slice], { ...stored, dateAdded: now() }] });
  return () => restoreMovie(snapshot);
}

function removeFrom(slice, movieId) {
  const id = cleanMovieId(movieId);
  if (!id || !indexes(state)[slice].has(id)) return null;
  const snapshot = captureMovie(id);
  commit({ [slice]: state[slice].filter((movie) => movie.id !== id) });
  return () => restoreMovie(snapshot);
}

/** Each mutating action returns an `undo` function (or null when nothing changed). */
export const addToFavorites = (movie) => addTo('favorites', movie);
export const removeFromFavorites = (id) => removeFrom('favorites', id);
export const addToWatchlist = (movie) => addTo('watchlist', movie);
export const removeFromWatchlist = (id) => removeFrom('watchlist', id);

export function isFavorite(id) {
  return indexes(state).favorites.has(id);
}
export function isInWatchlist(id) {
  return indexes(state).watchlist.has(id);
}
export function isWatched(id) {
  return indexes(state).watched.has(id);
}
export function getUserRating(id) {
  return state.ratings[id]?.rating ?? null;
}

/* ── Watched & ratings ───────────────────────────────────────────────────── */

/**
 * Marks a movie as watched. Like the original app, this removes it from the
 * watchlist. `rating` (1–10) is optional.
 */
export function markAsWatched(movie, { rating, watchedDate } = {}) {
  const stored = sanitizeMovie(movie);
  if (!stored) return null;
  const snapshot = captureMovie(stored.id);
  const ratingValue = cleanRating(rating);
  const existing = state.watched.find((entry) => entry.id === stored.id);

  const entry = {
    ...existing,
    ...stored,
    runtime: stored.runtime ?? existing?.runtime ?? null,
    watchedDate: cleanTimestamp(watchedDate) || existing?.watchedDate || now(),
    userRating: ratingValue ?? state.ratings[stored.id]?.rating ?? null,
  };

  const patch = {
    watched: existing
      ? state.watched.map((item) => (item.id === stored.id ? entry : item))
      : [...state.watched, entry],
  };
  if (indexes(state).watchlist.has(stored.id)) {
    patch.watchlist = state.watchlist.filter((item) => item.id !== stored.id);
  }
  if (ratingValue) patch.ratings = { ...state.ratings, [stored.id]: { rating: ratingValue, dateRated: now() } };

  commit(patch);
  return () => restoreMovie(snapshot);
}

/** Removes a movie from the watched history, together with its rating. */
export function removeFromWatched(movieId) {
  const id = cleanMovieId(movieId);
  if (!id || !indexes(state).watched.has(id)) return null;
  const snapshot = captureMovie(id);
  const patch = { watched: state.watched.filter((movie) => movie.id !== id) };
  if (state.ratings[id]) {
    const ratings = { ...state.ratings };
    delete ratings[id];
    patch.ratings = ratings;
  }
  commit(patch);
  return () => restoreMovie(snapshot);
}

export function setWatchedDate(movieId, date) {
  const id = cleanMovieId(movieId);
  const timestamp = cleanTimestamp(date);
  if (!id || !timestamp || !indexes(state).watched.has(id)) return null;
  const snapshot = captureMovie(id);
  commit({ watched: state.watched.map((movie) => (movie.id === id ? { ...movie, watchedDate: timestamp } : movie)) });
  return () => restoreMovie(snapshot);
}

/**
 * Rates a movie 1–10, or removes the rating with `null`.
 * Rating an unwatched movie marks it as watched (original behaviour).
 */
export function rateMovie(movie, rating) {
  const stored = sanitizeMovie(movie);
  if (!stored) return null;
  const value = rating === null ? null : cleanRating(rating);
  if (rating !== null && !value) return null;
  const snapshot = captureMovie(stored.id);

  if (value && !indexes(state).watched.has(stored.id)) {
    markAsWatched(stored, { rating: value });
    return () => restoreMovie(snapshot);
  }

  const ratings = { ...state.ratings };
  if (value) ratings[stored.id] = { rating: value, dateRated: now() };
  else delete ratings[stored.id];

  commit({
    ratings,
    watched: state.watched.map((entry) => (entry.id === stored.id ? { ...entry, userRating: value } : entry)),
  });
  return () => restoreMovie(snapshot);
}

/**
 * Fills in details we only learn on the movie page (runtime, genres,
 * backdrop) for any saved copies of the movie. Improves stats over time.
 */
export function enrichSavedMovie(details) {
  const fresh = sanitizeMovie(details);
  if (!fresh) return;
  const merge = (entry) => {
    if (entry.id !== fresh.id) return entry;
    const next = {
      ...entry,
      runtime: entry.runtime || fresh.runtime,
      backdrop_path: entry.backdrop_path || fresh.backdrop_path,
      genre_ids: entry.genre_ids?.length || !fresh.genre_ids.length ? entry.genre_ids : fresh.genre_ids,
      poster_path: entry.poster_path || fresh.poster_path,
    };
    const changed =
      next.runtime !== entry.runtime ||
      next.backdrop_path !== entry.backdrop_path ||
      next.genre_ids !== entry.genre_ids ||
      next.poster_path !== entry.poster_path;
    return changed ? next : entry;
  };

  const patch = {};
  for (const slice of MOVIE_SLICES) {
    const next = state[slice].map(merge);
    if (next.some((entry, i) => entry !== state[slice][i])) patch[slice] = next;
  }
  const collections = state.collections.map((collection) => {
    const movies = collection.movies.map(merge);
    return movies.some((entry, i) => entry !== collection.movies[i]) ? { ...collection, movies } : collection;
  });
  if (collections.some((collection, i) => collection !== state.collections[i])) patch.collections = collections;
  if (Object.keys(patch).length) commit(patch);
}

/* ── Collections ─────────────────────────────────────────────────────────── */

function newCollectionId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

function validateCollectionName(name, ignoreId = null) {
  const clean = cleanString(name, LIMITS.collectionName);
  if (clean.length < 2) throw new Error('Give your collection a name of at least 2 characters.');
  const taken = state.collections.some(
    (collection) => collection.id !== ignoreId && collection.name.toLowerCase() === clean.toLowerCase(),
  );
  if (taken) throw new Error('You already have a collection with this name.');
  return clean;
}

export function getCollections() {
  return state.collections;
}

export function getCollectionById(id) {
  return state.collections.find((collection) => collection.id === id) ?? null;
}

export function createCollection(name, description = '') {
  const collection = {
    id: newCollectionId(),
    name: validateCollectionName(name),
    description: cleanString(description, LIMITS.collectionDescription),
    movies: [],
    createdAt: now(),
    updatedAt: now(),
  };
  commit({ collections: [...state.collections, collection] });
  return collection;
}

export function updateCollection(id, { name, description }) {
  const collection = getCollectionById(id);
  if (!collection) throw new Error('That collection no longer exists.');
  const updated = {
    ...collection,
    name: name === undefined ? collection.name : validateCollectionName(name, id),
    description:
      description === undefined ? collection.description : cleanString(description, LIMITS.collectionDescription),
    updatedAt: now(),
  };
  commit({ collections: state.collections.map((item) => (item.id === id ? updated : item)) });
  return updated;
}

function restoreCollection(saved, index) {
  const exists = state.collections.some((collection) => collection.id === saved.id);
  if (exists) {
    commit({ collections: state.collections.map((collection) => (collection.id === saved.id ? saved : collection)) });
  } else {
    const collections = [...state.collections];
    collections.splice(Math.min(index, collections.length), 0, saved);
    commit({ collections });
  }
}

export function deleteCollection(id) {
  const index = state.collections.findIndex((collection) => collection.id === id);
  if (index < 0) return null;
  const saved = state.collections[index];
  commit({ collections: state.collections.filter((collection) => collection.id !== id) });
  return () => restoreCollection(saved, index);
}

export function isMovieInCollection(collectionId, movieId) {
  return Boolean(getCollectionById(collectionId)?.movies.some((movie) => movie.id === movieId));
}

export function addMovieToCollection(collectionId, movie) {
  const index = state.collections.findIndex((collection) => collection.id === collectionId);
  const stored = sanitizeMovie(movie);
  if (index < 0 || !stored) return null;
  const saved = state.collections[index];
  if (saved.movies.some((item) => item.id === stored.id)) return null;
  if (saved.movies.length >= LIMITS.collectionMovies) throw new Error('This collection is full.');
  const updated = { ...saved, movies: [...saved.movies, { ...stored, dateAdded: now() }], updatedAt: now() };
  commit({ collections: state.collections.map((collection, i) => (i === index ? updated : collection)) });
  return () => restoreCollection(saved, index);
}

export function removeMovieFromCollection(collectionId, movieId) {
  const index = state.collections.findIndex((collection) => collection.id === collectionId);
  if (index < 0) return null;
  const saved = state.collections[index];
  if (!saved.movies.some((movie) => movie.id === movieId)) return null;
  const updated = { ...saved, movies: saved.movies.filter((movie) => movie.id !== movieId), updatedAt: now() };
  commit({ collections: state.collections.map((collection, i) => (i === index ? updated : collection)) });
  return () => restoreCollection(saved, index);
}

/* ── Preferences, theme, search history ──────────────────────────────────── */

export function setPreference(key, value) {
  const next = sanitizePreferences({ ...state.preferences, [key]: value }, state.preferences.region);
  if (next[key] !== value) return; // invalid value: keep the current setting
  commit({ preferences: next });
}

export function setTheme(theme) {
  commit({ theme: sanitizeTheme(theme) });
}

export function addToSearchHistory(query) {
  const clean = cleanString(query, LIMITS.searchQuery);
  if (!clean || !state.preferences.saveSearchHistory) return;
  const rest = state.searchHistory.filter((item) => item.query.toLowerCase() !== clean.toLowerCase());
  commit({ searchHistory: [{ query: clean, date: now() }, ...rest].slice(0, LIMITS.searchHistory) });
}

export function removeFromSearchHistory(query) {
  commit({ searchHistory: state.searchHistory.filter((item) => item.query !== query) });
}

export function clearSearchHistory() {
  commit({ searchHistory: [] });
}

/* ── Statistics ──────────────────────────────────────────────────────────── */

/**
 * Total runtime of a list of movies. Movies whose runtime is not known yet count
 * as the average of the known ones, so `exact` says whether it is an estimate.
 */
export function estimateRuntime(movies) {
  const known = movies.filter((movie) => movie.runtime > 0);
  const knownMinutes = known.reduce((sum, movie) => sum + movie.runtime, 0);
  const minutes = known.length ? Math.round((knownMinutes / known.length) * movies.length) : 0;
  return { minutes, known: known.length, exact: known.length === movies.length };
}

export function computeStats({ favorites, watchlist, watched, ratings, collections }, today = new Date()) {
  const ratingValues = Object.values(ratings).map((entry) => entry.rating);
  const ratingDistribution = Array.from({ length: 10 }, (_, i) => ({
    rating: i + 1,
    count: ratingValues.filter((value) => value === i + 1).length,
  }));

  const knownRuntimes = watched.filter((movie) => movie.runtime > 0);
  const watchedMinutes = knownRuntimes.reduce((sum, movie) => sum + movie.runtime, 0);

  const genreCounts = new Map();
  const counted = new Set();
  for (const movie of [...watched, ...favorites]) {
    if (counted.has(movie.id)) continue;
    counted.add(movie.id);
    for (const id of movie.genre_ids || []) genreCounts.set(id, (genreCounts.get(id) || 0) + 1);
  }
  const topGenres = [...genreCounts.entries()]
    .map(([id, count]) => ({ id, name: genreName(id), count }))
    .filter((genre) => genre.name)
    .sort((a, b) => b.count - a.count);

  const months = Array.from({ length: 12 }, (_, i) => {
    const date = new Date(today.getFullYear(), today.getMonth() - (11 - i), 1);
    return { key: `${date.getFullYear()}-${date.getMonth()}`, date, count: 0 };
  });
  const monthIndex = new Map(months.map((month, i) => [month.key, i]));
  for (const movie of watched) {
    const date = new Date(movie.watchedDate);
    const index = monthIndex.get(`${date.getFullYear()}-${date.getMonth()}`);
    if (index !== undefined) months[index].count += 1;
  }

  const decadeCounts = new Map();
  for (const movie of watched) {
    const year = Number.parseInt(movie.release_date?.slice(0, 4), 10);
    if (!Number.isFinite(year)) continue;
    const decade = Math.floor(year / 10) * 10;
    decadeCounts.set(decade, (decadeCounts.get(decade) || 0) + 1);
  }
  const decades = [...decadeCounts.entries()]
    .map(([decade, count]) => ({ decade, count }))
    .sort((a, b) => a.decade - b.decade);

  return {
    totalFavorites: favorites.length,
    totalWatchlist: watchlist.length,
    totalWatched: watched.length,
    totalCollections: collections.length,
    totalMoviesInCollections: collections.reduce((sum, collection) => sum + collection.movies.length, 0),
    totalRated: ratingValues.length,
    averageUserRating: ratingValues.length
      ? Math.round((ratingValues.reduce((sum, value) => sum + value, 0) / ratingValues.length) * 10) / 10
      : 0,
    ratingDistribution,
    watchedMinutes,
    watchedWithRuntime: knownRuntimes.length,
    topGenres,
    months,
    decades,
  };
}

export function useStats() {
  const favorites = useFavorites();
  const watchlist = useWatchlist();
  const watched = useWatched();
  const ratings = useRatings();
  const collections = useCollections();
  return { favorites, watchlist, watched, ratings, collections };
}

/* ── Backup: export, import, reset ───────────────────────────────────────── */

export function exportUserData() {
  return JSON.stringify(
    {
      app: 'YML',
      version: 2,
      exportDate: now(),
      favorites: state.favorites,
      watchlist: state.watchlist,
      watched: state.watched,
      ratings: state.ratings,
      collections: state.collections,
      preferences: state.preferences,
      searchHistory: state.searchHistory,
      theme: state.theme,
    },
    null,
    2,
  );
}

const IMPORTABLE = ['favorites', 'watchlist', 'watched', 'ratings', 'collections', 'preferences', 'searchHistory'];

/**
 * Validates a backup file (from this version or the original app) without
 * changing anything. Throws a friendly error when the file is unusable.
 */
export function parseBackup(text) {
  if (typeof text !== 'string' || !text.trim()) throw new Error('That file is empty.');
  if (text.length > LIMITS.importBytes) throw new Error('That file is too large to be a YML backup.');
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("That file isn't valid JSON.");
  }
  if (!data || typeof data !== 'object' || Array.isArray(data) || !IMPORTABLE.some((key) => key in data)) {
    throw new Error("This doesn't look like a YML backup file.");
  }

  const watched = sanitizeWatched(data.watched);
  const parsed = {
    favorites: sanitizeSavedMovies(data.favorites),
    watchlist: sanitizeSavedMovies(data.watchlist),
    watched,
    ratings: migrateRatings(watched, sanitizeRatings(data.ratings)),
    collections: sanitizeCollections(data.collections),
    searchHistory: sanitizeSearchHistory(data.searchHistory),
    preferences: 'preferences' in data ? sanitizePreferences(data.preferences, state.preferences.region) : null,
  };
  parsed.summary = {
    favorites: parsed.favorites.length,
    watchlist: parsed.watchlist.length,
    watched: parsed.watched.length,
    ratings: Object.keys(parsed.ratings).length,
    collections: parsed.collections.length,
  };
  return parsed;
}

function mergeById(current, incoming) {
  const ids = new Set(current.map((item) => item.id));
  return [...current, ...incoming.filter((item) => !ids.has(item.id))];
}

/** Applies a parsed backup. `merge` keeps existing data and adds what is new; `replace` overwrites. */
export function importUserData(parsed, mode = 'merge') {
  if (mode === 'replace') {
    const patch = {
      favorites: parsed.favorites,
      watchlist: parsed.watchlist,
      watched: parsed.watched,
      ratings: parsed.ratings,
      collections: parsed.collections,
      searchHistory: parsed.searchHistory,
    };
    if (parsed.preferences) patch.preferences = parsed.preferences;
    commit(patch);
    return;
  }

  const collections = [...state.collections];
  for (const incoming of parsed.collections) {
    const sameId = collections.findIndex((collection) => collection.id === incoming.id);
    if (sameId >= 0) {
      const target = collections[sameId];
      const movies = mergeById(target.movies, incoming.movies).slice(0, LIMITS.collectionMovies);
      collections[sameId] = { ...target, movies, updatedAt: now() };
      continue;
    }
    let name = incoming.name;
    const taken = (candidate) => collections.some((c) => c.name.toLowerCase() === candidate.toLowerCase());
    for (let n = 2; taken(name) && n < 100; n += 1) {
      name = `${incoming.name.slice(0, LIMITS.collectionName - 5)} (${n})`;
    }
    if (collections.length < LIMITS.collections) collections.push({ ...incoming, name });
  }

  const ratings = { ...parsed.ratings, ...state.ratings };
  const watched = mergeById(state.watched, parsed.watched);
  const watchedIds = new Set(watched.map((movie) => movie.id));

  commit({
    favorites: mergeById(state.favorites, parsed.favorites).slice(0, LIMITS.list),
    watchlist: mergeById(state.watchlist, parsed.watchlist)
      .filter((movie) => !watchedIds.has(movie.id))
      .slice(0, LIMITS.list),
    watched: watched.slice(0, LIMITS.list),
    ratings,
    collections,
    searchHistory: sanitizeSearchHistory([...state.searchHistory, ...parsed.searchHistory]),
  });
}

export function clearAllUserData() {
  if (hasStorage()) {
    for (const key of Object.values(STORAGE_KEYS)) {
      try {
        window.localStorage.removeItem(key);
      } catch {
        /* ignore */
      }
    }
  }
  state = {
    favorites: [],
    watchlist: [],
    watched: [],
    ratings: {},
    collections: [],
    preferences: defaultPreferences(detectRegion()),
    searchHistory: [],
    theme: 'dark',
  };
  emit();
}

/** Test helper: reload state from localStorage. */
export function __reloadForTests() {
  state = loadState();
  indexCache = { source: null, value: null };
  emit();
}
