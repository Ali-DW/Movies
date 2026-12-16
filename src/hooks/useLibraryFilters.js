import { useSearchParams } from 'react-router';
import { genreIdsOf, genreName } from '../lib/genres';
import { useRatings } from '../lib/storage';

export const SORTS = {
  added: { label: 'Recently added', compare: (field) => (a, b) => String(b[field]).localeCompare(String(a[field])) },
  oldest: { label: 'Oldest added', compare: (field) => (a, b) => String(a[field]).localeCompare(String(b[field])) },
  title: { label: 'Title A–Z', compare: () => (a, b) => a.title.localeCompare(b.title) },
  newest: {
    label: 'Release: newest',
    compare: () => (a, b) => String(b.release_date || '').localeCompare(String(a.release_date || '')),
  },
  release_oldest: {
    label: 'Release: oldest',
    compare: () => (a, b) => String(a.release_date || '9999').localeCompare(String(b.release_date || '9999')),
  },
  score: { label: 'TMDB score', compare: () => (a, b) => (b.vote_average || 0) - (a.vote_average || 0) },
  mine: { label: 'Your rating', compare: (_field, ratings) => (a, b) => (ratings[b.id]?.rating || 0) - (ratings[a.id]?.rating || 0) },
  shortest: {
    label: 'Shortest first',
    compare: () => (a, b) => (a.runtime || Number.MAX_SAFE_INTEGER) - (b.runtime || Number.MAX_SAFE_INTEGER),
  },
};

/** Filters and sorts a saved list using the page's URL params (?q=, ?genre=, ?sort=). */
export function useLibraryFilters(items, { dateField, sorts }) {
  const [params, setParams] = useSearchParams();
  const ratings = useRatings();
  const query = (params.get('q') || '').slice(0, 100);
  const genre = Number.parseInt(params.get('genre'), 10) || 0;
  const sort = sorts.includes(params.get('sort')) ? params.get('sort') : sorts[0];

  const set = (key, value, fallback) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (!value || value === fallback) next.delete(key);
        else next.set(key, String(value));
        return next;
      },
      { replace: true, preventScrollReset: true },
    );

  const genreCounts = new Map();
  for (const movie of items) {
    for (const id of genreIdsOf(movie)) genreCounts.set(id, (genreCounts.get(id) || 0) + 1);
  }
  const genreOptions = [...genreCounts.entries()]
    .filter(([id]) => genreName(id))
    .sort((a, b) => b[1] - a[1])
    .map(([id, count]) => ({ value: String(id), label: `${genreName(id)} (${count})` }));

  const needle = query.trim().toLowerCase();
  const visible = items
    .filter((movie) => !needle || movie.title.toLowerCase().includes(needle))
    .filter((movie) => !genre || genreIdsOf(movie).includes(genre))
    .sort(SORTS[sort].compare(dateField, ratings));

  return {
    visible,
    query,
    genre,
    sort,
    genreOptions,
    filtered: Boolean(needle || genre),
    setQuery: (value) => set('q', value, ''),
    setGenre: (value) => set('genre', value, '0'),
    setSort: (value) => set('sort', value, sorts[0]),
    clear: () => setParams(new URLSearchParams(sort === sorts[0] ? '' : `sort=${sort}`), { replace: true }),
  };
}
