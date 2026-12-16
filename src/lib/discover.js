import { familyDiscoverParams } from './contentFilter';
import { GENRES } from './genres';

export const CURRENT_YEAR = new Date().getFullYear();
export const MIN_YEAR = 1900;
export const MAX_YEAR = CURRENT_YEAR + 2;

export const CATEGORIES = [
  { id: 'popular', label: 'Popular', description: 'What everyone is watching right now' },
  { id: 'trending', label: 'Trending', description: 'The movies people are talking about this week' },
  { id: 'top_rated', label: 'Top Rated', description: 'The highest rated films of all time' },
  { id: 'now_playing', label: 'In Theaters', description: 'Playing in cinemas right now' },
  { id: 'upcoming', label: 'Coming Soon', description: 'Releasing over the next six months' },
  { id: 'premium', label: 'Premium 8+', description: 'Critically adored films rated 8 and above' },
];

export const SORT_OPTIONS = [
  { value: '', label: 'Best match' },
  { value: 'popularity.desc', label: 'Most popular' },
  { value: 'vote_average.desc', label: 'Highest rated' },
  { value: 'vote_count.desc', label: 'Most votes' },
  { value: 'primary_release_date.desc', label: 'Newest first' },
  { value: 'primary_release_date.asc', label: 'Oldest first' },
  { value: 'revenue.desc', label: 'Box office' },
  { value: 'title.asc', label: 'Title A–Z' },
  { value: 'title.desc', label: 'Title Z–A' },
];

export const RUNTIME_OPTIONS = [
  { value: '', label: 'Any length' },
  { value: 'short', label: 'Under 90 min', params: { 'with_runtime.lte': 89 } },
  { value: 'medium', label: '90 – 120 min', params: { 'with_runtime.gte': 90, 'with_runtime.lte': 120 } },
  { value: 'long', label: 'Over 2 hours', params: { 'with_runtime.gte': 121 } },
];

/** One-click presets from the original sidebar, now actually wired to the API. */
export const QUICK_PRESETS = [
  { id: 'highly-rated', label: 'Rated 8+', filters: { rating: 8 } },
  { id: 'recent', label: 'Last 2 years', filters: { from: CURRENT_YEAR - 1, to: CURRENT_YEAR } },
  { id: 'classics', label: '90s & 2000s classics', filters: { from: 1990, to: 2010, rating: 7 } },
  { id: 'quick-watch', label: 'Under 90 min', filters: { runtime: 'short' } },
];

const CATEGORY_IDS = new Set(CATEGORIES.map((category) => category.id));
const SORT_VALUES = new Set(SORT_OPTIONS.map((option) => option.value));
const RUNTIME_VALUES = new Set(RUNTIME_OPTIONS.map((option) => option.value));
const GENRE_IDS = new Set(GENRES.map((genre) => genre.id));

export const DEFAULT_FILTERS = Object.freeze({
  category: 'popular',
  genres: [],
  sort: '',
  rating: 0,
  from: null,
  to: null,
  runtime: '',
  lang: '',
  keyword: null,
  keywordName: '',
  page: 1,
});

function clampInt(value, min, max) {
  const number = Number.parseInt(value, 10);
  if (!Number.isFinite(number)) return null;
  return Math.min(max, Math.max(min, number));
}

/** Reads and validates Discover filters from URL search params. */
export function parseDiscoverParams(searchParams) {
  const get = (key) => searchParams.get(key);
  const category = CATEGORY_IDS.has(get('category')) ? get('category') : DEFAULT_FILTERS.category;
  const genres = (get('genres') || '')
    .split(',')
    .map((value) => Number.parseInt(value, 10))
    .filter((id, index, list) => GENRE_IDS.has(id) && list.indexOf(id) === index);
  const sort = SORT_VALUES.has(get('sort')) ? get('sort') : '';
  const rating = clampInt(get('rating'), 0, 9) ?? 0;
  let from = clampInt(get('from'), MIN_YEAR, MAX_YEAR);
  let to = clampInt(get('to'), MIN_YEAR, MAX_YEAR);
  if (from && to && from > to) [from, to] = [to, from];
  const runtime = RUNTIME_VALUES.has(get('runtime')) ? get('runtime') : '';
  const lang = /^[a-z]{2}$/.test(get('lang') || '') ? get('lang') : '';
  const keyword = clampInt(get('keyword'), 1, 99_999_999);
  const keywordName = keyword ? (get('keywordName') || '').slice(0, 60) : '';
  const page = clampInt(get('page'), 1, 500) ?? 1;
  return { category, genres, sort, rating, from, to, runtime, lang, keyword, keywordName, page };
}

