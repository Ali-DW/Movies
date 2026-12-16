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

// Genre photos come from Wikimedia Commons; authors and licenses are listed in
// src/assets/genres/CREDITS.md.
const PHOTOS = import.meta.glob('../assets/genres/*.webp', { eager: true, import: 'default' });
const photo = (name) => PHOTOS[`../assets/genres/${name}.webp`];

/** Visual identity for the "Browse by genre" tiles: a photo plus two accent colors for its lighting. */
export const GENRE_STYLES = {
  28: { from: '#f97316', to: '#b91c1c', image: photo('action') },
  12: { from: '#22c55e', to: '#0f766e', image: photo('adventure') },
  16: { from: '#f472b6', to: '#8b5cf6', image: photo('animation') },
  35: { from: '#facc15', to: '#f97316', image: photo('comedy') },
  80: { from: '#3b82f6', to: '#f43f5e', image: photo('crime') },
  99: { from: '#cbd5e1', to: '#f59e0b', image: photo('documentary') },
  18: { from: '#a855f7', to: '#dc2626', image: photo('drama') },
  10751: { from: '#38bdf8', to: '#6366f1', image: photo('family') },
  14: { from: '#c084fc', to: '#0ea5e9', image: photo('fantasy') },
  36: { from: '#d97706', to: '#78350f', image: photo('history') },
  27: { from: '#dc2626', to: '#7f1d1d', image: photo('horror') },
  10402: { from: '#ec4899', to: '#be123c', image: photo('music') },
  9648: { from: '#6366f1', to: '#14b8a6', image: photo('mystery') },
  10749: { from: '#fb7185', to: '#be185d', image: photo('romance') },
  878: { from: '#06b6d4', to: '#1d4ed8', image: photo('scifi') },
  53: { from: '#ef4444', to: '#b45309', image: photo('thriller') },
  10770: { from: '#a3a3a3', to: '#404040' },
  10752: { from: '#84cc16', to: '#3f6212', image: photo('war') },
  37: { from: '#f59e0b', to: '#7c2d12', image: photo('western') },
};
