import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FILTERS,
  MAX_YEAR,
  buildDiscoverRequest,
  countActiveFilters,
  discoverHref,
  parseDiscoverParams,
  toDiscoverParams,
} from './discover';

const parse = (query) => parseDiscoverParams(new URLSearchParams(query));
const NOW = new Date(2026, 11, 16); // 16 Dec 2026

describe('URL parameters', () => {
  it('uses defaults for an empty URL', () => {
    expect(parse('')).toEqual({ ...DEFAULT_FILTERS });
  });

  it('validates and clamps every value', () => {
    const filters = parse(
      'category=hacked&genres=28,abc,28,99999,878&sort=evil&rating=42&from=2030&to=1990&runtime=forever&lang=EN&keyword=-1&page=9999',
    );
    expect(filters).toMatchObject({
      category: 'popular',
      genres: [28, 878],
      sort: '',
      rating: 9,
      from: 1990,
      to: MAX_YEAR, // 2030 is clamped to MAX_YEAR, then the range is put in order
      runtime: '',
      lang: '',
      keyword: 1,
      page: 500,
    });
  });

  it('round-trips through toDiscoverParams and omits defaults', () => {
    const filters = parse('category=top_rated&genres=18,80&rating=7&from=1990&to=1999&runtime=long&lang=fr&page=3');
    expect(parse(toDiscoverParams(filters).toString())).toEqual(filters);
    expect(toDiscoverParams(DEFAULT_FILTERS).toString()).toBe('');
    expect(discoverHref({})).toBe('/discover');
    expect(discoverHref({ genres: [16] })).toBe('/discover?genres=16');
  });

  it('only keeps a keyword name together with a keyword', () => {
    expect(parse('keywordName=time%20travel').keywordName).toBe('');
    expect(parse('keyword=4379&keywordName=time%20travel')).toMatchObject({ keyword: 4379, keywordName: 'time travel' });
  });

  it('counts active filters for the filter badge', () => {
    expect(countActiveFilters(parse('genres=28,12&rating=7&from=2000&runtime=short'))).toBe(5);
  });
});

describe('buildDiscoverRequest', () => {
  const build = (query, options) => buildDiscoverRequest(parse(query), { now: NOW, ...options });

  it('always excludes adult titles and applies family mode by default', () => {
    const { path, params } = build('');
    expect(path).toBe('/discover/movie');
    expect(params).toMatchObject({
      include_adult: false,
      certification_country: 'US',
      'certification.lte': 'PG-13',
      sort_by: 'popularity.desc',
    });
  });

  it('drops certification limits when family mode is off', () => {
    const { params } = build('', { familyMode: false });
    expect(params).not.toHaveProperty('certification.lte');
  });

  it('uses the real trending endpoint only for the plain list', () => {
    expect(build('category=trending', { familyMode: false })).toEqual({ path: '/trending/movie/week', params: { page: 1 } });
    expect(build('category=trending&genres=28', { familyMode: false }).path).toBe('/discover/movie');
    expect(build('category=trending').path).toBe('/discover/movie');
  });

  it('limits "coming soon" to first releases in the next six months', () => {
    const { params } = build('category=upcoming');
    expect(params['primary_release_date.gte']).toBe('2026-12-17');
    expect(params['primary_release_date.lte']).toBe('2027-06-17');
    expect(params).not.toHaveProperty('region');
  });

  it('keeps brand-new releases out of top rated', () => {
    expect(build('category=top_rated').params['vote_count.gte']).toBe(3000);
  });

  it('restricts "in theaters" to the chosen region', () => {
    const { params } = build('category=now_playing', { region: 'GB' });
    expect(params).toMatchObject({ region: 'GB', 'release_date.lte': '2026-12-16' });
  });

  it('maps filters to TMDB parameters', () => {
    const { params } = build('genres=28,878&rating=7&from=1990&to=1999&runtime=medium&lang=ja&keyword=4379&sort=vote_average.desc&page=2');
    expect(params).toMatchObject({
      with_genres: '28,878',
      'vote_average.gte': 7,
      'vote_count.gte': 200,
      'primary_release_date.gte': '1990-01-01',
      'primary_release_date.lte': '1999-12-31',
      'with_runtime.gte': 90,
      'with_runtime.lte': 120,
      with_original_language: 'ja',
      with_keywords: '4379',
      sort_by: 'vote_average.desc',
      page: 2,
    });
  });

  it('hides unreleased titles when sorting by newest', () => {
    expect(build('sort=primary_release_date.desc').params['primary_release_date.lte']).toBe('2026-12-16');
  });
});
