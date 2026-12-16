import { afterEach, describe, expect, it, vi } from 'vitest';
import { getMovieBasics, getMovieDetails, searchMovies, searchPeople, tmdbGet } from './tmdb';

function mockFetch(handler) {
  const fetchMock = vi.fn(async (url) => {
    const { status = 200, body = {} } = (await handler(String(url))) ?? {};
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('tmdbGet', () => {
  it('calls the proxy (never TMDB directly) with sorted params and no credentials', async () => {
    const fetchMock = mockFetch(() => ({ body: { ok: true } }));
    await tmdbGet('/discover/movie', { page: 2, empty: '', with_genres: '28', none: null });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/tmdb/discover/movie?language=en-US&page=2&with_genres=28');
    expect(url).not.toMatch(/api_key|themoviedb\.org/);
    expect(init.credentials).toBe('omit');
  });

  it.each([
    [404, {}, 'not_found'],
    [429, { error: 'rate_limited' }, 'rate_limited'],
    [403, { error: 'origin_not_allowed' }, 'forbidden'],
    [500, { error: 'proxy_not_configured' }, 'proxy_not_configured'],
    [502, { error: 'upstream_auth_failed' }, 'upstream_auth'],
    [503, {}, 'server'],
  ])('maps HTTP %i to a friendly %s error', async (status, body, code) => {
    mockFetch(() => ({ status, body }));
    await expect(tmdbGet('/movie/1')).rejects.toMatchObject({ name: 'ApiError', code });
  });

  it('reports network failures', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(tmdbGet('/movie/1')).rejects.toMatchObject({ code: 'network' });
  });
});

describe('movie details', () => {
  it('never returns adult titles, even from a direct link', async () => {
    mockFetch(() => ({ body: { id: 9, title: 'X', adult: true } }));
    await expect(getMovieDetails(9)).rejects.toMatchObject({ code: 'not_found' });
    await expect(getMovieBasics(9)).rejects.toMatchObject({ code: 'not_found' });
  });

  it('rejects invalid ids without a request', async () => {
    const fetchMock = mockFetch(() => ({}));
    await expect(getMovieDetails('1 OR 1=1')).rejects.toMatchObject({ code: 'not_found' });
    await expect(getMovieBasics(-4)).rejects.toMatchObject({ code: 'not_found' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('derives certification, crew roles and filtered recommendations', async () => {
    mockFetch(() => ({
      body: {
        id: 27205,
        title: 'Inception',
        imdb_id: 'tt1375666',
        release_dates: { results: [{ iso_3166_1: 'US', release_dates: [{ type: 3, certification: 'PG-13' }] }] },
        credits: {
          cast: [{ id: 2, name: 'B', order: 1 }, { id: 1, name: 'A', order: 0 }],
          crew: [
            { id: 525, name: 'Christopher Nolan', job: 'Director' },
            { id: 525, name: 'Christopher Nolan', job: 'Screenplay' },
            { id: 947, name: 'Hans Zimmer', job: 'Original Music Composer' },
          ],
        },
        videos: { results: [{ key: 'YoHD9XEInc0', site: 'YouTube', type: 'Trailer', official: true, name: 'Trailer' }] },
        recommendations: { results: [{ id: 1, title: 'Fine' }, { id: 2, title: 'Bad', adult: true }] },
      },
    }));
    const movie = await getMovieDetails(27205);
    expect(movie.certification).toBe('PG-13');
    expect(movie.cast.map((person) => person.name)).toEqual(['A', 'B']);
    expect(movie.directors.map((person) => person.name)).toEqual(['Christopher Nolan']);
    expect(movie.writers.map((person) => person.name)).toEqual(['Christopher Nolan']);
    expect(movie.composers.map((person) => person.name)).toEqual(['Hans Zimmer']);
    expect(movie.recommendations.map((item) => item.id)).toEqual([1]);
    expect(movie.imdbId).toBe('tt1375666');
    expect(movie.videos[0].key).toBe('YoHD9XEInc0');
  });
});

describe('search', () => {
  it('skips the request for blank queries', async () => {
    const fetchMock = mockFetch(() => ({}));
    expect(await searchMovies('   ')).toMatchObject({ results: [], totalResults: 0 });
    expect(await searchPeople('')).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('filters explicit results and caps page counts', async () => {
    mockFetch(() => ({
      body: { page: 1, total_pages: 9000, total_results: 2, results: [{ id: 1, title: 'Alien' }, { id: 2, title: 'XXX', adult: true }] },
    }));
    const page = await searchMovies('alien');
    expect(page.results.map((movie) => movie.id)).toEqual([1]);
    expect(page.totalPages).toBe(500);
  });
});
