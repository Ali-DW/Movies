import { describe, expect, it } from 'vitest';
import {
  LIMITS,
  cleanCollectionId,
  cleanMovieId,
  cleanRating,
  cleanTimestamp,
  sanitizeCollections,
  sanitizeMovie,
  sanitizePreferences,
  sanitizeRatings,
  sanitizeSavedMovies,
  sanitizeSearchHistory,
  sanitizeTheme,
  sanitizeWatched,
} from './validate';

describe('primitive cleaners', () => {
  it('accepts only positive integer movie ids', () => {
    expect(cleanMovieId(550)).toBe(550);
    expect(cleanMovieId('550')).toBe(550);
    expect(cleanMovieId('550abc')).toBeNull();
    expect(cleanMovieId(-1)).toBeNull();
    expect(cleanMovieId(1.5)).toBeNull();
    expect(cleanMovieId('__proto__')).toBeNull();
  });

  it('accepts whole ratings from 1 to 10', () => {
    expect(cleanRating(7)).toBe(7);
    expect(cleanRating('10')).toBe(10);
    expect(cleanRating(0)).toBeNull();
    expect(cleanRating(11)).toBeNull();
    expect(cleanRating(7.5)).toBeNull();
    expect(cleanRating(null)).toBeNull();
  });

  it('normalises timestamps and rejects nonsense dates', () => {
    expect(cleanTimestamp('2024-03-01T12:00:00Z')).toBe('2024-03-01T12:00:00.000Z');
    expect(cleanTimestamp('not a date')).toBeNull();
    expect(cleanTimestamp('1970-01-01T00:00:00Z')).toBeNull();
    expect(cleanTimestamp('2999-01-01T00:00:00Z')).toBeNull();
    expect(cleanTimestamp({})).toBeNull();
  });

  it('only allows simple collection ids', () => {
    expect(cleanCollectionId('1699999999999')).toBe('1699999999999');
    expect(cleanCollectionId(1699999999999)).toBe('1699999999999');
    expect(cleanCollectionId('a-b_C9')).toBe('a-b_C9');
    expect(cleanCollectionId('../etc')).toBeNull();
    expect(cleanCollectionId('<img src=x>')).toBeNull();
  });

  it('falls back to the dark theme', () => {
    expect(sanitizeTheme('light')).toBe('light');
    expect(sanitizeTheme('system')).toBe('system');
    expect(sanitizeTheme('neon')).toBe('dark');
    expect(sanitizeTheme(null)).toBe('dark');
  });
});

describe('sanitizeMovie', () => {
  it('reduces a TMDB object to the stored fields', () => {
    const stored = sanitizeMovie({
      id: 27205,
      title: '  Inception  ',
      poster_path: '/abc123.jpg',
      backdrop_path: '/def456.jpg',
      vote_average: 8.369,
      vote_count: 37000,
      release_date: '2010-07-15',
      overview: 'Dreams within dreams.',
      genres: [{ id: 28, name: 'Action' }, { id: 878, name: 'Science Fiction' }],
      runtime: 148,
      budget: 160000000,
      tagline: 'Your mind is the scene of the crime.',
    });
    expect(stored).toEqual({
      id: 27205,
      title: 'Inception',
      poster_path: '/abc123.jpg',
      backdrop_path: '/def456.jpg',
      vote_average: 8.4,
      vote_count: 37000,
      release_date: '2010-07-15',
      overview: 'Dreams within dreams.',
      genre_ids: [28, 878],
      runtime: 148,
    });
  });

  it('drops unsafe image paths and bad values', () => {
    const stored = sanitizeMovie({
      id: 1,
      title: 'X',
      poster_path: 'javascript:alert(1)',
      backdrop_path: '//evil.example/x.jpg',
      vote_average: 99,
      release_date: '2010-07-15T00:00:00Z',
      runtime: -5,
    });
    expect(stored.poster_path).toBeNull();
    expect(stored.backdrop_path).toBeNull();
    expect(stored.vote_average).toBe(10);
    expect(stored.release_date).toBeNull();
    expect(stored.runtime).toBeNull();
  });

  it('treats a zero runtime (TMDB for "unknown") as unknown', () => {
    expect(sanitizeMovie({ id: 1, title: 'Upcoming', runtime: 0 }).runtime).toBeNull();
    expect(sanitizeMovie({ id: 1, title: 'Epic', runtime: 5000 }).runtime).toBe(1000);
  });

  it('rejects entries without an id or title', () => {
    expect(sanitizeMovie({ id: 1 })).toBeNull();
    expect(sanitizeMovie({ title: 'No id' })).toBeNull();
    expect(sanitizeMovie(null)).toBeNull();
  });

  it('caps long text', () => {
    const stored = sanitizeMovie({ id: 1, title: 'T'.repeat(1000), overview: 'O'.repeat(5000) });
    expect(stored.title).toHaveLength(LIMITS.title);
    expect(stored.overview).toHaveLength(LIMITS.overview);
  });
});

