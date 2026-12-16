import { useRef } from 'react';
import { cn } from '../../lib/cn';
import { useApi } from '../../lib/queries';
import { useInView } from '../../hooks/useInView';
import { Rail, railListClass } from '../ui/Rail';
import { PosterSkeleton } from '../ui/Skeleton';
import { ErrorState } from '../ui/States';
import { MovieCard } from './MovieCard';

export const ROW_ITEM_WIDTH = 'w-[9.25rem] sm:w-[10.5rem] lg:w-[11.25rem]';

function toList(data) {
  if (Array.isArray(data)) return data;
  return data?.results ?? [];
}

/**
 * A titled, horizontally scrolling row of movie cards.
 * Pass `movies` directly, or a `query` definition that is fetched once the row nears the viewport.
 */
export function MovieRow({
  query,
  movies: moviesProp,
  select = toList,
  limit = 20,
  cardSubtitle,
  renderBadge,
  hideWhenEmpty = true,
  emptyMessage,
  eager = false,
  bleed = true,
  ...railProps
}) {
  const sectionRef = useRef(null);
  const inView = useInView(sectionRef);
  const result = useApi(query ?? null, { enabled: Boolean(query) && (eager || inView), keepPrevious: true });

  const movies = moviesProp ?? (result.data !== undefined ? select(result.data).slice(0, limit) : undefined);
  const loading = movies === undefined && !result.isError;

  if (movies && movies.length === 0 && hideWhenEmpty && !emptyMessage) return null;

  let status = null;
  if (result.isError && !movies) status = <ErrorState compact error={result.error} onRetry={result.refetch} />;
  else if (movies && movies.length === 0) status = <p className="text-sm text-fg-muted">{emptyMessage}</p>;

  return (
    <Rail
      {...railProps}
      bleed={bleed}
      sectionRef={sectionRef}
      contentKey={loading ? -1 : movies?.length}
      status={status}
    >
      {loading ? (
        <div role="status" aria-label={`Loading ${railProps.title}`} className={railListClass}>
          {Array.from({ length: 8 }, (_, index) => (
            <PosterSkeleton key={index} className={cn(ROW_ITEM_WIDTH, 'shrink-0')} />
          ))}
        </div>
      ) : (
        <ul className={cn(railListClass, result.isPlaceholder && 'opacity-60 transition-opacity')}>
          {movies.map((movie, index) => (
            <li key={movie.id} className={cn(ROW_ITEM_WIDTH, 'shrink-0 snap-start')}>
              <MovieCard movie={movie} priority={eager && index < 6} subtitle={cardSubtitle?.(movie)} badge={renderBadge?.(movie)} />
            </li>
          ))}
        </ul>
      )}
    </Rail>
  );
}
