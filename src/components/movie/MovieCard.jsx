import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { BookmarkCheck, BookmarkPlus, Check, Ellipsis, Heart, Star } from 'lucide-react';
import { cn } from '../../lib/cn';
import { yearOf } from '../../lib/format';
import { genreIdsOf, genreName } from '../../lib/genres';
import { posterSrcSet, tmdbImage } from '../../lib/images';
import { prefetch, queries } from '../../lib/queries';
import { useMovieStatus } from '../../lib/storage';
import { useMovieActions } from '../../hooks/useMovieActions';
import { Img } from '../ui/Img';
import { MovieActionsDialog } from './MovieActionsDialog';
import { PosterFallback, RatingPill } from './Poster';

function StatusBadges({ status, className }) {
  const { isWatched, rating, inWatchlist, isFavorite } = status;
  if (!isWatched && !rating && !inWatchlist && !isFavorite) return null;
  return (
    <div aria-hidden="true" className={cn('flex items-center gap-1', className)}>
      {rating ? (
        <span className="inline-flex h-6 items-center gap-1 rounded-full bg-amber-400 px-2 text-[11px] font-bold text-neutral-950 shadow">
          <Star className="size-3 fill-current" />
          {rating}
        </span>
      ) : isWatched ? (
        <span className="grid size-6 place-items-center rounded-full bg-emerald-500 text-white shadow">
          <Check className="size-3.5" strokeWidth={3} />
        </span>
      ) : null}
      {inWatchlist && (
        <span className="grid size-6 place-items-center rounded-full bg-sky-500 text-white shadow">
          <BookmarkCheck className="size-3.5" />
        </span>
      )}
      {isFavorite && (
        <span className="grid size-6 place-items-center rounded-full bg-rose-500 text-white shadow">
          <Heart className="size-3.5 fill-current" />
        </span>
      )}
    </div>
  );
}

const quickButton =
  'grid size-8 place-items-center rounded-full text-white shadow-lg ring-1 ring-white/15 backdrop-blur-md transition-all duration-200 hover:scale-110';

function QuickActions({ movie, onMore, extraAction }) {
  const actions = useMovieActions(movie);
  const reveal =
    'opacity-100 pointer-fine:opacity-0 pointer-fine:group-hover/card:opacity-100 pointer-fine:group-focus-within/card:opacity-100';
  return (
    <div className="absolute right-2 top-2 flex flex-col gap-1.5">
      {/* Mouse shortcuts. Keyboard and touch users get the same actions from the menu button. */}
      <button
        type="button"
        tabIndex={-1}
        onClick={actions.toggleWatchlist}
        aria-pressed={actions.inWatchlist}
        aria-label={actions.inWatchlist ? `Remove ${movie.title} from watchlist` : `Add ${movie.title} to watchlist`}
        title={actions.inWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
        className={cn(quickButton, 'pointer-coarse:hidden', reveal, actions.inWatchlist ? 'bg-sky-500' : 'bg-black/55 hover:bg-sky-500')}
      >
        {actions.inWatchlist ? <BookmarkCheck className="size-4" /> : <BookmarkPlus className="size-4" />}
      </button>
      <button
        type="button"
        tabIndex={-1}
        onClick={actions.toggleFavorite}
        aria-pressed={actions.isFavorite}
        aria-label={actions.isFavorite ? `Remove ${movie.title} from favorites` : `Add ${movie.title} to favorites`}
        title={actions.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
        className={cn(quickButton, 'pointer-coarse:hidden', reveal, actions.isFavorite ? 'bg-rose-500' : 'bg-black/55 hover:bg-rose-500')}
      >
        <Heart className={cn('size-4', actions.isFavorite && 'fill-current')} />
      </button>
      <button
        type="button"
        onClick={onMore}
        aria-haspopup="dialog"
        aria-label={`More actions for ${movie.title}`}
        title="More actions"
        className={cn(quickButton, reveal, 'bg-black/55 hover:bg-black/80')}
      >
        <Ellipsis className="size-4" />
      </button>
      {extraAction}
    </div>
  );
}

/**
 * Poster card used in every grid and row.
 * @param subtitle  replaces the default "year · genre" line
 * @param badge     extra element rendered over the poster (e.g. release countdown)
 * @param extraAction  extra button in the card's action stack (e.g. "remove from collection")
 */
export function MovieCard({ movie, subtitle, badge, extraAction, showActions = true, priority = false, className }) {
  const status = useMovieStatus(movie.id);
  const [menuOpen, setMenuOpen] = useState(false);
  // The actions dialog is mounted on first use and then kept, so closing it can return focus.
  const [menuMounted, setMenuMounted] = useState(false);
  const prefetchTimer = useRef(null);

  const year = yearOf(movie.release_date);
  const genre = genreName(genreIdsOf(movie)[0]);
  const meta = subtitle ?? [year, genre].filter(Boolean).join(' · ');

  const startPrefetch = () => {
    clearTimeout(prefetchTimer.current);
    prefetchTimer.current = setTimeout(() => prefetch(queries.movie(movie.id)), 150);
  };
  const cancelPrefetch = () => clearTimeout(prefetchTimer.current);

  return (
    <article className={cn('group/card relative', className)}>
      <Link
        to={`/movie/${movie.id}`}
        onPointerEnter={startPrefetch}
        onPointerLeave={cancelPrefetch}
        onFocus={startPrefetch}
        onBlur={cancelPrefetch}
        className="block rounded-xl focus-visible:outline-offset-4"
      >
        <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-surface-2 shadow-sm ring-1 ring-line transition-[transform,box-shadow] duration-300 ease-out pointer-fine:group-hover/card:-translate-y-1 pointer-fine:group-hover/card:shadow-2xl pointer-fine:group-hover/card:shadow-black/30">
          <Img
            key={movie.poster_path}
            src={tmdbImage(movie.poster_path, 'w342')}
            srcSet={posterSrcSet(movie.poster_path)}
            sizes="(min-width: 1024px) 180px, (min-width: 640px) 170px, 45vw"
            loading={priority ? 'eager' : 'lazy'}
            className="size-full object-cover transition-[transform,opacity] duration-500 group-hover/card:scale-[1.04]"
            fallback={<PosterFallback title={movie.title} />}
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/60 to-transparent opacity-0 transition-opacity duration-300 group-hover/card:opacity-100" />
          <RatingPill value={movie.vote_average} className="absolute left-2 top-2" />
          <StatusBadges status={status} className="absolute bottom-2 left-2" />
          {badge}
        </div>
        <div className="mt-2.5 px-0.5">
          <h3 className="line-clamp-1 text-[13.5px] font-medium leading-snug text-fg transition-colors group-hover/card:text-accent-text">
            {movie.title}
          </h3>
          {meta && <p className="mt-0.5 line-clamp-1 text-xs text-fg-muted">{meta}</p>}
        </div>
      </Link>

      {showActions && (
        <>
          <QuickActions
            movie={movie}
            extraAction={extraAction}
            onMore={() => {
              setMenuMounted(true);
              setMenuOpen(true);
            }}
          />
          {menuMounted && <MovieActionsDialog open={menuOpen} onClose={() => setMenuOpen(false)} movie={movie} />}
        </>
      )}
    </article>
  );
}
