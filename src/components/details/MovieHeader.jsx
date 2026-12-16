import { useState } from 'react';
import { Link } from 'react-router';
import {
  BookmarkCheck,
  BookmarkPlus,
  Check,
  Eye,
  FolderPlus,
  Heart,
  Play,
  Share2,
  Star,
} from 'lucide-react';
import { cn } from '../../lib/cn';
import { discoverHref } from '../../lib/discover';
import { formatCount, formatDate, formatRuntime, yearOf } from '../../lib/format';
import { RATING_LABELS } from '../../lib/ratings';
import { backdropSrcSet, posterSrcSet, tmdbImage } from '../../lib/images';
import { useStore } from '../../lib/storage';
import { useMovieActions } from '../../hooks/useMovieActions';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { useFeedback } from '../ui/feedbackContext';
import { Img } from '../ui/Img';
import { CollectionPicker } from '../movie/CollectionPicker';
import { PosterFallback } from '../movie/Poster';
import { RatingInput } from '../movie/RatingInput';
import { TrailerDialog } from '../movie/TrailerDialog';

function ScoreRing({ value, count }) {
  const percent = Math.round((value || 0) * 10);
  const color = percent >= 70 ? 'text-emerald-400' : percent >= 50 ? 'text-amber-400' : 'text-rose-400';
  const circumference = 2 * Math.PI * 20;
  return (
    <div className="flex items-center gap-3">
      <div className="relative size-14 shrink-0">
        <svg viewBox="0 0 48 48" className="size-full -rotate-90" aria-hidden="true">
          <circle cx="24" cy="24" r="20" fill="none" strokeWidth="4" className="stroke-white/15" />
          <circle
            cx="24"
            cy="24"
            r="20"
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
            stroke="currentColor"
            className={color}
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - percent / 100)}
          />
        </svg>
        <span className="absolute inset-0 grid place-items-center text-sm font-bold tabular-nums text-white">
          {value > 0 ? value.toFixed(1) : '—'}
        </span>
      </div>
      <div className="text-xs leading-tight text-white/70">
        <span className="block font-semibold text-white">TMDB score</span>
        {count > 0 ? `${formatCount(count)} votes` : 'Not enough votes yet'}
      </div>
    </div>
  );
}

function ShareButton({ movie }) {
  const { toast } = useFeedback();
  const share = async () => {
    const url = window.location.href;
    const title = `${movie.title}${movie.release_date ? ` (${yearOf(movie.release_date)})` : ''}`;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast({ title: 'Link copied', description: title, tone: 'success' });
    } catch (error) {
      if (error?.name !== 'AbortError') toast({ title: 'Couldn’t share this page', tone: 'error' });
    }
  };
  return (
    <Button variant="glass" size="lg" iconOnly onClick={share} aria-label="Share" title="Share">
      <Share2 aria-hidden="true" className="size-5" />
    </Button>
  );
}

