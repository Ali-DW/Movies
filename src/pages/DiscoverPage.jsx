import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { RotateCcw, SearchX, SlidersHorizontal, X } from 'lucide-react';
import { FilterPanel } from '../components/discover/FilterPanel';
import { MovieGrid } from '../components/movie/MovieGrid';
import { Button } from '../components/ui/Button';
import { Select, ViewToggle } from '../components/ui/Controls';
import { Dialog } from '../components/ui/Dialog';
import { Pagination } from '../components/ui/Pagination';
import { GridSkeleton, ListSkeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorState } from '../components/ui/States';
import { cn } from '../lib/cn';
import {
  CATEGORIES,
  countActiveFilters,
  DEFAULT_FILTERS,
  discoverHref,
  parseDiscoverParams,
  RUNTIME_OPTIONS,
  SORT_OPTIONS,
  toDiscoverParams,
} from '../lib/discover';
import { formatNumber, languageName } from '../lib/format';
import { genreName } from '../lib/genres';
import { queries, useApi } from '../lib/queries';
import { setPreference, usePreferences } from '../lib/storage';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

function activeChips(filters) {
  const chips = filters.genres.map((id) => ({
    key: `genre-${id}`,
    label: genreName(id),
    patch: { genres: filters.genres.filter((genre) => genre !== id) },
  }));
  if (filters.rating > 0) chips.push({ key: 'rating', label: `★ ${filters.rating}+`, patch: { rating: 0 } });
  if (filters.from || filters.to) {
    const label =
      filters.from && filters.to
        ? filters.from === filters.to
          ? String(filters.from)
          : `${filters.from}–${filters.to}`
        : filters.from
          ? `${filters.from} and later`
          : `Up to ${filters.to}`;
    chips.push({ key: 'years', label, patch: { from: null, to: null } });
  }
  if (filters.runtime) {
    chips.push({
      key: 'runtime',
      label: RUNTIME_OPTIONS.find((option) => option.value === filters.runtime)?.label,
      patch: { runtime: '' },
    });
  }
  if (filters.lang) chips.push({ key: 'lang', label: languageName(filters.lang) || filters.lang, patch: { lang: '' } });
  if (filters.keyword) {
    chips.push({ key: 'keyword', label: `#${filters.keywordName || filters.keyword}`, patch: { keyword: null, keywordName: '' } });
  }
  return chips;
}

