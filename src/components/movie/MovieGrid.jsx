import { cn } from '../../lib/cn';
import { MovieCard } from './MovieCard';
import { MovieListItem } from './MovieListItem';

export const GRID_CLASSES =
  'grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-x-4 gap-y-7 sm:grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] sm:gap-x-5';

/**
 * Movies as a responsive poster grid or a detailed list.
 * `renderExtra(movie)` adds content under list items (e.g. watched date controls).
 */
export function MovieGrid({
  movies,
  view = 'grid',
  className,
  priorityCount = 6,
  cardSubtitle,
  renderExtra,
  renderBadge,
  renderAction,
}) {
  if (view === 'list') {
    return (
      <ul className={cn('flex flex-col gap-3', className)}>
        {movies.map((movie, index) => (
          <li key={movie.id} className="animate-fade-up" style={{ animationDelay: `${Math.min(index, 10) * 35}ms` }}>
            <MovieListItem movie={movie} extra={renderExtra?.(movie)} trailing={renderAction?.(movie)} priority={index < 3} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul className={cn(GRID_CLASSES, className)}>
      {movies.map((movie, index) => (
        <li key={movie.id} className="animate-fade-up" style={{ animationDelay: `${Math.min(index, 14) * 30}ms` }}>
          <MovieCard
            movie={movie}
            priority={index < priorityCount}
            subtitle={cardSubtitle?.(movie)}
            badge={renderBadge?.(movie)}
            extraAction={renderAction?.(movie)}
          />
        </li>
      ))}
    </ul>
  );
}