/** Serialises filters back into URL params, omitting defaults. */
export function toDiscoverParams(filters) {
  const params = new URLSearchParams();
  if (filters.category && filters.category !== DEFAULT_FILTERS.category) params.set('category', filters.category);
  if (filters.genres?.length) params.set('genres', filters.genres.join(','));
  if (filters.sort) params.set('sort', filters.sort);
  if (filters.rating > 0) params.set('rating', String(filters.rating));
  if (filters.from) params.set('from', String(filters.from));
  if (filters.to) params.set('to', String(filters.to));
  if (filters.runtime) params.set('runtime', filters.runtime);
  if (filters.lang) params.set('lang', filters.lang);
  if (filters.keyword) {
    params.set('keyword', String(filters.keyword));
    if (filters.keywordName) params.set('keywordName', filters.keywordName);
  }
  if (filters.page > 1) params.set('page', String(filters.page));
  return params;
}

export function discoverHref(filters) {
  const query = toDiscoverParams({ ...DEFAULT_FILTERS, ...filters }).toString();
  return query ? `/discover?${query}` : '/discover';
}

/** Filters beyond the category preset (affects whether "trending" can use the real endpoint). */
export function hasRefinements(filters) {
  return Boolean(
    filters.genres?.length ||
      filters.sort ||
      filters.rating > 0 ||
      filters.from ||
      filters.to ||
      filters.runtime ||
      filters.lang ||
      filters.keyword,
  );
}

export function countActiveFilters(filters) {
  return (
    (filters.genres?.length || 0) +
    (filters.rating > 0 ? 1 : 0) +
    (filters.from || filters.to ? 1 : 0) +
    (filters.runtime ? 1 : 0) +
    (filters.lang ? 1 : 0) +
    (filters.keyword ? 1 : 0)
  );
}

function isoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftDays(base, days) {
  const date = new Date(base);
  date.setDate(date.getDate() + days);
  return date;
}

function categoryParams(category, { now, region }) {
  const today = isoDate(now);
  switch (category) {
    case 'top_rated':
      // A high vote floor keeps brand-new releases with inflated early scores out of "all-time" lists.
      return { sort_by: 'vote_average.desc', 'vote_count.gte': 3000 };
    case 'premium':
      return { sort_by: 'vote_average.desc', 'vote_average.gte': 8, 'vote_count.gte': 500 };
    case 'now_playing':
      return {
        sort_by: 'popularity.desc',
        region,
        with_release_type: '2|3',
        'release_date.gte': isoDate(shiftDays(now, -42)),
        'release_date.lte': today,
      };
    case 'upcoming':
      // First-release dates, so re-releases of old films ("Star Wars, 1977") don't show up as new.
      return {
        sort_by: 'popularity.desc',
        with_release_type: '2|3',
        'primary_release_date.gte': isoDate(shiftDays(now, 1)),
        'primary_release_date.lte': isoDate(shiftDays(now, 183)),
      };
    case 'trending':
      // Approximation used when the real /trending endpoint can't apply filters.
      return {
        sort_by: 'popularity.desc',
        'primary_release_date.gte': isoDate(shiftDays(now, -120)),
        'vote_count.gte': 20,
      };
    case 'popular':
    default:
      return { sort_by: 'popularity.desc', 'vote_count.gte': 100 };
  }
}

/**
 * Builds the TMDB request for a set of Discover filters.
 * Returns `{ path, params }` ready for the API client.
 */
export function buildDiscoverRequest(filters, { familyMode = true, region = 'US', now = new Date() } = {}) {
  const { category, page = 1 } = filters;

  // The real trending endpoint is better than any approximation, but it
  // cannot be filtered — only use it for the plain, unfiltered list.
  if (category === 'trending' && !familyMode && !hasRefinements(filters)) {
    return { path: '/trending/movie/week', params: { page } };
  }

  const params = {
    include_adult: false,
    include_video: false,
    page,
    ...categoryParams(category, { now, region }),
    ...familyDiscoverParams(familyMode),
  };

  if (filters.genres?.length) params.with_genres = filters.genres.join(',');
  if (filters.lang) params.with_original_language = filters.lang;
  if (filters.keyword) params.with_keywords = String(filters.keyword);

  const runtime = RUNTIME_OPTIONS.find((option) => option.value === filters.runtime);
  if (runtime?.params) Object.assign(params, runtime.params);

  if (filters.rating > 0) {
    params['vote_average.gte'] = Math.max(params['vote_average.gte'] || 0, filters.rating);
    params['vote_count.gte'] = Math.max(params['vote_count.gte'] || 0, 100);
  }

  if (filters.from) params['primary_release_date.gte'] = `${filters.from}-01-01`;
  if (filters.to) params['primary_release_date.lte'] = `${filters.to}-12-31`;

  if (filters.sort) {
    params.sort_by = filters.sort;
    if (filters.sort === 'vote_average.desc') {
      params['vote_count.gte'] = Math.max(params['vote_count.gte'] || 0, 200);
    }
    if (filters.sort === 'primary_release_date.desc' && category !== 'upcoming' && !params['primary_release_date.lte']) {
      params['primary_release_date.lte'] = isoDate(now);
    }
  }

  return { path: '/discover/movie', params };
}