function ActionBar({ movie, onTrailer, hasTrailer }) {
  const actions = useMovieActions(movie);
  const [dialog, setDialog] = useState(null);
  const watchedEntry = useStore((s) => s.watched.find((entry) => entry.id === movie.id) ?? null);

  return (
    <>
      <div className="flex flex-wrap items-center gap-2.5">
        {hasTrailer && (
          <Button variant="white" size="lg" onClick={onTrailer}>
            <Play aria-hidden="true" className="size-[18px] fill-current" /> Trailer
          </Button>
        )}
        <Button
          variant={actions.inWatchlist ? 'glass' : 'primary'}
          size="lg"
          onClick={actions.toggleWatchlist}
          aria-pressed={actions.inWatchlist}
          className={cn(actions.inWatchlist && 'bg-sky-500/25 ring-sky-300/40')}
        >
          {actions.inWatchlist ? (
            <BookmarkCheck aria-hidden="true" className="size-[18px]" />
          ) : (
            <BookmarkPlus aria-hidden="true" className="size-[18px]" />
          )}
          {actions.inWatchlist ? 'On watchlist' : 'Watchlist'}
        </Button>
        <Button
          variant="glass"
          size="lg"
          onClick={actions.toggleWatched}
          aria-pressed={actions.isWatched}
          className={cn(actions.isWatched && 'bg-emerald-500/25 ring-emerald-300/40')}
        >
          {actions.isWatched ? <Check aria-hidden="true" className="size-[18px]" /> : <Eye aria-hidden="true" className="size-[18px]" />}
          {actions.isWatched ? 'Watched' : 'Mark watched'}
        </Button>
        <Button
          variant="glass"
          size="lg"
          iconOnly
          onClick={actions.toggleFavorite}
          aria-pressed={actions.isFavorite}
          aria-label="Favorite"
          title={actions.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          className={cn(actions.isFavorite && 'bg-rose-500/90 ring-rose-300/40 hover:bg-rose-500')}
        >
          <Heart aria-hidden="true" className={cn('size-5', actions.isFavorite && 'fill-current')} />
        </Button>
        <Button
          variant="glass"
          size="lg"
          iconOnly={!actions.rating}
          onClick={() => setDialog('rate')}
          aria-label={actions.rating ? `Your rating: ${actions.rating} out of 10. Change rating` : 'Rate this movie'}
          title="Rate"
          className={cn(actions.rating && 'bg-amber-400/20 px-4 ring-amber-300/40')}
        >
          <Star aria-hidden="true" className={cn('size-5', actions.rating && 'fill-amber-400 text-amber-400')} />
          {actions.rating ? <span className="tabular-nums">{actions.rating}/10</span> : null}
        </Button>
        <Button variant="glass" size="lg" iconOnly onClick={() => setDialog('collections')} aria-label="Add to a collection" title="Add to a collection">
          <FolderPlus aria-hidden="true" className="size-5" />
        </Button>
        <ShareButton movie={movie} />
      </div>

      {watchedEntry && (
        <p className="mt-3 text-sm text-white/70">
          <Check aria-hidden="true" className="mr-1 inline size-4 text-emerald-400" />
          You watched this{watchedEntry.watchedDate ? ` on ${formatDate(watchedEntry.watchedDate)}` : ''}
          {actions.rating ? ` and rated it ${actions.rating}/10 · ${RATING_LABELS[actions.rating]}` : ''}
        </p>
      )}

      <Dialog open={dialog === 'rate'} onClose={() => setDialog(null)} title={`Rate ${movie.title}`} description="Ratings are private and stay in this browser." size="sm">
        <div className="flex flex-col items-center gap-4 py-3">
          <RatingInput value={actions.rating} onChange={actions.rate} size={40} autoFocus />
          {actions.rating ? (
            <button type="button" onClick={() => actions.rate(null)} className="text-sm text-fg-muted underline-offset-4 hover:text-danger hover:underline">
              Remove rating
            </button>
          ) : null}
        </div>
      </Dialog>
      <Dialog open={dialog === 'collections'} onClose={() => setDialog(null)} title="Add to a collection" description={movie.title} size="sm">
        <CollectionPicker movie={movie} />
      </Dialog>
    </>
  );
}

/** Cinematic header for the movie page: backdrop, poster, key facts and every library action. */
export function MovieHeader({ movie }) {
  const [trailerOpen, setTrailerOpen] = useState(false);
  const year = yearOf(movie.release_date);
  const runtime = formatRuntime(movie.runtime);
  const genres = (movie.genres || []).slice(0, 4);
  const directors = movie.directors || [];
  const writers = movie.writers || [];

  return (
    <header className="dark grain relative -mt-16 overflow-hidden bg-[#0b0b0f] text-fg">
      <div aria-hidden="true" className="absolute inset-0">
        {movie.backdrop_path && (
          <Img
            src={tmdbImage(movie.backdrop_path, 'w1280')}
            srcSet={backdropSrcSet(movie.backdrop_path)}
            sizes="100vw"
            loading="eager"
            fetchPriority="high"
            className="size-full object-cover object-[50%_20%]"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/60 to-black/15" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/25 to-black/45" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-page to-transparent" />
      </div>

      <div className="container-page relative grid gap-8 pb-16 pt-28 sm:pt-32 md:grid-cols-[15rem_1fr] md:items-end lg:grid-cols-[18rem_1fr] lg:gap-12 lg:pb-20 lg:pt-40">
        <div className="mx-auto w-44 overflow-hidden rounded-2xl bg-surface-2 shadow-2xl shadow-black/60 ring-1 ring-white/10 sm:w-52 md:mx-0 md:w-full">
          <div className="aspect-[2/3]">
            <Img
              src={tmdbImage(movie.poster_path, 'w500')}
              srcSet={posterSrcSet(movie.poster_path)}
              sizes="(min-width: 1024px) 288px, (min-width: 768px) 240px, 208px"
              loading="eager"
              alt={`${movie.title} poster`}
              className="size-full object-cover"
              fallback={<PosterFallback title={movie.title} />}
            />
          </div>
        </div>

        <div className="min-w-0 animate-fade-up">
          <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-white/75">
            {movie.certification && (
              <span className="rounded-md px-1.5 py-0.5 text-xs font-semibold text-white ring-1 ring-inset ring-white/40" title="US rating">
                {movie.certification}
              </span>
            )}
            {year && <span>{year}</span>}
            {runtime && <span>{runtime}</span>}
            {genres.length > 0 && (
              <span className="flex flex-wrap gap-x-1.5">
                {genres.map((genre, index) => (
                  <span key={genre.id}>
                    <Link to={discoverHref({ genres: [genre.id] })} className="hover:text-white hover:underline">
                      {genre.name}
                    </Link>
                    {index < genres.length - 1 && <span aria-hidden="true">,</span>}
                  </span>
                ))}
              </span>
            )}
          </div>

          <h1 className="text-balance font-display text-5xl leading-[0.95] tracking-tight text-white sm:text-6xl lg:text-7xl">
            {movie.title}
          </h1>
          {movie.tagline && <p className="mt-3 font-display text-xl italic text-white/70 sm:text-2xl">{movie.tagline}</p>}

          <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-4">
            <ScoreRing value={movie.vote_average} count={movie.vote_count} />
            {directors.length > 0 && (
              <div className="text-sm">
                <span className="block text-xs text-white/60">{directors.length > 1 ? 'Directors' : 'Director'}</span>
                {directors.map((person, index) => (
                  <span key={person.id}>
                    <Link to={`/person/${person.id}`} className="font-semibold text-white hover:underline">
                      {person.name}
                    </Link>
                    {index < directors.length - 1 && ', '}
                  </span>
                ))}
              </div>
            )}
            {writers.length > 0 && (
              <div className="hidden text-sm sm:block">
                <span className="block text-xs text-white/60">Written by</span>
                {writers.slice(0, 3).map((person, index, list) => (
                  <span key={person.id}>
                    <Link to={`/person/${person.id}`} className="font-semibold text-white hover:underline">
                      {person.name}
                    </Link>
                    {index < list.length - 1 && ', '}
                  </span>
                ))}
              </div>
            )}
          </div>

          {movie.overview && <p className="mt-6 max-w-3xl text-[15px] leading-relaxed text-white/80 sm:text-base">{movie.overview}</p>}

          <div className="mt-7">
            <ActionBar movie={movie} hasTrailer={movie.videos?.length > 0} onTrailer={() => setTrailerOpen(true)} />
          </div>
        </div>
      </div>

      <TrailerDialog open={trailerOpen} onClose={() => setTrailerOpen(false)} title={movie.title} videos={movie.videos} />
    </header>
  );
}

export function MovieHeaderSkeleton() {
  return (
    <div className="dark relative -mt-16 bg-[#0b0b0f]">
      <div className="container-page grid gap-8 pb-16 pt-28 sm:pt-32 md:grid-cols-[15rem_1fr] md:items-end lg:grid-cols-[18rem_1fr] lg:gap-12 lg:pb-20 lg:pt-40">
        <div className="skeleton mx-auto aspect-[2/3] w-44 rounded-2xl sm:w-52 md:mx-0 md:w-full" />
        <div className="flex flex-col gap-4">
          <div className="skeleton h-4 w-48 rounded" />
          <div className="skeleton h-16 w-4/5 rounded-xl" />
          <div className="skeleton h-14 w-64 rounded-xl" />
          <div className="skeleton h-20 w-full max-w-2xl rounded-xl" />
          <div className="flex gap-3">
            <div className="skeleton h-12 w-32 rounded-xl" />
            <div className="skeleton h-12 w-36 rounded-xl" />
          </div>
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-page to-transparent" />
    </div>
  );
}
