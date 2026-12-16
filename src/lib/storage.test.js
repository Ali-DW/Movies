import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  STORAGE_KEYS,
  __reloadForTests,
  addMovieToCollection,
  addToFavorites,
  addToSearchHistory,
  addToWatchlist,
  clearAllUserData,
  computeStats,
  createCollection,
  deleteCollection,
  enrichSavedMovie,
  estimateRuntime,
  exportUserData,
  getState,
  importUserData,
  markAsWatched,
  onPersistError,
  parseBackup,
  rateMovie,
  removeFromFavorites,
  removeFromWatched,
  removeFromWatchlist,
  setPreference,
  setTheme,
  setWatchedDate,
  updateCollection,
} from './storage';

const dune = { id: 438631, title: 'Dune', poster_path: '/dune.jpg', release_date: '2021-09-15', genre_ids: [878, 12] };
const inception = { id: 27205, title: 'Inception', poster_path: '/inception.jpg', release_date: '2010-07-15', runtime: 148 };
const heat = { id: 949, title: 'Heat', release_date: '1995-12-15', genre_ids: [80, 18], runtime: 170 };

const stored = (key) => JSON.parse(window.localStorage.getItem(key));

function seed(values) {
  for (const [key, value] of Object.entries(values)) {
    window.localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  }
  __reloadForTests();
}

beforeEach(() => {
  window.localStorage.clear();
  __reloadForTests();
});

describe('loading data from the original app', () => {
  it('reads the legacy keys and migrates ratings stored on watched entries', () => {
    seed({
      [STORAGE_KEYS.favorites]: [{ ...dune, dateAdded: '2024-01-01T00:00:00.000Z' }],
      [STORAGE_KEYS.watched]: [{ ...heat, watchedDate: '2024-02-01T00:00:00.000Z', userRating: 9 }],
      [STORAGE_KEYS.ratings]: { 27205: { rating: null } },
      [STORAGE_KEYS.collections]: [{ id: 1700000000000, name: 'Crime', movies: [heat], createdAt: '2024-01-01T00:00:00.000Z' }],
      [STORAGE_KEYS.theme]: 'light',
      [STORAGE_KEYS.searchHistory]: ['heat', 'dune'],
    });
    const state = getState();
    expect(state.favorites.map((movie) => movie.id)).toEqual([dune.id]);
    expect(state.ratings).toEqual({ [heat.id]: { rating: 9, dateRated: '2024-02-01T00:00:00.000Z' } });
    expect(state.collections[0]).toMatchObject({ id: '1700000000000', name: 'Crime' });
    expect(state.theme).toBe('light');
    expect(state.searchHistory.map((item) => item.query)).toEqual(['heat', 'dune']);
  });

  it('survives corrupted storage', () => {
    seed({ [STORAGE_KEYS.favorites]: '{not json', [STORAGE_KEYS.watchlist]: '{"a":1}', [STORAGE_KEYS.theme]: '<script>' });
    const state = getState();
    expect(state.favorites).toEqual([]);
    expect(state.watchlist).toEqual([]);
    expect(state.theme).toBe('dark');
    expect(state.preferences.familyMode).toBe(true);
  });
});

describe('favorites and watchlist', () => {
  it('adds once, persists, and undoes', () => {
    const undo = addToFavorites(dune);
    expect(addToFavorites(dune)).toBeNull();
    expect(stored(STORAGE_KEYS.favorites)).toHaveLength(1);
    expect(stored(STORAGE_KEYS.favorites)[0]).toMatchObject({ id: dune.id, title: 'Dune', dateAdded: expect.any(String) });
    undo();
    expect(getState().favorites).toEqual([]);
  });

  it('restores a removed movie at its original position', () => {
    addToWatchlist(dune);
    addToWatchlist(inception);
    addToWatchlist(heat);
    const undo = removeFromWatchlist(inception.id);
    expect(getState().watchlist.map((movie) => movie.id)).toEqual([dune.id, heat.id]);
    undo();
    expect(getState().watchlist.map((movie) => movie.id)).toEqual([dune.id, inception.id, heat.id]);
  });

  it('ignores invalid movies and unknown ids', () => {
    expect(addToFavorites({ title: 'No id' })).toBeNull();
    expect(removeFromFavorites(123)).toBeNull();
  });
});

