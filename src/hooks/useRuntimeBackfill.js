import { useEffect } from 'react';
import { IS_API_CONFIGURED } from '../lib/config';
import { enrichSavedMovie } from '../lib/storage';
import { getMovieBasics } from '../lib/tmdb';

// Kept small so a big library never eats into the proxy's per-visitor rate limit.
const BUDGET_PER_PAGE_LOAD = 20;
const PAUSE_MS = 150;

const attempted = new Set();
let running = false;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function backfill(ids) {
  running = true;
  try {
    for (const id of ids) {
      if (attempted.size >= BUDGET_PER_PAGE_LOAD) break;
      if (attempted.has(id)) continue;
      attempted.add(id);
      try {
        enrichSavedMovie(await getMovieBasics(id));
      } catch (error) {
        // Stop on errors that would affect every request; skip a single missing movie.
        if (error?.code !== 'not_found') break;
      }
      await sleep(PAUSE_MS);
    }
  } finally {
    running = false;
  }
}

/**
 * Movies saved from lists come without a runtime (TMDB only includes it in full
 * details), so watch-time totals would be estimates. This quietly fetches the
 * missing runtimes, a few per visit, and stores them with the saved movies.
 */
export function useRuntimeBackfill(movies) {
  const missing = movies
    .filter((movie) => !(movie.runtime > 0))
    .map((movie) => movie.id)
    .join(',');

  useEffect(() => {
    if (!IS_API_CONFIGURED || !missing || running || !navigator.onLine) return;
    backfill(missing.split(',').map(Number));
  }, [missing]);
}
