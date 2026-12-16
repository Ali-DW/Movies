import { Search, SearchX, X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { setPreference, usePreferences } from '../../lib/storage';
import { SORTS, useLibraryFilters } from '../../hooks/useLibraryFilters';
import { MovieGrid } from '../movie/MovieGrid';
import { Select, ViewToggle } from '../ui/Controls';
import { EmptyState } from '../ui/States';

export function LibraryToolbar({ filters, sorts, view, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-2.5">
      <div className="relative min-w-0 flex-1 basis-56">
        <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-muted" />
        <input
          type="search"
          value={filters.query}
          onChange={(event) => filters.setQuery(event.target.value)}
          placeholder="Filter by title"
          aria-label="Filter by title"
          maxLength={100}
          className="h-10 w-full rounded-xl bg-surface-2 pl-9 pr-9 text-sm text-fg ring-1 ring-inset ring-line placeholder:text-fg-muted focus:outline-none focus:ring-2 focus:ring-accent"
        />
        {filters.query && (
          <button
            type="button"
            onClick={() => filters.setQuery('')}
            aria-label="Clear filter"
            className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-fg-muted hover:text-fg"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        )}
      </div>
      {filters.genreOptions.length > 1 && (
        <Select
          label="Genre"
          hideLabel
          value={String(filters.genre)}
          onChange={filters.setGenre}
          options={[{ value: '0', label: 'All genres' }, ...filters.genreOptions]}
        />
      )}
      <Select
        label="Sort"
        hideLabel
        value={filters.sort}
        onChange={filters.setSort}
        options={sorts.map((key) => ({ value: key, label: SORTS[key].label }))}
      />
      <ViewToggle value={view} onChange={(value) => setPreference('defaultView', value)} />
      {children}
    </div>
  );
}

/**
 * The common body of Watchlist, Favorites and Watched: header, toolbar,
 * filtered grid/list and empty states.
 */
export function LibraryListPage({
  title,
  summary,
  items,
  dateField,
  sorts,
  empty,
  actions,
  cardSubtitle,
  renderExtra,
  renderSections,
}) {
  const prefs = usePreferences();
  const view = prefs.defaultView;
  const filters = useLibraryFilters(items, { dateField, sorts });

  return (
    <div>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-5xl leading-none tracking-tight text-fg sm:text-6xl">{title}</h1>
          {items.length > 0 && summary && <p className="mt-2 text-[15px] text-fg-muted">{summary}</p>}
        </div>
        {items.length > 0 && actions && <div className="flex flex-wrap gap-2">{actions(filters.visible)}</div>}
      </header>

      {items.length === 0 ? (
        <EmptyState {...empty} />
      ) : (
        <>
          <LibraryToolbar filters={filters} sorts={sorts} view={view} />
          {filters.visible.length === 0 ? (
            <EmptyState
              icon={SearchX}
              tone="muted"
              title="Nothing matches"
              description="No saved movies match this filter."
              action={
                <button type="button" onClick={filters.clear} className="text-sm font-semibold text-accent-text hover:underline">
                  Clear filters
                </button>
              }
            />
          ) : renderSections && filters.sort === sorts[0] && !filters.filtered ? (
            renderSections(filters.visible, view)
          ) : (
            <MovieGrid
              movies={filters.visible}
              view={view}
              cardSubtitle={cardSubtitle}
              renderExtra={renderExtra}
              className={cn(view === 'list' && 'max-w-5xl')}
            />
          )}
        </>
      )}
    </div>
  );
}