describe('watched and ratings', () => {
  it('marking as watched removes the movie from the watchlist', () => {
    addToWatchlist(dune);
    const undo = markAsWatched(dune, { rating: 8 });
    const state = getState();
    expect(state.watchlist).toEqual([]);
    expect(state.watched[0]).toMatchObject({ id: dune.id, userRating: 8 });
    expect(state.ratings[dune.id].rating).toBe(8);

    undo();
    expect(getState().watchlist.map((movie) => movie.id)).toEqual([dune.id]);
    expect(getState().watched).toEqual([]);
    expect(getState().ratings[dune.id]).toBeUndefined();
  });

  it('rating an unwatched movie marks it as watched', () => {
    rateMovie(heat, 10);
    expect(getState().watched.map((movie) => movie.id)).toEqual([heat.id]);
    expect(getState().ratings[heat.id].rating).toBe(10);
  });

  it('changes and clears a rating without un-watching', () => {
    markAsWatched(heat, { rating: 6 });
    rateMovie(heat, 9);
    expect(getState().watched[0].userRating).toBe(9);
    rateMovie(heat, null);
    expect(getState().ratings[heat.id]).toBeUndefined();
    expect(getState().watched[0].userRating).toBeNull();
    expect(rateMovie(heat, 11)).toBeNull();
  });

  it('removing from watched also removes the rating', () => {
    markAsWatched(heat, { rating: 7 });
    const undo = removeFromWatched(heat.id);
    expect(getState().ratings[heat.id]).toBeUndefined();
    undo();
    expect(getState().ratings[heat.id].rating).toBe(7);
  });

  it('edits the watched date', () => {
    markAsWatched(heat);
    setWatchedDate(heat.id, '2024-06-01T12:00:00');
    expect(new Date(getState().watched[0].watchedDate).getMonth()).toBe(5);
    expect(setWatchedDate(heat.id, 'yesterday-ish')).toBeNull();
  });

  it('fills missing details from a details response everywhere the movie is saved', () => {
    addToWatchlist(dune);
    const { id } = createCollection('Sci-fi');
    addMovieToCollection(id, dune);
    enrichSavedMovie({ ...dune, runtime: 155, backdrop_path: '/backdrop.jpg' });
    expect(getState().watchlist[0]).toMatchObject({ runtime: 155, backdrop_path: '/backdrop.jpg' });
    expect(getState().collections[0].movies[0].runtime).toBe(155);
  });
});

describe('collections', () => {
  it('creates, renames, and rejects duplicates or short names', () => {
    const collection = createCollection('  Rainy   Sundays ', 'Comfort films');
    expect(collection.name).toBe('Rainy Sundays');
    expect(() => createCollection('rainy sundays')).toThrow(/already have/);
    expect(() => createCollection('x')).toThrow(/at least 2/);
    updateCollection(collection.id, { name: 'Rainy days' });
    expect(getState().collections[0].name).toBe('Rainy days');
  });

  it('adds movies once and undoes a delete', () => {
    const { id } = createCollection('Heist');
    addMovieToCollection(id, heat);
    expect(addMovieToCollection(id, heat)).toBeNull();
    const undo = deleteCollection(id);
    expect(getState().collections).toEqual([]);
    undo();
    expect(getState().collections[0].movies.map((movie) => movie.id)).toEqual([heat.id]);
  });
});

describe('preferences and search history', () => {
  it('validates preference values', () => {
    setPreference('defaultView', 'list');
    setPreference('defaultView', 'carousel');
    expect(getState().preferences.defaultView).toBe('list');
    setTheme('neon');
    expect(window.localStorage.getItem(STORAGE_KEYS.theme)).toBe('dark');
  });

  it('keeps the 10 most recent unique searches, unless history is off', () => {
    for (let i = 0; i < 12; i += 1) addToSearchHistory(`query ${i}`);
    addToSearchHistory('QUERY 11');
    const history = getState().searchHistory.map((item) => item.query);
    expect(history).toHaveLength(10);
    expect(history[0]).toBe('QUERY 11');

    setPreference('saveSearchHistory', false);
    addToSearchHistory('private');
    expect(getState().searchHistory.map((item) => item.query)).not.toContain('private');
  });
});

