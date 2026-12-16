/**
 * Content filtering.
 *
 * Two layers:
 *  1. Always on — explicit/pornographic titles never appear. TMDB's `adult`
 *     flag catches most; a focused keyword check catches unflagged softcore
 *     titles that sometimes surface in popularity-sorted lists.
 *  2. Family-friendly mode (a user setting, on by default) — limits lists to
 *     US certifications G, PG and PG-13, and puts an interstitial in front
 *     of detail pages for movies rated higher.
 *
 * The previous filter also removed any movie whose title or overview
 * contained a number with 3+ digits ("1917", "Blade Runner 2049", any year)
 * or everyday words such as "murder", "cult" or "passion". Those rules hid a
 * large part of the catalogue by mistake and are intentionally gone.
 */

export const FAMILY_CERTIFICATIONS = ['G', 'PG', 'PG-13'];

const EXPLICIT_TERMS =
  /\b(?:porn\w*|xxx|erotic\w*|softcore|hardcore\s+sex|hentai|nsfw|sex\s+tapes?|adult\s+(?:film|movie|video)s?)\b/i;

const BLOCKED_TITLES = /\b(?:golden lotus|emmanuelle|debbie does)\b/i;

export function isExplicit(movie) {
  if (!movie || typeof movie !== 'object') return true;
  if (movie.adult === true) return true;
  const text = `${movie.title ?? ''} ${movie.original_title ?? ''} ${movie.overview ?? ''}`;
  return EXPLICIT_TERMS.test(text) || BLOCKED_TITLES.test(text);
}

/** Removes explicit titles and malformed entries from a list of movies. */
export function filterMovies(movies) {
  if (!Array.isArray(movies)) return [];
  const seen = new Set();
  return movies.filter((movie) => {
    if (!movie || !Number.isInteger(movie.id) || seen.has(movie.id) || isExplicit(movie)) return false;
    seen.add(movie.id);
    return true;
  });
}

const RELEASE_TYPE_PRIORITY = [3, 2, 4, 5, 6, 1]; // theatrical first, then digital, physical, TV, premiere

/**
 * Picks the most relevant US certification from TMDB `release_dates`.
 * Prefers theatrical releases and skips empty certifications.
 */
export function getCertification(releaseDates, country = 'US') {
  const entries = releaseDates?.results?.find((result) => result?.iso_3166_1 === country)?.release_dates;
  if (!Array.isArray(entries)) return null;
  const rated = entries.filter((entry) => typeof entry?.certification === 'string' && entry.certification.trim());
  if (!rated.length) return null;
  rated.sort((a, b) => {
    const pa = RELEASE_TYPE_PRIORITY.indexOf(a.type);
    const pb = RELEASE_TYPE_PRIORITY.indexOf(b.type);
    return (pa === -1 ? 99 : pa) - (pb === -1 ? 99 : pb);
  });
  return rated[0].certification.trim();
}

/** Unknown certification counts as allowed (mirrors the original behaviour). */
export function isFamilyFriendly(certification) {
  return !certification || FAMILY_CERTIFICATIONS.includes(certification);
}

/** Extra TMDB discover params applied while Family-friendly mode is on. */
export function familyDiscoverParams(enabled) {
  return enabled ? { certification_country: 'US', 'certification.lte': 'PG-13' } : {};
}