describe('lists', () => {
  it('dedupes saved movies and keeps their added date', () => {
    const list = sanitizeSavedMovies([
      { id: 1, title: 'One', dateAdded: '2024-01-02T00:00:00.000Z' },
      { id: 1, title: 'One again' },
      { id: 2, title: 'Two' },
      'garbage',
    ]);
    expect(list.map((movie) => movie.id)).toEqual([1, 2]);
    expect(list[0].dateAdded).toBe('2024-01-02T00:00:00.000Z');
    expect(typeof list[1].dateAdded).toBe('string');
  });

  it('keeps legacy watched fields', () => {
    const [entry] = sanitizeWatched([{ id: 5, title: 'Five', watchedDate: '2023-05-01T10:00:00.000Z', userRating: 9 }]);
    expect(entry.watchedDate).toBe('2023-05-01T10:00:00.000Z');
    expect(entry.userRating).toBe(9);
  });

  it('drops invalid ratings, including legacy null entries', () => {
    const ratings = sanitizeRatings({
      550: { rating: 8, dateRated: '2024-01-01T00:00:00.000Z' },
      551: { rating: null },
      552: 7,
      abc: { rating: 5 },
      553: { rating: 12 },
    });
    expect(ratings).toEqual({
      550: { rating: 8, dateRated: '2024-01-01T00:00:00.000Z' },
      552: { rating: 7, dateRated: expect.any(String) },
    });
  });

  it('cleans collections and skips duplicate ids or names', () => {
    const collections = sanitizeCollections([
      { id: 'a', name: ' Mind  benders ', description: 'Twisty', movies: [{ id: 1, title: 'One' }, { id: 1, title: 'Dup' }] },
      { id: 'a', name: 'Duplicate id' },
      { id: 'b', name: 'MIND BENDERS' },
      { id: 'c', name: '' },
      { id: 'd', name: 'Comfort' },
    ]);
    expect(collections.map((collection) => collection.name)).toEqual(['Mind benders', 'Comfort']);
    expect(collections[0].movies).toHaveLength(1);
  });

  it('accepts legacy string search history and dedupes case-insensitively', () => {
    const history = sanitizeSearchHistory(['Dune', { query: 'dune' }, { query: 'Alien', date: '2024-02-01T00:00:00.000Z' }]);
    expect(history.map((item) => item.query)).toEqual(['Dune', 'Alien']);
  });
});

describe('sanitizePreferences', () => {
  it('fills defaults, with family mode on', () => {
    expect(sanitizePreferences(null, 'GB')).toEqual({
      familyMode: true,
      region: 'GB',
      defaultView: 'grid',
      saveSearchHistory: true,
      heroAutoplay: true,
    });
  });

  it('maps the legacy showAdultContent flag onto family mode', () => {
    expect(sanitizePreferences({ showAdultContent: true }).familyMode).toBe(false);
    expect(sanitizePreferences({ showAdultContent: false }).familyMode).toBe(true);
    expect(sanitizePreferences({ showAdultContent: true, familyMode: true }).familyMode).toBe(true);
  });

  it('ignores unsupported values', () => {
    const prefs = sanitizePreferences({ region: 'XX', defaultView: 'table', heroAutoplay: 'yes' }, 'US');
    expect(prefs.region).toBe('US');
    expect(prefs.defaultView).toBe('grid');
    expect(prefs.heroAutoplay).toBe(true);
  });
});
