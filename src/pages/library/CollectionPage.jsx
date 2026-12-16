import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Check, FolderOpen, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { CollectionFormDialog } from '../../components/library/CollectionForm';
import { LibraryToolbar } from '../../components/library/LibraryListPage';
import { MovieGrid } from '../../components/movie/MovieGrid';
import { PosterFallback } from '../../components/movie/Poster';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { useFeedback } from '../../components/ui/feedbackContext';
import { Img } from '../../components/ui/Img';
import { Spinner } from '../../components/ui/Spinner';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { cn } from '../../lib/cn';
import { formatDuration, pluralize, yearOf } from '../../lib/format';
import { tmdbImage } from '../../lib/images';
import { queries, useApi } from '../../lib/queries';
import {
  addMovieToCollection,
  deleteCollection,
  getState,
  removeMovieFromCollection,
  updateCollection,
  usePreferences,
  useCollection,
} from '../../lib/storage';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useLibraryFilters } from '../../hooks/useLibraryFilters';

const SORTS = ['added', 'oldest', 'title', 'newest', 'release_oldest', 'score', 'mine'];

function CandidateRow({ movie, added, onToggle }) {
  return (
    <li className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-surface-2">
      <span className="aspect-[2/3] w-10 shrink-0 overflow-hidden rounded-md bg-surface-3">
        <Img key={movie.poster_path} src={tmdbImage(movie.poster_path, 'w92')} className="size-full object-cover" fallback={<PosterFallback title="" />} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-fg">{movie.title}</span>
        <span className="block text-xs text-fg-muted">{yearOf(movie.release_date) ?? 'Unknown year'}</span>
      </span>
      <Button
        size="sm"
        variant={added ? 'secondary' : 'primary'}
        onClick={() => onToggle(movie, added)}
        aria-pressed={added}
        aria-label={added ? `Remove ${movie.title}` : `Add ${movie.title}`}
      >
        {added ? <Check aria-hidden="true" className="size-3.5" /> : <Plus aria-hidden="true" className="size-3.5" />}
        {added ? 'Added' : 'Add'}
      </Button>
    </li>
  );
}

function AddMovies({ collection }) {
  const [query, setQuery] = useState('');
  const { toast } = useFeedback();
  const debounced = useDebouncedValue(query.trim(), 250);
  const searching = debounced.length >= 2;
  const results = useApi(searching ? queries.search(debounced, 1) : null);
  const inCollection = new Set(collection.movies.map((movie) => movie.id));

  // Without a search, suggest movies already in the library.
  const library = getState();
  const suggestions = [];
  const seen = new Set();
  for (const movie of [...library.watchlist, ...library.favorites, ...library.watched]) {
    if (seen.has(movie.id) || inCollection.has(movie.id)) continue;
    seen.add(movie.id);
    suggestions.push(movie);
    if (suggestions.length >= 12) break;
  }

  const toggle = (movie, added) => {
    try {
      if (added) removeMovieFromCollection(collection.id, movie.id);
      else addMovieToCollection(collection.id, movie);
    } catch (error) {
      toast({ title: error.message, tone: 'error' });
    }
  };

  const list = searching ? (results.data?.results ?? []) : suggestions;

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-fg-muted" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search for a movie to add"
          aria-label="Search for a movie to add"
          autoFocus
          data-autofocus
          maxLength={100}
          className="h-11 w-full rounded-xl bg-surface-2 pl-10 pr-10 text-sm text-fg ring-1 ring-inset ring-line placeholder:text-fg-muted focus:outline-none focus:ring-2 focus:ring-accent"
        />
        {searching && results.isFetching && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2">
            <Spinner className="size-4" label="Searching" />
          </span>
        )}
      </div>
      <p className="px-1 text-xs font-semibold uppercase tracking-wider text-fg-subtle">
        {searching ? 'Results' : suggestions.length ? 'From your library' : 'Type at least 2 letters to search'}
      </p>
      {results.isError && searching ? (
        <ErrorState compact error={results.error} onRetry={results.refetch} />
      ) : (
        <ul className="-mx-2 flex min-h-40 flex-col">
          {list.map((movie) => (
            <CandidateRow key={movie.id} movie={movie} added={inCollection.has(movie.id)} onToggle={toggle} />
          ))}
          {searching && results.data && list.length === 0 && <li className="p-3 text-sm text-fg-muted">No movies found.</li>}
        </ul>
      )}
    </div>
  );
}

