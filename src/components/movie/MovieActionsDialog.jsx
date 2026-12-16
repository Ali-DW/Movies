import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, BookmarkCheck, BookmarkPlus, ChevronRight, Eye, FolderPlus, Heart, Info, Star } from 'lucide-react';
import { cn } from '../../lib/cn';
import { formatRating, yearOf } from '../../lib/format';
import { tmdbImage } from '../../lib/images';
import { useCollections } from '../../lib/storage';
import { useMovieActions } from '../../hooks/useMovieActions';
import { Dialog } from '../ui/Dialog';
import { Img } from '../ui/Img';
import { CollectionPicker } from './CollectionPicker';
import { PosterFallback } from './Poster';
import { RatingInput } from './RatingInput';

function ActionRow({ icon: Icon, label, hint, active, activeClass, onClick, pressed, fill = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-surface-2"
    >
      <span
        aria-hidden="true"
        className={cn(
          'grid size-9 shrink-0 place-items-center rounded-full transition-colors',
          active ? activeClass : 'bg-surface-2 text-fg-muted',
        )}
      >
        <Icon className={cn('size-[18px]', active && fill && 'fill-current')} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-fg">{label}</span>
        {hint && <span className="block text-xs text-fg-muted">{hint}</span>}
      </span>
      {pressed === undefined && <ChevronRight aria-hidden="true" className="size-4 text-fg-subtle" />}
    </button>
  );
}

function ActionsContent({ movie, view, setView, close }) {
  const actions = useMovieActions(movie);
  const collections = useCollections();
  const inCollections = collections.filter((collection) => collection.movies.some((item) => item.id === movie.id)).length;
  const year = yearOf(movie.release_date);

  return (
    <>
      <div className="flex items-center gap-3 px-2 pb-3 pr-12">
        <div className="aspect-[2/3] w-12 shrink-0 overflow-hidden rounded-lg bg-surface-2 ring-1 ring-line">
          <Img
            src={tmdbImage(movie.poster_path, 'w92')}
            alt=""
            className="size-full object-cover"
            fallback={<PosterFallback title="" />}
          />
        </div>
        <div className="min-w-0">
          <p className="line-clamp-2 font-semibold leading-snug text-fg">{movie.title}</p>
          <p className="mt-0.5 text-xs text-fg-muted">
            {[year, movie.vote_average > 0 && `★ ${formatRating(movie.vote_average)}`].filter(Boolean).join(' · ')}
          </p>
        </div>
      </div>

      {view === 'main' ? (
        <div className="flex flex-col gap-0.5 border-t border-line pt-2">
          <ActionRow
            icon={actions.inWatchlist ? BookmarkCheck : BookmarkPlus}
            label={actions.inWatchlist ? 'In your watchlist' : 'Add to watchlist'}
            hint={actions.inWatchlist ? 'Select to remove' : 'Save it for later'}
            active={actions.inWatchlist}
            activeClass="bg-list text-white"
            pressed={actions.inWatchlist}
            onClick={actions.toggleWatchlist}
          />
          <ActionRow
            icon={Heart}
            fill
            label={actions.isFavorite ? 'In your favorites' : 'Add to favorites'}
            hint={actions.isFavorite ? 'Select to remove' : 'A movie you love'}
            active={actions.isFavorite}
            activeClass="bg-fav text-white"
            pressed={actions.isFavorite}
            onClick={actions.toggleFavorite}
          />
          <ActionRow
            icon={Eye}
            label={actions.isWatched ? 'Watched' : 'Mark as watched'}
            hint={actions.isWatched ? 'Select to remove from your history' : 'Adds it to your watched history'}
            active={actions.isWatched}
            activeClass="bg-seen text-white"
            pressed={actions.isWatched}
            onClick={actions.toggleWatched}
          />
          <ActionRow
            icon={Star}
            fill
            label={actions.rating ? `Your rating: ${actions.rating}/10` : 'Rate this movie'}
            active={Boolean(actions.rating)}
            activeClass="bg-accent text-accent-fg"
            onClick={() => setView('rate')}
          />
          <ActionRow
            icon={FolderPlus}
            label="Add to a collection"
            hint={inCollections ? `In ${inCollections} of your collections` : undefined}
            active={inCollections > 0}
            activeClass="bg-coll text-white"
            onClick={() => setView('collections')}
          />
          <Link
            to={`/movie/${movie.id}`}
            onClick={close}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-fg transition-colors hover:bg-surface-2"
          >
            <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-surface-2 text-fg-muted">
              <Info className="size-[18px]" />
            </span>
            View details
          </Link>
        </div>
      ) : (
        <div className="border-t border-line px-2 pt-2">
          <button
            type="button"
            onClick={() => setView('main')}
            className="mb-3 inline-flex items-center gap-1.5 rounded-lg py-1 text-sm text-fg-muted transition-colors hover:text-fg"
          >
            <ArrowLeft aria-hidden="true" className="size-4" /> Back
          </button>
          {view === 'rate' ? (
            <div className="flex flex-col items-center gap-4 pb-2">
              <RatingInput value={actions.rating} onChange={actions.rate} autoFocus />
              {actions.rating ? (
                <button
                  type="button"
                  onClick={() => actions.rate(null)}
                  className="text-sm text-fg-muted underline-offset-4 transition-colors hover:text-danger hover:underline"
                >
                  Remove rating
                </button>
              ) : null}
            </div>
          ) : (
            <CollectionPicker movie={movie} />
          )}
        </div>
      )}
    </>
  );
}

/** The "…" menu of a movie card: every library action in one accessible dialog (a bottom sheet on phones). */
export function MovieActionsDialog({ open, onClose, movie }) {
  const [view, setView] = useState('main');

  const close = () => {
    onClose();
    setView('main');
  };

  return (
    <Dialog open={open} onClose={close} title={`${movie.title}: actions`} hideTitle size="sm" padded={false} bodyClassName="px-3 pb-4 pt-3">
      <ActionsContent movie={movie} view={view} setView={setView} close={close} />
    </Dialog>
  );
}
