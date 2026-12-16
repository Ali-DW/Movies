import { useRef, useState } from 'react';
import { BookmarkCheck, BookmarkPlus, ChevronLeft, ChevronRight, Heart, Info, Pause, Play, Star } from 'lucide-react';
import { cn } from '../../lib/cn';
import { yearOf } from '../../lib/format';
import { genreIdsOf, genreNames } from '../../lib/genres';
import { backdropSrcSet, tmdbImage } from '../../lib/images';
import { prefetch, queries } from '../../lib/queries';
import { usePreferences } from '../../lib/storage';
import { useMovieActions } from '../../hooks/useMovieActions';
import { usePrefersReducedMotion } from '../../hooks/useMediaQuery';
import { Button, LinkButton } from '../ui/Button';
import { Skeleton } from '../ui/Skeleton';
import { TrailerDialog } from './TrailerDialog';

const SLIDE_MS = 8000;

function HeroActions({ movie, onTrailer }) {
  const actions = useMovieActions(movie);
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <Button
        variant="white"
        size="lg"
        onClick={onTrailer}
        onPointerEnter={() => prefetch(queries.videos(movie.id))}
        className="max-sm:h-11 max-sm:px-5"
      >
        <Play aria-hidden="true" className="size-[18px] fill-current" /> Trailer
      </Button>
      <LinkButton
        to={`/movie/${movie.id}`}
        variant="glass"
        size="lg"
        onPointerEnter={() => prefetch(queries.movie(movie.id))}
        className="max-sm:h-11 max-sm:px-5"
      >
        <Info aria-hidden="true" className="size-[18px]" /> Details
      </LinkButton>
      <Button
        variant="glass"
        size="lg"
        iconOnly
        onClick={actions.toggleWatchlist}
        aria-pressed={actions.inWatchlist}
        aria-label="In watchlist"
        title={actions.inWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
        className={cn('max-sm:size-11', actions.inWatchlist && 'bg-sky-500/90 ring-sky-300/40 hover:bg-sky-500')}
      >
        {actions.inWatchlist ? <BookmarkCheck aria-hidden="true" className="size-5" /> : <BookmarkPlus aria-hidden="true" className="size-5" />}
      </Button>
      <Button
        variant="glass"
        size="lg"
        iconOnly
        onClick={actions.toggleFavorite}
        aria-pressed={actions.isFavorite}
        aria-label="Favorite"
        title={actions.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
        className={cn('max-sm:size-11', actions.isFavorite && 'bg-rose-500/90 ring-rose-300/40 hover:bg-rose-500')}
      >
        <Heart aria-hidden="true" className={cn('size-5', actions.isFavorite && 'fill-current')} />
      </Button>
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <div className="dark relative -mt-16 h-[72svh] min-h-[30rem] max-h-[52rem] overflow-hidden bg-[#0b0b0f] sm:h-[78vh]">
      <div className="absolute inset-0 bg-gradient-to-br from-white/[0.04] to-transparent" />
      <div className="container-page relative flex h-full flex-col justify-end gap-4 pb-24 sm:pb-28">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-14 w-3/4 max-w-xl sm:h-20" />
        <Skeleton className="h-4 w-60" />
        <Skeleton className="hidden h-16 w-full max-w-xl sm:block" />
        <div className="flex gap-3">
          <Skeleton className="h-12 w-32 rounded-xl" />
          <Skeleton className="h-12 w-32 rounded-xl" />
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-page to-transparent" />
    </div>
  );
}

/**
 * Auto-advancing billboard of featured movies. Accessible carousel: it can be paused,
 * stops while hovered or focused, honours reduced motion, and supports swipe and arrow keys.
 */
export function Hero({ movies, eyebrow = 'Trending' }) {
  const preferences = usePreferences();
  const reducedMotion = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);
  const [previous, setPrevious] = useState(null);
  const [userPaused, setUserPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const swipe = useRef(null);

  const count = movies.length;
  const safeIndex = count ? index % count : 0;
  const movie = movies[safeIndex];
  const canAutoplay = preferences.heroAutoplay && !reducedMotion && count > 1;
  const running = canAutoplay && !userPaused && !interacting && !trailerOpen;

  if (!movie) return null;

  const goTo = (next) => {
    const target = (next + count) % count;
    if (target === safeIndex) return;
    setPrevious(safeIndex);
    setIndex(target);
  };

  const nextIndex = (safeIndex + 1) % count;
  const mounted = new Set([safeIndex, nextIndex, previous].filter((value) => value !== null && value < count));
  const genres = genreNames(genreIdsOf(movie), 3);
  const year = yearOf(movie.release_date);

  return (
    <>
    <section
      aria-roledescription="carousel"
      aria-label="Featured movies"
      className="dark grain relative -mt-16 h-[72svh] min-h-[30rem] max-h-[52rem] touch-pan-y overflow-hidden bg-[#0b0b0f] text-fg sm:h-[78vh]"
      onPointerEnter={(event) => event.pointerType === 'mouse' && setInteracting(true)}
      onPointerLeave={(event) => event.pointerType === 'mouse' && setInteracting(false)}
      onFocus={() => setInteracting(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setInteracting(false);
      }}
      onKeyDown={(event) => {
        if (event.target.closest('input, textarea, [role="slider"]')) return;
        if (event.key === 'ArrowRight') goTo(safeIndex + 1);
        else if (event.key === 'ArrowLeft') goTo(safeIndex - 1);
      }}
      onPointerDown={(event) => {
        if (event.pointerType !== 'mouse') swipe.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerUp={(event) => {
        const start = swipe.current;
        swipe.current = null;
        if (!start) return;
        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) goTo(safeIndex + (dx < 0 ? 1 : -1));
      }}
    >
      {/* Backdrops: the current slide, the one fading out, and the next one (preloaded). */}
      <div aria-hidden="true" className="absolute inset-0">
        {movies.map((item, itemIndex) =>
          mounted.has(itemIndex) ? (
            <img
              key={item.id}
              src={tmdbImage(item.backdrop_path, 'w1280')}
              srcSet={backdropSrcSet(item.backdrop_path)}
              sizes="100vw"
              alt=""
              fetchPriority={itemIndex === 0 ? 'high' : 'low'}
              decoding="async"
              className={cn(
                'absolute inset-0 size-full object-cover object-[50%_25%] transition-opacity duration-1000 ease-out',
                itemIndex === safeIndex ? 'opacity-100' : 'opacity-0',
                (itemIndex === safeIndex || itemIndex === previous) && !reducedMotion && 'animate-ken-burns',
              )}
            />
          ) : null,
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/45 to-black/5" />
        <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/60 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-page to-transparent" />
      </div>

      <div
        aria-live={running ? 'off' : 'polite'}
        className="container-page relative flex h-full flex-col justify-end pb-24 sm:pb-28"
      >
        <div
          key={movie.id}
          role="group"
          aria-roledescription="slide"
          aria-label={`${safeIndex + 1} of ${count}: ${movie.title}`}
          className="max-w-2xl animate-fade-up"
        >
          <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            <span className="h-px w-6 bg-accent" aria-hidden="true" />
            {eyebrow} · #{safeIndex + 1}
          </p>
          <h2 className="text-balance font-display text-5xl leading-[0.95] tracking-tight text-white drop-shadow-lg sm:text-6xl lg:text-7xl">
            {movie.title}
          </h2>
          <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/80">
            {movie.vote_average > 0 && (
              <span className="inline-flex items-center gap-1 font-semibold text-white">
                <Star aria-hidden="true" className="size-4 fill-amber-400 text-amber-400" />
                {movie.vote_average.toFixed(1)}
                <span className="sr-only">out of 10</span>
              </span>
            )}
            {year && <span>{year}</span>}
            {genres.length > 0 && <span>{genres.join(' · ')}</span>}
          </p>
          {movie.overview && (
            <p className="mt-3 line-clamp-2 max-w-xl text-[15px] leading-relaxed text-white/75 sm:line-clamp-3">
              {movie.overview}
            </p>
          )}
          <div className="mt-6">
            <HeroActions movie={movie} onTrailer={() => setTrailerOpen(true)} />
          </div>
        </div>
      </div>

      {count > 1 && (
        <div className="container-page absolute inset-x-0 bottom-10 flex items-center justify-end gap-2 sm:bottom-12">
          <div className="mr-auto hidden items-center gap-1.5 sm:flex">
            <button
              type="button"
              onClick={() => goTo(safeIndex - 1)}
              aria-label="Previous movie"
              className="glass grid size-9 place-items-center rounded-full text-white ring-1 ring-white/15 transition-colors hover:bg-white/20"
            >
              <ChevronLeft aria-hidden="true" className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => goTo(safeIndex + 1)}
              aria-label="Next movie"
              className="glass grid size-9 place-items-center rounded-full text-white ring-1 ring-white/15 transition-colors hover:bg-white/20"
            >
              <ChevronRight aria-hidden="true" className="size-5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5" role="group" aria-label="Choose a featured movie">
            {movies.map((item, itemIndex) => {
              const active = itemIndex === safeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goTo(itemIndex)}
                  aria-label={`Show ${item.title}`}
                  aria-current={active ? 'true' : undefined}
                  className="group/dot grid h-6 place-items-center"
                >
                  <span
                    className={cn(
                      'relative block h-1 overflow-hidden rounded-full bg-white/30 transition-all duration-300 group-hover/dot:bg-white/50',
                      active ? 'w-10 sm:w-12' : 'w-4 sm:w-5',
                    )}
                  >
                    {active && (
                      <span
                        key={`${item.id}-${safeIndex}`}
                        className={cn('absolute inset-0 origin-left rounded-full bg-white', canAutoplay && 'animate-progress')}
                        style={canAutoplay ? { animationDuration: `${SLIDE_MS}ms`, animationPlayState: running ? 'running' : 'paused' } : undefined}
                        onAnimationEnd={() => goTo(safeIndex + 1)}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {canAutoplay && (
            <button
              type="button"
              onClick={() => setUserPaused((paused) => !paused)}
              aria-label={userPaused ? 'Resume slideshow' : 'Pause slideshow'}
              className="glass ml-1 grid size-9 place-items-center rounded-full text-white ring-1 ring-white/15 transition-colors hover:bg-white/20"
            >
              {userPaused ? <Play aria-hidden="true" className="size-4 fill-current" /> : <Pause aria-hidden="true" className="size-4 fill-current" />}
            </button>
          )}
        </div>
      )}

    </section>
    <TrailerDialog open={trailerOpen} onClose={() => setTrailerOpen(false)} movieId={movie.id} title={movie.title} />
    </>
  );
}
