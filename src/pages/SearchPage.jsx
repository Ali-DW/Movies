import { Link, useSearchParams } from 'react-router';
import { Clock, Search, SearchX, X } from 'lucide-react';
import { SearchBox } from '../components/layout/SearchBox';
import { MovieGrid } from '../components/movie/MovieGrid';
import { PersonCard } from '../components/movie/PersonCard';
import { ViewToggle } from '../components/ui/Controls';
import { Pagination } from '../components/ui/Pagination';
import { Rail, railListClass } from '../components/ui/Rail';
import { GridSkeleton, ListSkeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorState } from '../components/ui/States';
import { cn } from '../lib/cn';
import { discoverHref } from '../lib/discover';
import { formatNumber } from '../lib/format';
import { GENRES } from '../lib/genres';
import { queries, useApi } from '../lib/queries';
import { clearSearchHistory, removeFromSearchHistory, setPreference, usePreferences, useSearchHistory } from '../lib/storage';
import { LIMITS } from '../lib/validate';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

function StartSearching() {
  const history = useSearchHistory();
  return (
    <div className="flex flex-col gap-10">
      <EmptyState
        icon={Search}
        title="Find any movie"
        description="Search by title, or by an actor or director’s name. Tip: press / or Ctrl K anywhere to search."
        className="py-10"
      />
      {history.length > 0 && (
        <section aria-labelledby="recent-heading">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="recent-heading" className="text-lg font-semibold text-fg">
              Recent searches
            </h2>
            <button type="button" onClick={clearSearchHistory} className="text-sm font-medium text-fg-muted hover:text-fg">
              Clear all
            </button>
          </div>
          <ul className="flex flex-wrap gap-2">
            {history.map(({ query }) => (
              <li key={query} className="flex items-center rounded-full bg-surface-2 ring-1 ring-inset ring-line">
                <Link
                  to={`/search?q=${encodeURIComponent(query)}`}
                  className="inline-flex h-9 items-center gap-2 rounded-l-full pl-3.5 pr-1 text-sm text-fg hover:text-accent-text"
                >
                  <Clock aria-hidden="true" className="size-3.5 text-fg-subtle" />
                  {query}
                </Link>
                <button
                  type="button"
                  onClick={() => removeFromSearchHistory(query)}
                  aria-label={`Remove “${query}” from recent searches`}
                  className="grid size-9 place-items-center rounded-r-full text-fg-subtle hover:text-fg"
                >
                  <X aria-hidden="true" className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby="browse-heading">
        <h2 id="browse-heading" className="mb-3 text-lg font-semibold text-fg">
          Or browse a genre
        </h2>
        <ul className="flex flex-wrap gap-2">
          {GENRES.map((genre) => (
            <li key={genre.id}>
              <Link
                to={discoverHref({ genres: [genre.id] })}
                className="inline-flex h-9 items-center rounded-full bg-surface-2 px-4 text-sm text-fg-muted ring-1 ring-inset ring-line transition-colors hover:bg-surface-3 hover:text-fg"
              >
                {genre.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default function SearchPage() {
  const [params] = useSearchParams();
  const query = (params.get('q') || '').trim().slice(0, LIMITS.searchQuery);
  const page = Math.min(500, Math.max(1, Number.parseInt(params.get('page'), 10) || 1));
  const prefs = usePreferences();
  const view = prefs.defaultView;
  useDocumentTitle(query ? `Search: ${query}` : 'Search');

  const movies = useApi(query ? queries.search(query, page) : null, { keepPrevious: true });
  const people = useApi(query && page === 1 ? queries.people(query) : null);
  const data = movies.data;
  const peopleList = (people.data ?? []).filter((person) => person.profile_path || person.known_for.length).slice(0, 12);

  const hrefFor = (target) => `/search?q=${encodeURIComponent(query)}${target > 1 ? `&page=${target}` : ''}`;

  return (
    <div className="container-page pb-8 pt-8 sm:pt-10">
      <div className="mb-8 md:hidden">
        <SearchBox />
      </div>

      {!query ? (
        <StartSearching />
      ) : (
        <>
          <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-medium text-fg-muted">Search results for</p>
              <h1 className="mt-1 break-words font-display text-4xl leading-tight tracking-tight text-fg sm:text-5xl">
                “{query}”
              </h1>
              {data && (
                <p className="mt-2 text-sm text-fg-muted" aria-live="polite">
                  {formatNumber(data.totalResults)} {data.totalResults === 1 ? 'movie' : 'movies'}
                  {peopleList.length > 0 && ` · ${peopleList.length} ${peopleList.length === 1 ? 'person' : 'people'}`}
                </p>
              )}
            </div>
            <ViewToggle value={view} onChange={(value) => setPreference('defaultView', value)} />
          </header>

          {peopleList.length > 0 && (
            <Rail title="People" size="md" bleed={false} contentKey={peopleList.length} className="mb-10">
              <ul className={railListClass}>
                {peopleList.map((person) => (
                  <li key={person.id} className="w-28 shrink-0 snap-start sm:w-32">
                    <PersonCard
                      person={person}
                      role={[person.known_for_department, person.known_for[0]].filter(Boolean).join(' · ')}
                    />
                  </li>
                ))}
              </ul>
            </Rail>
          )}

          <section aria-label="Movies">
            {peopleList.length > 0 && <h2 className="mb-4 text-lg font-semibold tracking-tight text-fg sm:text-xl">Movies</h2>}
            {movies.isError ? (
              <ErrorState error={movies.error} onRetry={movies.refetch} />
            ) : movies.isLoading ? (
              view === 'list' ? <ListSkeleton /> : <GridSkeleton count={12} />
            ) : data.results.length === 0 ? (
              <EmptyState
                icon={SearchX}
                tone="muted"
                title={page > 1 ? 'No more results' : `No movies found for “${query}”`}
                description="Check the spelling, try fewer words, or search for an actor or director instead."
              />
            ) : (
              <div className={cn('transition-opacity duration-200', movies.isPlaceholder && 'pointer-events-none opacity-50')}>
                <MovieGrid movies={data.results} view={view} />
                <Pagination page={Math.min(page, data.totalPages)} totalPages={data.totalPages} hrefFor={hrefFor} className="mt-12" />
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
