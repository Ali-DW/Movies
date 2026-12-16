import { describe, expect, it } from 'vitest';
import { familyDiscoverParams, filterMovies, getCertification, isExplicit, isFamilyFriendly } from './contentFilter';

const movie = (overrides) => ({ id: 1, title: 'A Movie', overview: '', adult: false, ...overrides });

describe('isExplicit', () => {
  it('blocks titles TMDB flags as adult', () => {
    expect(isExplicit(movie({ adult: true }))).toBe(true);
  });

  it('blocks unflagged explicit titles by keyword', () => {
    expect(isExplicit(movie({ title: 'Some Erotic Tale' }))).toBe(true);
    expect(isExplicit(movie({ overview: 'A softcore classic' }))).toBe(true);
  });

  it('treats malformed entries as unsafe', () => {
    expect(isExplicit(null)).toBe(true);
    expect(isExplicit('Inception')).toBe(true);
  });

  // The old filter hid any title containing a 3+ digit number or everyday words.
  it.each([
    ['1917', 'Two young British soldiers during the First World War.'],
    ['Blade Runner 2049', 'Thirty years after the events of the first film.'],
    ['2001: A Space Odyssey', 'Humanity finds a mysterious object.'],
    ['Murder on the Orient Express', 'A murder on a train.'],
    ['Midsommar', 'A couple travels to a festival held by a cult.'],
    ['The Passion of Joan of Arc', 'The trial of Joan of Arc.'],
  ])('keeps ordinary films such as %s', (title, overview) => {
    expect(isExplicit(movie({ title, overview }))).toBe(false);
  });
});

describe('filterMovies', () => {
  it('removes explicit, duplicate and malformed entries but keeps order', () => {
    const result = filterMovies([
      movie({ id: 3, title: 'Third' }),
      movie({ id: 1, title: 'First' }),
      movie({ id: 3, title: 'Third again' }),
      movie({ id: 2, adult: true }),
      { id: 'x', title: 'Bad id' },
      null,
    ]);
    expect(result.map((item) => item.id)).toEqual([3, 1]);
  });

  it('returns an empty list for non-arrays', () => {
    expect(filterMovies(undefined)).toEqual([]);
    expect(filterMovies({ results: [] })).toEqual([]);
  });
});

describe('getCertification', () => {
  const releaseDates = {
    results: [
      { iso_3166_1: 'GB', release_dates: [{ type: 3, certification: '15' }] },
      {
        iso_3166_1: 'US',
        release_dates: [
          { type: 4, certification: 'PG-13' },
          { type: 1, certification: '' },
          { type: 3, certification: 'R' },
        ],
      },
    ],
  };

  it('prefers the theatrical US certification', () => {
    expect(getCertification(releaseDates)).toBe('R');
  });

  it('reads other countries on request', () => {
    expect(getCertification(releaseDates, 'GB')).toBe('15');
  });

  it('returns null when nothing is rated', () => {
    expect(getCertification({ results: [{ iso_3166_1: 'US', release_dates: [{ type: 3, certification: ' ' }] }] })).toBeNull();
    expect(getCertification(undefined)).toBeNull();
  });
});

describe('family mode', () => {
  it('allows G, PG, PG-13 and unknown certifications only', () => {
    expect(['G', 'PG', 'PG-13', null, ''].every(isFamilyFriendly)).toBe(true);
    expect(['R', 'NC-17', 'NR'].some(isFamilyFriendly)).toBe(false);
  });

  it('adds US certification params to discover requests only when enabled', () => {
    expect(familyDiscoverParams(true)).toEqual({ certification_country: 'US', 'certification.lte': 'PG-13' });
    expect(familyDiscoverParams(false)).toEqual({});
  });
});
