import { Link } from 'react-router';
import { Film } from 'lucide-react';
import { cn } from '../../lib/cn';
import { formatRelative, pluralize } from '../../lib/format';
import { tmdbImage } from '../../lib/images';
import { Img } from '../ui/Img';

/** Poster mosaic of the first four movies in a collection. */
export function CollectionMosaic({ movies, className }) {
  const posters = movies.filter((movie) => movie.poster_path).slice(0, 4);
  if (posters.length === 0) {
    return (
      <div className={cn('grid place-items-center bg-gradient-to-br from-violet-500/30 via-surface-2 to-surface-3', className)}>
        <Film aria-hidden="true" className="size-8 text-coll" />
      </div>
    );
  }
  return (
    <div className={cn('grid grid-cols-4 gap-0.5 bg-surface-3', className)}>
      {Array.from({ length: 4 }, (_, index) => {
        const movie = posters[index];
        return (
          <div key={movie?.id ?? `empty-${index}`} className="relative h-full overflow-hidden bg-surface-2">
            {movie && <Img src={tmdbImage(movie.poster_path, 'w185')} className="absolute inset-0 size-full object-cover" />}
          </div>
        );
      })}
    </div>
  );
}

export function CollectionCard({ collection }) {
  return (
    <Link
      to={`/collections/${collection.id}`}
      className="group/collection flex flex-col overflow-hidden rounded-2xl bg-surface ring-1 ring-line transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/20 hover:ring-line-strong"
    >
      <CollectionMosaic movies={collection.movies} className="aspect-[2.2/1]" />
      <div className="flex flex-1 flex-col p-4">
        <h2 className="line-clamp-1 text-base font-semibold text-fg transition-colors group-hover/collection:text-accent-text">
          {collection.name}
        </h2>
        {collection.description && <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-fg-muted">{collection.description}</p>}
        <p className="mt-auto pt-3 text-xs text-fg-subtle">
          {pluralize(collection.movies.length, 'movie')} · updated {formatRelative(collection.updatedAt)}
        </p>
      </div>
    </Link>
  );
}
