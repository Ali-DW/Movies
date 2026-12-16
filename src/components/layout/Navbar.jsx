import { Link, NavLink, useLocation, useMatches } from 'react-router';
import {
  BookmarkCheck,
  ChartNoAxesColumn,
  Eye,
  FolderHeart,
  Heart,
  Moon,
  Search,
  Settings,
  Sun,
  UserRound,
} from 'lucide-react';
import { cn } from '../../lib/cn';
import { isLibraryPath } from '../../lib/nav';
import { useStore } from '../../lib/storage';
import { useScrolled } from '../../hooks/useScrolled';
import { toggleTheme, useResolvedTheme } from '../../hooks/useTheme';
import { Menu, menuItemClass } from '../ui/Menu';
import { Logo } from './Logo';
import { SearchBox } from './SearchBox';

function NavItem({ to, end, active, children }) {
  return (
    <NavLink
      to={to}
      end={end}
      aria-current={active ? 'page' : undefined}
      className={({ isActive }) =>
        cn(
          'relative rounded-full px-3.5 py-2 text-sm font-medium transition-colors',
          isActive || active ? 'bg-fg/[0.08] text-fg' : 'text-fg-muted hover:text-fg',
        )
      }
    >
      {children}
    </NavLink>
  );
}

const iconButton =
  'grid size-10 place-items-center rounded-full text-fg-muted transition-colors hover:bg-fg/[0.08] hover:text-fg';

function ThemeButton({ className }) {
  const resolved = useResolvedTheme();
  const next = resolved === 'dark' ? 'light' : 'dark';
  return (
    <button
      type="button"
      onClick={() => toggleTheme(resolved)}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      className={cn(iconButton, className)}
    >
      {resolved === 'dark' ? <Sun aria-hidden="true" className="size-5" /> : <Moon aria-hidden="true" className="size-5" />}
    </button>
  );
}

function Count({ value }) {
  if (!value) return null;
  return <span className="ml-auto text-xs tabular-nums text-fg-subtle">{value}</span>;
}

function ProfileMenu() {
  const watchlist = useStore((s) => s.watchlist.length);
  const favorites = useStore((s) => s.favorites.length);
  const watched = useStore((s) => s.watched.length);
  const collections = useStore((s) => s.collections.length);

  return (
    <Menu
      label="Your library"
      trigger={(props) => (
        <button type="button" {...props} className={cn(iconButton, 'ring-1 ring-inset ring-line')}>
          <UserRound aria-hidden="true" className="size-5" />
        </button>
      )}
    >
      <p className="px-3 pb-1.5 pt-2 text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">Your library</p>
      <Link role="menuitem" to="/watchlist" className={menuItemClass}>
        <BookmarkCheck aria-hidden="true" className="size-4 text-list" /> Watchlist <Count value={watchlist} />
      </Link>
      <Link role="menuitem" to="/favorites" className={menuItemClass}>
        <Heart aria-hidden="true" className="size-4 text-fav" /> Favorites <Count value={favorites} />
      </Link>
      <Link role="menuitem" to="/watched" className={menuItemClass}>
        <Eye aria-hidden="true" className="size-4 text-seen" /> Watched <Count value={watched} />
      </Link>
      <Link role="menuitem" to="/collections" className={menuItemClass}>
        <FolderHeart aria-hidden="true" className="size-4 text-coll" /> Collections <Count value={collections} />
      </Link>
      <div role="separator" className="my-1.5 h-px bg-line" />
      <Link role="menuitem" to="/library" className={menuItemClass}>
        <ChartNoAxesColumn aria-hidden="true" className="size-4 text-fg-muted" /> Stats &amp; insights
      </Link>
      <Link role="menuitem" to="/settings" className={menuItemClass}>
        <Settings aria-hidden="true" className="size-4 text-fg-muted" /> Settings
      </Link>
    </Menu>
  );
}

/**
 * Top bar. On "immersive" pages (home, movie, person) it starts transparent over
 * the artwork and turns solid once the page scrolls.
 */
export function Navbar({ onOpenSearch, searchInputRef }) {
  const scrolled = useScrolled();
  const matches = useMatches();
  const location = useLocation();
  const immersive = matches.some((match) => match.handle?.immersive);
  const transparent = immersive && !scrolled;

  return (
    <header
      className={cn(
        'sticky top-0 z-40 h-16 border-b transition-[background-color,border-color] duration-300',
        transparent
          ? 'dark border-transparent bg-gradient-to-b bg-origin-border from-black/50 to-transparent'
          : 'border-line bg-bg/80 backdrop-blur-xl backdrop-saturate-150',
      )}
    >
      <div className="container-page flex h-full items-center gap-3 md:gap-6">
        <Logo />

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          <NavItem to="/" end>
            Home
          </NavItem>
          <NavItem to="/discover">Discover</NavItem>
          <NavItem to="/library" active={isLibraryPath(location.pathname)}>
            Library
          </NavItem>
        </nav>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <SearchBox className="hidden w-[min(26rem,34vw)] md:block" inputRef={searchInputRef} />
          <button type="button" onClick={onOpenSearch} aria-label="Search" className={cn(iconButton, 'md:hidden')}>
            <Search aria-hidden="true" className="size-5" />
          </button>
          <ThemeButton />
          <div className="hidden md:block">
            <ProfileMenu />
          </div>
          <Link to="/settings" aria-label="Settings" className={cn(iconButton, 'md:hidden')}>
            <Settings aria-hidden="true" className="size-5" />
          </Link>
        </div>
      </div>
    </header>
  );
}
