import { Link } from 'react-router';
import { Logo } from './Logo';

const linkClass = 'text-sm text-fg-muted transition-colors hover:text-fg';

function FooterLinks({ title, links }) {
  return (
    <div>
      <h2 className="text-xs font-semibold uppercase tracking-wider text-fg-subtle">{title}</h2>
      <ul className="mt-3 flex flex-col gap-2">
        {links.map(([to, label]) => (
          <li key={to}>
            <Link to={to} className={linkClass}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-20 border-t border-line bg-surface/40">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div className="sm:col-span-2 lg:col-span-1">
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-fg-muted">
            Discover movies, keep a watchlist, rate what you&apos;ve seen and curate your own collections. Created by Ali
            Slil.
          </p>
          <p className="mt-3 max-w-sm text-xs leading-relaxed text-fg-subtle">
            Your library lives only in this browser. Nothing is sent to a server, and you can export a backup from
            Settings at any time.
          </p>
        </div>
        <FooterLinks
          title="Explore"
          links={[
            ['/', 'Home'],
            ['/discover', 'Discover'],
            ['/discover?category=top_rated', 'Top rated'],
            ['/discover?category=upcoming', 'Coming soon'],
          ]}
        />
        <FooterLinks
          title="Library"
          links={[
            ['/watchlist', 'Watchlist'],
            ['/favorites', 'Favorites'],
            ['/watched', 'Watched'],
            ['/collections', 'Collections'],
          ]}
        />
        <FooterLinks
          title="App"
          links={[
            ['/library', 'Stats & insights'],
            ['/settings', 'Settings'],
            ['/settings#backup', 'Backup & restore'],
          ]}
        />
      </div>
      <div className="border-t border-line">
        <div className="container-page flex flex-col gap-3 py-6 text-xs leading-relaxed text-fg-subtle md:flex-row md:items-center md:justify-between">
          <p className="max-w-3xl">
            Movie data and images from{' '}
            <a href="https://www.themoviedb.org/" target="_blank" rel="noopener noreferrer" className="font-medium text-fg-muted underline-offset-2 hover:underline">
              TMDB
            </a>
            . This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming availability by{' '}
            <a href="https://www.justwatch.com/" target="_blank" rel="noopener noreferrer" className="font-medium text-fg-muted underline-offset-2 hover:underline">
              JustWatch
            </a>
            . Genre photos from{' '}
            <a
              href="https://github.com/ali-dw/Movies/blob/main/src/assets/genres/CREDITS.md"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-fg-muted underline-offset-2 hover:underline"
            >
              Wikimedia Commons
            </a>{' '}
            contributors.
          </p>
          <p className="shrink-0">© {year} YML · Your Movie List</p>
        </div>
      </div>
    </footer>
  );
}
