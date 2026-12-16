import { NavLink, Outlet } from 'react-router';
import { cn } from '../../lib/cn';
import { useStore, useWatched, useWatchlist } from '../../lib/storage';
import { useRuntimeBackfill } from '../../hooks/useRuntimeBackfill';

function Tab({ to, end, label, count }) {
  return (
    <li>
      <NavLink
        to={to}
        end={end}
        className={({ isActive }) =>
          cn(
            'relative inline-flex h-11 items-center gap-2 whitespace-nowrap px-1 text-sm font-medium transition-colors',
            'after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-full after:transition-colors',
            isActive ? 'text-fg after:bg-accent' : 'text-fg-muted after:bg-transparent hover:text-fg',
          )
        }
      >
        {label}
        {count > 0 && (
          <span className="rounded-full bg-surface-2 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-fg-muted ring-1 ring-inset ring-line">
            {count}
          </span>
        )}
      </NavLink>
    </li>
  );
}

/** Shared frame for the library pages: a tab bar with live counts. */
export default function LibraryLayout() {
  const watchlist = useStore((s) => s.watchlist.length);
  const favorites = useStore((s) => s.favorites.length);
  const watched = useStore((s) => s.watched.length);
  const collections = useStore((s) => s.collections.length);
  const watchlistMovies = useWatchlist();
  const watchedMovies = useWatched();
  // Runtimes feed the watch-time totals on these pages.
  useRuntimeBackfill([...watchlistMovies, ...watchedMovies]);

  return (
    <div className="container-page pb-8 pt-6 sm:pt-8">
      <nav aria-label="Library" className="fade-x -mx-4 mb-8 overflow-x-auto border-b border-line px-4 scrollbar-none sm:mx-0 sm:px-0 sm:[mask-image:none]">
        <ul className="flex w-max gap-6">
          <Tab to="/library" end label="Overview" />
          <Tab to="/watchlist" label="Watchlist" count={watchlist} />
          <Tab to="/favorites" label="Favorites" count={favorites} />
          <Tab to="/watched" label="Watched" count={watched} />
          <Tab to="/collections" label="Collections" count={collections} />
        </ul>
      </nav>
      <Outlet />
    </div>
  );
}
