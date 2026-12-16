/**
 * TMDB movie genres. They have been stable for years, so they are bundled
 * instead of fetched — the filters render instantly and save an API call.
 */
export const GENRES = [
  { id: 28, name: 'Action' },
  { id: 12, name: 'Adventure' },
  { id: 16, name: 'Animation' },
  { id: 35, name: 'Comedy' },
  { id: 80, name: 'Crime' },
  { id: 99, name: 'Documentary' },
  { id: 18, name: 'Drama' },
  { id: 10751, name: 'Family' },
  { id: 14, name: 'Fantasy' },
  { id: 36, name: 'History' },
  { id: 27, name: 'Horror' },
  { id: 10402, name: 'Music' },
  { id: 9648, name: 'Mystery' },
  { id: 10749, name: 'Romance' },
  { id: 878, name: 'Science Fiction' },
  { id: 53, name: 'Thriller' },
  { id: 10770, name: 'TV Movie' },
  { id: 10752, name: 'War' },
  { id: 37, name: 'Western' },
];

const BY_ID = new Map(GENRES.map((genre) => [genre.id, genre.name]));

export function genreName(id) {
  return BY_ID.get(Number(id)) || null;
}

export function genreNames(ids = [], limit = Infinity) {
  return ids.map(genreName).filter(Boolean).slice(0, limit);
}

/** Genre ids of a movie, whether it came from a list (genre_ids) or details (genres). */
export function genreIdsOf(movie) {
  if (Array.isArray(movie?.genre_ids)) return movie.genre_ids.filter(Number.isFinite);
  if (Array.isArray(movie?.genres)) return movie.genres.map((genre) => genre?.id).filter(Number.isFinite);
  return [];
}

/** Visual identity for the "Browse by genre" tiles. */
export const GENRE_STYLES = {
  28: { from: '#f97316', to: '#b91c1c' },
  12: { from: '#22c55e', to: '#0f766e' },
  16: { from: '#f472b6', to: '#8b5cf6' },
  35: { from: '#facc15', to: '#f97316' },
  80: { from: '#64748b', to: '#1e293b' },
  99: { from: '#94a3b8', to: '#334155' },
  18: { from: '#a855f7', to: '#4c1d95' },
  10751: { from: '#38bdf8', to: '#6366f1' },
  14: { from: '#c084fc', to: '#0ea5e9' },
  36: { from: '#d97706', to: '#78350f' },
  27: { from: '#7f1d1d', to: '#0f0f0f' },
  10402: { from: '#ec4899', to: '#be123c' },
  9648: { from: '#6366f1', to: '#1e1b4b' },
  10749: { from: '#fb7185', to: '#be185d' },
  878: { from: '#06b6d4', to: '#1d4ed8' },
  53: { from: '#ef4444', to: '#450a0a' },
  10770: { from: '#a3a3a3', to: '#404040' },
  10752: { from: '#84cc16', to: '#3f6212' },
  37: { from: '#f59e0b', to: '#7c2d12' },
};
