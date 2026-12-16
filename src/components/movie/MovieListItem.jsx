import { useState } from 'react';
import { Link } from 'react-router';
import { BookmarkCheck, BookmarkPlus, Ellipsis, Eye, Heart, Star } from 'lucide-react';
import { cn } from '../../lib/cn';
import { formatRuntime, yearOf } from '../../lib/format';
import { genreIdsOf, genreNames } from '../../lib/genres';
import { posterSrcSet, tmdbImage } from '../../lib/images';
import { prefetch, queries } from '../../lib/queries';
import { useMovieActions } from '../../hooks/useMovieActions';
import { Img } from '../ui/Img';
import { MovieActionsDialog } from './MovieActionsDialog';
import { PosterFallback } from './Poster';

const actionButton =
  'grid size-9 place-items-center rounded-full ring-1 ring-inset transition-colors focus-visible:outline-offset-2';

/** A movie as a wide row: poster, details, overview and inline library actions. */
export function MovieListItem({ movie, extra, trailing, priority = false }) {
  const actions = useMovieActions(movie);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuMounted, setMenuMounted] = useState(false);

  const year = yearOf(movie.release_date);
  const genres = genreNames(genreIdsOf(movie), 3);
  const meta = [year, formatRuntime(movie.runtime), genres.join(', ')].filter(Boolean);

  return (
    <article className="group/item relative flex gap-4 rounded-2xl bg-surface p-3 ring-1 ring-line transition-colors hover:bg-surface-2/60 sm:gap-5 sm:p-4">
      <Link
        to={`/movie/${movie.id}`}
        onPointerEnter={() => prefetch(queries.movie(movie.id))}
        className="relative aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-lg bg-surface-2 ring-1 ring-line sm:w-24"
        tabIndex={-1}
        aria-hidden="true"
      >
        <Img
          key={movie.poster_path}
          src={tmdbImage(movie.poster_path, 'w185')}
          srcSet={posterSrcSet(movie.poster_path)}
          sizes="96px"
          loading={priority ? 'eager' : 'lazy'}
          className="size-full object-cover"
          fallback={<PosterFallback title="" />}
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold leading-snug text-fg sm:text-lg">
              <Link
                to={`/movie/${movie.id}`}
                onPointerEnter={() => prefetch(queries.movie(movie.id))}
                className="rounded transition-colors hover:text-accent-text"
              >
                {movie.title}
              </Link>
            </h3>
            {meta.length > 0 && <p className="mt-0.5 text-sm text-fg-muted">{meta.join(' · ')}</p>}
          </div>
          {movie.vote_average > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-surface-2 px-2 py-1 text-sm font-semibold tabular-nums text-fg ring-1 ring-line">
              <Star aria-hidden="true" className="size-3.5 fill-accent text-accent" />
              <span className="sr-only">TMDB rating</span>
              {movie.vote_average.toFixed(1)}
            </span>
          )}
        </div>

        {movie.overview && (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-fg-muted max-sm:hidden">{movie.overview}</p>
        )}

        {extra && <div className="mt-2 text-sm">{extra}</div>}

        <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
          <button
            type="button"
            onClick={actions.toggleWatchlist}
            aria-pressed={actions.inWatchlist}
            aria-label={actions.inWatchlist ? 'In watchlist' : 'Add to watchlist'}
            title={actions.inWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
            className={cn(
              actionButton,
              actions.inWatchlist ? 'bg-list text-white ring-list' : 'text-fg-muted ring-line-strong hover:text-list',
            )}
          >
            {actions.inWatchlist ? <BookmarkCheck aria-hidden="true" className="size-4" /> : <BookmarkPlus aria-hidden="true" className="size-4" />}
          </button>
          <button
            type="button"
            onClick={actions.toggleFavorite}
            aria-pressed={actions.isFavorite}
            aria-label="Favorite"
            title={actions.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            className={cn(
              actionButton,
              actions.isFavorite ? 'bg-fav text-white ring-fav' : 'text-fg-muted ring-line-strong hover:text-fav',
            )}
          >
            <Heart aria-hidden="true" className={cn('size-4', actions.isFavorite && 'fill-current')} />
          </button>
          <button
            type="button"
            onClick={actions.toggleWatched}
            aria-pressed={actions.isWatched}
            aria-label="Watched"
            title={actions.isWatched ? 'Remove from watched' : 'Mark as watched'}
            className={cn(
              actionButton,
              actions.isWatched ? 'bg-seen text-white ring-seen' : 'text-fg-muted ring-line-strong hover:text-seen',
            )}
          >
            <Eye aria-hidden="true" className="size-4" />
          </button>
          {actions.rating ? (
            <span className="inline-flex h-9 items-center gap-1 rounded-full bg-accent/15 px-3 text-sm font-semibold text-accent-text">
              <Star aria-hidden="true" className="size-3.5 fill-current" /> {actions.rating}/10
              <span className="sr-only">your rating</span>
            </span>
          ) : null}
          {trailing && <span className="ml-auto flex items-center">{trailing}</span>}
          <button
            type="button"
            onClick={() => {
              setMenuMounted(true);
              setMenuOpen(true);
            }}
            aria-haspopup="dialog"
            aria-label={`More actions for ${movie.title}`}
            title="Rate, add to a collection…"
            className={cn(actionButton, !trailing && 'ml-auto', 'text-fg-muted ring-line-strong hover:text-fg')}
          >
            <Ellipsis aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>

      {menuMounted && <MovieActionsDialog open={menuOpen} onClose={() => setMenuOpen(false)} movie={movie} />}
    </article>
  );
}
