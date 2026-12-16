import { useState } from 'react';
import { Bookmark, Check, Dices, Info, RefreshCw, Shuffle } from 'lucide-react';
import { LibraryListPage } from '../../components/library/LibraryListPage';
import { PosterFallback } from '../../components/movie/Poster';
import { Button, LinkButton } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Img } from '../../components/ui/Img';
import { formatDuration, formatRelative, formatRuntime, pluralize, yearOf } from '../../lib/format';
import { genreIdsOf, genreNames } from '../../lib/genres';
import { posterSrcSet, tmdbImage } from '../../lib/images';
import { estimateRuntime, useWatchlist } from '../../lib/storage';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useMovieActions } from '../../hooks/useMovieActions';

function PickContent({ movie, onAgain, canPickAgain, onClose }) {
  const actions = useMovieActions(movie);
  const meta = [yearOf(movie.release_date), formatRuntime(movie.runtime), genreNames(genreIdsOf(movie), 2).join(', ')].filter(Boolean);
  return (
    <div key={movie.id} className="flex animate-fade-in flex-col gap-5 sm:flex-row">
      <div className="mx-auto aspect-[2/3] w-36 shrink-0 overflow-hidden rounded-xl bg-surface-2 shadow-xl ring-1 ring-line sm:mx-0 sm:w-40">
        <Img
          key={movie.poster_path}
          src={tmdbImage(movie.poster_path, 'w342')}
          srcSet={posterSrcSet(movie.poster_path)}
          sizes="160px"
          className="size-full object-cover"
          fallback={<PosterFallback title={movie.title} />}
        />
      </div>
      <div className="flex min-w-0 flex-col">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent-text">Tonight’s pick</p>
        <h3 className="mt-1 font-display text-3xl leading-tight text-fg">{movie.title}</h3>
        {meta.length > 0 && <p className="mt-1 text-sm text-fg-muted">{meta.join(' · ')}</p>}
        {movie.overview && <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-fg-muted">{movie.overview}</p>}
        <div className="mt-5 flex flex-wrap gap-2">
          <LinkButton to={`/movie/${movie.id}`} variant="primary" onClick={onClose}>
            <Info aria-hidden="true" className="size-4" /> Details
          </LinkButton>
          {canPickAgain && (
            <Button variant="secondary" onClick={onAgain}>
              <RefreshCw aria-hidden="true" className="size-4" /> Pick again
            </Button>
          )}
          <Button
            variant="ghost"
            onClick={() => {
              actions.toggleWatched();
              onClose();
            }}
          >
            <Check aria-hidden="true" className="size-4" /> Watched it
          </Button>
        </div>
      </div>
    </div>
  );
}

/** "Can't decide?" — picks a random movie from the (filtered) watchlist. */
function PickForMe({ movies }) {
  const [pick, setPick] = useState(null);
  const choose = () => {
    const pool = movies.length > 1 && pick ? movies.filter((movie) => movie.id !== pick.id) : movies;
    setPick(pool[Math.floor(Math.random() * pool.length)] ?? null);
  };
  return (
    <>
      <Button variant="primary" onClick={choose} disabled={movies.length === 0}>
        <Dices aria-hidden="true" className="size-4" /> Pick for me
      </Button>
      <Dialog open={Boolean(pick)} onClose={() => setPick(null)} title="Can’t decide? Watch this" hideTitle size="lg">
        {pick && <PickContent movie={pick} onAgain={choose} canPickAgain={movies.length > 1} onClose={() => setPick(null)} />}
      </Dialog>
    </>
  );
}

export default function WatchlistPage() {
  useDocumentTitle('Watchlist');
  const watchlist = useWatchlist();
  const { minutes: estimate, known, exact } = estimateRuntime(watchlist);

  const summary = (
    <>
      {pluralize(watchlist.length, 'movie')}
      {estimate > 0 && (
        <>
          {' · '}
          {exact ? '' : 'about '}
          {formatDuration(estimate)} of watching
          {!exact && (
            <span className="text-fg-subtle"> (runtime known for {known})</span>
          )}
        </>
      )}
    </>
  );

  return (
    <LibraryListPage
      title="Watchlist"
      summary={summary}
      items={watchlist}
      dateField="dateAdded"
      sorts={['added', 'oldest', 'title', 'newest', 'score', 'shortest']}
      actions={(visible) => <PickForMe movies={visible} />}
      cardSubtitle={(movie) => (movie.dateAdded ? `Added ${formatRelative(movie.dateAdded)}` : undefined)}
      empty={{
        icon: Bookmark,
        tone: 'list',
        title: 'Your watchlist is empty',
        description: 'Save movies you want to see and they’ll wait for you here. Use the bookmark on any poster.',
        action: (
          <>
            <LinkButton to="/discover" variant="primary">
              <Shuffle aria-hidden="true" className="size-4" /> Discover movies
            </LinkButton>
            <LinkButton to="/discover?category=upcoming" variant="secondary">
              Coming soon
            </LinkButton>
          </>
        ),
      }}
    />
  );
}
