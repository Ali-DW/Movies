import { describe, expect, it } from 'vitest';
import {
  ageFrom,
  daysUntil,
  formatDate,
  formatDuration,
  formatRelative,
  formatRuntime,
  isValidYouTubeKey,
  parseDate,
  pluralize,
  safeExternalUrl,
  yearOf,
} from './format';
import { isValidImagePath, tmdbImage } from './images';

describe('durations', () => {
  it('formats runtimes', () => {
    expect(formatRuntime(148)).toBe('2h 28m');
    expect(formatRuntime(120)).toBe('2h');
    expect(formatRuntime(45)).toBe('45m');
    expect(formatRuntime(0)).toBeNull();
    expect(formatRuntime(null)).toBeNull();
  });

  it('switches to days for long totals', () => {
    expect(formatDuration(1680)).toBe('1d 4h');
    expect(formatDuration(2880)).toBe('2d');
    expect(formatDuration(130)).toBe('2h 10m');
    expect(formatDuration(0)).toBe('0h');
  });
});

describe('dates', () => {
  it('parses plain dates as local dates (no off-by-one day)', () => {
    const date = parseDate('2010-07-16');
    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2010, 6, 16]);
    expect(formatDate('2010-07-16')).toBe('July 16, 2010');
    expect(parseDate('garbage')).toBeNull();
  });

  it('extracts years', () => {
    expect(yearOf('1999-03-31')).toBe(1999);
    expect(yearOf('')).toBeNull();
    expect(yearOf(undefined)).toBeNull();
  });

  it('counts days and relative time', () => {
    const now = new Date(2026, 11, 16, 15, 0);
    expect(daysUntil('2026-12-25', now)).toBe(9);
    expect(daysUntil('2026-12-16', now)).toBe(0);
    expect(formatRelative(new Date(now.getTime() - 3 * 86400000).toISOString(), now.getTime())).toBe('3 days ago');
    expect(formatRelative(new Date(now.getTime() - 30000).toISOString(), now.getTime())).toBe('just now');
  });

  it('computes ages, for living people and at death', () => {
    expect(ageFrom('1970-07-30', '2020-07-29')).toBe(49);
    expect(ageFrom('1970-07-30', '2020-07-30')).toBe(50);
    expect(ageFrom(null)).toBeNull();
  });
});

describe('text', () => {
  it('pluralizes with formatted numbers', () => {
    expect(pluralize(1, 'movie')).toBe('1 movie');
    expect(pluralize(1200, 'movie')).toBe('1,200 movies');
  });
});

describe('safety helpers', () => {
  it('only lets http(s) URLs through to links', () => {
    expect(safeExternalUrl('https://www.imdb.com/title/tt1375666/')).toBe('https://www.imdb.com/title/tt1375666/');
    expect(safeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(safeExternalUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(safeExternalUrl('not a url')).toBeNull();
  });

  it('validates YouTube keys before building embed URLs', () => {
    expect(isValidYouTubeKey('YoHD9XEInc0')).toBe(true);
    expect(isValidYouTubeKey('"><script>')).toBe(false);
    expect(isValidYouTubeKey('../../watch')).toBe(false);
  });

  it('only builds image URLs from TMDB-style file paths', () => {
    expect(isValidImagePath('/qJ2tW6WMUDux911r6m7haRef0WH.jpg')).toBe(true);
    expect(tmdbImage('/qJ2tW6WMUDux911r6m7haRef0WH.jpg', 'w342')).toBe('https://image.tmdb.org/t/p/w342/qJ2tW6WMUDux911r6m7haRef0WH.jpg');
    expect(tmdbImage('https://evil.example/x.jpg')).toBeNull();
    expect(tmdbImage('/../../x.jpg')).toBeNull();
    expect(tmdbImage(null)).toBeNull();
  });
});
