import { prefetchQuery, queryKey, useQuery } from './query';
import {
  discoverMovies,
  getFranchise,
  getMovieDetails,
  getMovieVideos,
  getPersonDetails,
  getRecommendations,
  getTrending,
  searchMovies,
  searchPeople,
} from './tmdb';

const MINUTE = 60_000;

/** Query definitions shared by pages and prefetching, so they hit the same cache entries. */
export const queries = {
  movie: (id) => ({
    key: queryKey('movie', Number(id)),
    fetcher: () => getMovieDetails(id),
    staleTime: 30 * MINUTE,
  }),
  videos: (id) => ({
    key: queryKey('videos', Number(id)),
    fetcher: () => getMovieVideos(id),
    staleTime: 60 * MINUTE,
  }),
  person: (id) => ({
    key: queryKey('person', Number(id)),
    fetcher: () => getPersonDetails(id),
    staleTime: 60 * MINUTE,
  }),
  franchise: (id) => ({
    key: queryKey('franchise', Number(id)),
    fetcher: () => getFranchise(id),
    staleTime: 60 * MINUTE,
  }),
  recommendations: (id) => ({
    key: queryKey('recommendations', Number(id)),
    fetcher: () => getRecommendations(id),
    staleTime: 30 * MINUTE,
  }),
  trending: (window = 'week') => ({
    key: queryKey('trending', window),
    fetcher: () => getTrending(window, 1),
    staleTime: 15 * MINUTE,
  }),
  discover: (filters, { familyMode, region }) => ({
    key: queryKey('discover', filters, familyMode, region),
    fetcher: () => discoverMovies(filters, { familyMode, region }),
    staleTime: 10 * MINUTE,
  }),
  search: (query, page = 1) => ({
    key: queryKey('search', query.trim().toLowerCase(), page),
    fetcher: () => searchMovies(query, page),
    staleTime: 10 * MINUTE,
  }),
  people: (query) => ({
    key: queryKey('people', query.trim().toLowerCase()),
    fetcher: () => searchPeople(query),
    staleTime: 10 * MINUTE,
  }),
};

/** useQuery for a query definition (pass null to disable). */
export function useApi(definition, options = {}) {
  return useQuery(definition?.key ?? null, definition?.fetcher ?? noop, {
    staleTime: definition?.staleTime,
    ...options,
  });
}

function noop() {
  return Promise.resolve(undefined);
}

export function prefetch(definition) {
  prefetchQuery(definition.key, definition.fetcher, { staleTime: definition.staleTime });
}