describe('statistics', () => {
  it('estimates the runtime of movies without one from the known ones', () => {
    expect(estimateRuntime([])).toEqual({ minutes: 0, known: 0, exact: true });
    expect(estimateRuntime([{ runtime: 100 }, { runtime: 140 }])).toEqual({ minutes: 240, known: 2, exact: true });
    expect(estimateRuntime([{ runtime: 100 }, { runtime: null }])).toEqual({ minutes: 200, known: 1, exact: false });
  });

  it('computes totals, distribution, months and decades', () => {
    const today = new Date(2024, 5, 15);
    const stats = computeStats(
      {
        favorites: [{ ...dune }],
        watchlist: [inception],
        watched: [
          { ...heat, watchedDate: new Date(2024, 5, 1).toISOString() },
          { ...inception, watchedDate: new Date(2023, 0, 1).toISOString(), genre_ids: [878] },
        ],
        ratings: { [heat.id]: { rating: 9 }, [inception.id]: { rating: 8 } },
        collections: [{ movies: [heat, dune] }],
      },
      today,
    );
    expect(stats).toMatchObject({
      totalFavorites: 1,
      totalWatchlist: 1,
      totalWatched: 2,
      totalMoviesInCollections: 2,
      totalRated: 2,
      averageUserRating: 8.5,
      watchedMinutes: 318,
      watchedWithRuntime: 2,
    });
    expect(stats.ratingDistribution[8]).toEqual({ rating: 9, count: 1 });
    expect(stats.months.at(-1).count).toBe(1); // June 2024; the 2023 entry is outside the 12 months
    expect(stats.decades).toEqual([
      { decade: 1990, count: 1 },
      { decade: 2010, count: 1 },
    ]);
    expect(stats.topGenres[0]).toMatchObject({ id: 878, count: 2 });
  });
});

describe('backup and restore', () => {
  it('round-trips an export', () => {
    addToFavorites(dune);
    markAsWatched(heat, { rating: 9 });
    const { id } = createCollection('Heist');
    addMovieToCollection(id, heat);
    const backup = exportUserData();

    clearAllUserData();
    expect(getState().favorites).toEqual([]);
    expect(window.localStorage.getItem(STORAGE_KEYS.favorites)).toBeNull();

    importUserData(parseBackup(backup), 'replace');
    const state = getState();
    expect(state.favorites.map((movie) => movie.id)).toEqual([dune.id]);
    expect(state.ratings[heat.id].rating).toBe(9);
    expect(state.collections[0].movies.map((movie) => movie.id)).toEqual([heat.id]);
  });

  it('reads backups from the original app', () => {
    const legacy = JSON.stringify({
      favorites: [dune],
      watchlist: [inception],
      watched: [{ ...heat, watchedDate: '2023-03-01T00:00:00.000Z', userRating: 8 }],
      ratings: {},
      collections: [{ id: 1690000000000, name: 'Crime', movies: [heat] }],
      exportDate: '2023-04-01T00:00:00.000Z',
    });
    const parsed = parseBackup(legacy);
    expect(parsed.summary).toEqual({ favorites: 1, watchlist: 1, watched: 1, ratings: 1, collections: 1 });
  });

  it('merges without duplicates and renames clashing collections', () => {
    addToFavorites(dune);
    addToWatchlist(heat);
    createCollection('Crime');
    const parsed = parseBackup(
      JSON.stringify({
        favorites: [dune, inception],
        watched: [{ ...heat, watchedDate: '2024-01-01T00:00:00.000Z' }],
        collections: [{ id: 'other', name: 'crime', movies: [heat] }],
      }),
    );
    importUserData(parsed, 'merge');
    const state = getState();
    expect(state.favorites.map((movie) => movie.id)).toEqual([dune.id, inception.id]);
    expect(state.watchlist).toEqual([]); // now watched
    expect(state.collections.map((collection) => collection.name)).toEqual(['Crime', 'crime (2)']);
  });

  it('rejects files that are not backups', () => {
    expect(() => parseBackup('')).toThrow(/empty/);
    expect(() => parseBackup('{oops')).toThrow(/valid JSON/);
    expect(() => parseBackup('[1,2,3]')).toThrow(/YML backup/);
    expect(() => parseBackup('{"hello":"world"}')).toThrow(/YML backup/);
  });

  it('ignores prototype pollution attempts', () => {
    const parsed = parseBackup('{"ratings":{"__proto__":{"rating":5},"550":{"rating":5}},"favorites":[]}');
    importUserData(parsed, 'replace');
    expect({}.rating).toBeUndefined();
    expect(Object.keys(getState().ratings)).toEqual(['550']);
  });
});

describe('storage failures', () => {
  it('reports when the browser refuses to save', () => {
    const handler = vi.fn();
    onPersistError(handler);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    addToFavorites(dune);
    expect(handler).toHaveBeenCalled();
    expect(getState().favorites).toHaveLength(1); // still usable for this session
    onPersistError(null);
  });
});