export default function DiscoverPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseDiscoverParams(searchParams);
  const prefs = usePreferences();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const view = prefs.defaultView;

  const category = CATEGORIES.find((item) => item.id === filters.category) ?? CATEGORIES[0];
  useDocumentTitle(`${category.label} movies`);

  const result = useApi(queries.discover(filters, { familyMode: prefs.familyMode, region: prefs.region }), {
    keepPrevious: true,
  });
  const data = result.data;
  const totalPages = data?.totalPages ?? 1;

  const update = (patch, { replace = false } = {}) => {
    // Read the latest URL, so a delayed slider commit can't undo a newer change.
    setSearchParams(
      (current) => toDiscoverParams({ ...parseDiscoverParams(current), ...patch, page: patch.page ?? 1 }),
      { replace, preventScrollReset: true },
    );
  };
  const reset = () =>
    setSearchParams(toDiscoverParams({ ...DEFAULT_FILTERS, category: filters.category }), { preventScrollReset: true });

  const chips = activeChips(filters);
  const filterCount = countActiveFilters(filters);
  const hrefFor = (page) => discoverHref({ ...filters, page });
  const panel = (
    <FilterPanel
      filters={filters}
      onChange={update}
      familyMode={prefs.familyMode}
      onFamilyModeChange={(value) => setPreference('familyMode', value)}
    />
  );

  return (
    <div className="container-page pb-8 pt-8 sm:pt-10">
      <header className="mb-6">
        <h1 className="font-display text-5xl leading-none tracking-tight text-fg sm:text-6xl">Discover</h1>
        <p className="mt-2 text-[15px] text-fg-muted">{category.description}</p>
      </header>

      <nav aria-label="Categories" className="fade-x -mx-4 mb-6 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:px-0 sm:[mask-image:none]">
        <ul className="flex w-max gap-2">
          {CATEGORIES.map((item) => {
            const active = item.id === filters.category;
            return (
              <li key={item.id}>
                <Link
                  to={discoverHref({ ...filters, category: item.id, page: 1 })}
                  preventScrollReset
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'inline-flex h-10 items-center rounded-full px-4 text-sm font-medium transition-all',
                    active
                      ? 'bg-fg text-bg shadow-lg'
                      : 'bg-surface-2 text-fg-muted ring-1 ring-inset ring-line hover:bg-surface-3 hover:text-fg',
                  )}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[17.5rem_1fr] xl:gap-10">
        <aside aria-label="Filters" className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-2xl bg-surface p-5 ring-1 ring-line scrollbar-none">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-fg">Filters</h2>
              {filterCount > 0 && (
                <button type="button" onClick={reset} className="inline-flex items-center gap-1 text-[13px] font-medium text-fg-muted hover:text-fg">
                  <RotateCcw aria-hidden="true" className="size-3.5" /> Reset
                </button>
              )}
            </div>
            {panel}
          </div>
        </aside>

        <section aria-label="Results" className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center gap-2.5">
            <Button variant="secondary" onClick={() => setFiltersOpen(true)} className="lg:hidden">
              <SlidersHorizontal aria-hidden="true" className="size-4" />
              Filters
              {filterCount > 0 && (
                <span className="grid size-5 place-items-center rounded-full bg-accent text-[11px] font-bold text-accent-fg">{filterCount}</span>
              )}
            </Button>
            <p className="mr-auto text-sm text-fg-muted" aria-live="polite">
              {data ? (
                <>
                  <span className="font-semibold text-fg">{formatNumber(data.totalResults)}</span>{' '}
                  {data.totalResults === 1 ? 'movie' : 'movies'}
                  {prefs.familyMode && <span className="max-sm:hidden"> · family-friendly</span>}
                </>
              ) : (
                ' '
              )}
            </p>
            <Select
              label="Sort by"
              hideLabel
              value={filters.sort}
              onChange={(sort) => update({ sort })}
              options={SORT_OPTIONS}
            />
            <ViewToggle value={view} onChange={(value) => setPreference('defaultView', value)} />
          </div>

          {chips.length > 0 && (
            <ul className="mb-5 flex flex-wrap items-center gap-2" aria-label="Active filters">
              {chips.map((chip) => (
                <li key={chip.key}>
                  <button
                    type="button"
                    onClick={() => update(chip.patch)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full bg-accent/12 pl-3 pr-2 text-[13px] font-medium text-accent-text ring-1 ring-inset ring-accent/30 transition-colors hover:bg-accent/20"
                  >
                    {chip.label}
                    <X aria-hidden="true" className="size-3.5" />
                    <span className="sr-only">Remove filter</span>
                  </button>
                </li>
              ))}
              <li>
                <button type="button" onClick={reset} className="h-8 rounded-full px-2 text-[13px] font-medium text-fg-muted hover:text-fg">
                  Clear all
                </button>
              </li>
            </ul>
          )}

          {result.isError ? (
            <ErrorState error={result.error} onRetry={result.refetch} />
          ) : result.isLoading ? (
            view === 'list' ? <ListSkeleton /> : <GridSkeleton count={18} />
          ) : data.results.length === 0 ? (
            <EmptyState
              icon={SearchX}
              tone="muted"
              title={filters.page > 1 ? 'No more results' : 'No movies match these filters'}
              description={
                prefs.familyMode
                  ? 'Try removing a filter, widening the years, or turning off family-friendly mode.'
                  : 'Try removing a filter or widening the release years.'
              }
              action={
                <>
                  {filterCount > 0 && (
                    <Button variant="primary" onClick={reset}>
                      <RotateCcw aria-hidden="true" className="size-4" /> Reset filters
                    </Button>
                  )}
                  {prefs.familyMode && (
                    <Button variant="secondary" onClick={() => setPreference('familyMode', false)}>
                      Turn off family mode
                    </Button>
                  )}
                </>
              }
            />
          ) : (
            <div className={cn('transition-opacity duration-200', result.isPlaceholder && 'pointer-events-none opacity-50')} aria-busy={result.isPlaceholder}>
              <MovieGrid movies={data.results} view={view} />
              <Pagination page={Math.min(filters.page, totalPages)} totalPages={totalPages} hrefFor={hrefFor} className="mt-12" />
            </div>
          )}
        </section>
      </div>

      <Dialog
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filters"
        size="md"
        footer={
          <>
            {filterCount > 0 && (
              <Button variant="ghost" onClick={reset} className="mr-auto">
                <RotateCcw aria-hidden="true" className="size-4" /> Reset
              </Button>
            )}
            <Button variant="primary" onClick={() => setFiltersOpen(false)}>
              {data ? `Show ${formatNumber(data.totalResults)} movies` : 'Show results'}
            </Button>
          </>
        }
      >
        {panel}
      </Dialog>
    </div>
  );
}