export default function CollectionPage() {
  const { id } = useParams();
  const collection = useCollection(id);
  const navigate = useNavigate();
  const { toast, confirm } = useFeedback();
  const prefs = usePreferences();
  const [dialog, setDialog] = useState(null);
  const filters = useLibraryFilters(collection?.movies ?? [], { dateField: 'dateAdded', sorts: SORTS });
  useDocumentTitle(collection?.name ?? 'Collection');

  if (!collection) {
    return (
      <EmptyState
        icon={FolderOpen}
        tone="muted"
        title="Collection not found"
        description="It may have been deleted, or it was created in another browser."
        action={
          <Link to="/collections" className="text-sm font-semibold text-accent-text hover:underline">
            See all collections
          </Link>
        }
      />
    );
  }

  const runtime = collection.movies.reduce((sum, movie) => sum + (movie.runtime || 0), 0);

  const remove = (movie) => {
    const undo = removeMovieFromCollection(collection.id, movie.id);
    if (undo) toast({ title: `Removed from ${collection.name}`, description: movie.title, action: { label: 'Undo', onClick: undo } });
  };

  const onDelete = async () => {
    const ok = await confirm({
      title: `Delete “${collection.name}”?`,
      description: 'The collection is removed. The movies stay in your watchlist, favorites and watched history.',
      confirmLabel: 'Delete collection',
      tone: 'danger',
    });
    if (!ok) return;
    const undo = deleteCollection(collection.id);
    navigate('/collections', { replace: true });
    if (undo) toast({ title: 'Collection deleted', description: collection.name, action: { label: 'Undo', onClick: undo } });
  };

  return (
    <div>
      <Link to="/collections" className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-fg-muted transition-colors hover:text-fg">
        <ArrowLeft aria-hidden="true" className="size-4" /> All collections
      </Link>

      <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0 max-w-3xl">
          <h1 className="break-words font-display text-5xl leading-none tracking-tight text-fg sm:text-6xl">{collection.name}</h1>
          {collection.description && <p className="mt-3 text-[15px] leading-relaxed text-fg-muted">{collection.description}</p>}
          <p className="mt-2 text-sm text-fg-subtle">
            {pluralize(collection.movies.length, 'movie')}
            {runtime > 0 && ` · ${formatDuration(runtime)}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => setDialog('add')}>
            <Plus aria-hidden="true" className="size-4" /> Add movies
          </Button>
          <Button variant="secondary" onClick={() => setDialog('edit')}>
            <Pencil aria-hidden="true" className="size-4" /> Edit
          </Button>
          <Button variant="danger-soft" onClick={onDelete}>
            <Trash2 aria-hidden="true" className="size-4" /> Delete
          </Button>
        </div>
      </header>

      {collection.movies.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          tone="coll"
          title="This collection is empty"
          description="Add movies from search or from your library. You can also add any movie from its “…” menu."
          action={
            <Button variant="primary" onClick={() => setDialog('add')}>
              <Plus aria-hidden="true" className="size-4" /> Add movies
            </Button>
          }
        />
      ) : (
        <>
          <LibraryToolbar filters={filters} sorts={SORTS} view={prefs.defaultView} />
          <MovieGrid
            movies={filters.visible}
            view={prefs.defaultView}
            className={cn(prefs.defaultView === 'list' && 'max-w-5xl')}
            renderAction={(movie) => (
              <button
                type="button"
                onClick={() => remove(movie)}
                aria-label={`Remove ${movie.title} from this collection`}
                title="Remove from collection"
                className={cn(
                  'grid size-8 place-items-center rounded-full transition-all',
                  prefs.defaultView === 'list'
                    ? 'text-fg-muted ring-1 ring-inset ring-line-strong hover:text-danger'
                    : 'bg-black/55 text-white shadow-lg ring-1 ring-white/15 backdrop-blur-md hover:bg-red-600 pointer-fine:opacity-0 pointer-fine:group-hover/card:opacity-100 pointer-fine:group-focus-within/card:opacity-100',
                )}
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            )}
          />
        </>
      )}

      <Dialog open={dialog === 'add'} onClose={() => setDialog(null)} title={`Add to ${collection.name}`} size="md">
        <AddMovies collection={collection} />
      </Dialog>
      <CollectionFormDialog
        open={dialog === 'edit'}
        onClose={() => setDialog(null)}
        title="Edit collection"
        submitLabel="Save changes"
        initial={collection}
        onSubmit={({ name, description }) => {
          updateCollection(collection.id, { name, description });
          setDialog(null);
          toast({ title: 'Collection updated', tone: 'success' });
        }}
      />
    </div>
  );
}
