import { NavLink, useLocation } from 'react-router';
import { Bookmark, Compass, House, LibraryBig, Search } from 'lucide-react';
import { cn } from '../../lib/cn';
import { useStore } from '../../lib/storage';
import { isLibraryPath } from '../../lib/nav';

const itemClass = 'flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors';

function Tab({ to, end, icon: Icon, label, active, badge }) {
  return (
    <li className="h-full">
      <NavLink
        to={to}
        end={end}
        aria-current={active ? 'page' : undefined}
        className={({ isActive }) => cn(itemClass, isActive || active ? 'text-accent-text' : 'text-fg-muted hover:text-fg')}
      >
        <span className="relative">
          <Icon aria-hidden="true" className="size-[22px]" />
          {badge > 0 && (
            <span className="absolute -right-2.5 -top-1.5 min-w-4 rounded-full bg-list px-1 text-center text-[10px] font-bold leading-4 text-white">
              {badge > 99 ? '99+' : badge}
              <span className="sr-only"> movies</span>
            </span>
          )}
        </span>
        {label}
      </NavLink>
    </li>
  );
}

/** Bottom tab bar for phones and small tablets. */
export function MobileNav({ onOpenSearch }) {
  const location = useLocation();
  const watchlistCount = useStore((s) => s.watchlist.length);
  const libraryActive = isLibraryPath(location.pathname) && !location.pathname.startsWith('/watchlist');

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl backdrop-saturate-150 md:hidden"
    >
      <ul className="mx-auto grid h-16 max-w-lg grid-cols-5">
        <Tab to="/" end icon={House} label="Home" />
        <Tab to="/discover" icon={Compass} label="Discover" />
        <li className="h-full">
          <button
            type="button"
            onClick={onOpenSearch}
            className={cn(itemClass, 'w-full', location.pathname === '/search' ? 'text-accent-text' : 'text-fg-muted hover:text-fg')}
          >
            <Search aria-hidden="true" className="size-[22px]" />
            Search
          </button>
        </li>
        <Tab to="/watchlist" icon={Bookmark} label="Watchlist" badge={watchlistCount} />
        <Tab to="/library" icon={LibraryBig} label="Library" active={libraryActive} />
      </ul>
    </nav>
  );
}
