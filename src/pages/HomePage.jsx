import { useState } from 'react';
import { Link } from 'react-router';
import { CalendarClock, Clapperboard, Flame, Popcorn, Sparkles, Ticket, Trophy } from 'lucide-react';
import { Hero, HeroSkeleton } from '../components/movie/Hero';
import { MovieRow } from '../components/movie/MovieRow';
import { LinkButton } from '../components/ui/Button';
import { SegmentedControl } from '../components/ui/Controls';
import { ErrorState } from '../components/ui/States';
import { DEFAULT_FILTERS, discoverHref } from '../lib/discover';
import { daysUntil, formatRelative, formatShortDate } from '../lib/format';
import { GENRES, GENRE_STYLES } from '../lib/genres';
import { queries, useApi } from '../lib/queries';
import { usePreferences, useStore } from '../lib/storage';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const discoverQuery = (category, prefs) =>
  queries.discover({ ...DEFAULT_FILTERS, category }, { familyMode: prefs.familyMode, region: prefs.region });

function releaseLabel(movie) {
  const days = daysUntil(movie.release_date);
  const date = formatShortDate(movie.release_date);
  if (days === null || !date) return 'Date to be announced';
  if (days <= 0) return `Out now · ${date}`;
  if (days === 1) return 'Tomorrow';
  if (days < 7) return `In ${days} days · ${date}`;
  return date;
}

function Welcome({ error, onRetry }) {
  return (
    <section className="dark relative -mt-16 overflow-hidden bg-[#0b0b0f] pb-16 pt-32 text-fg sm:pt-40">
      <div aria-hidden="true" className="absolute -left-40 -top-40 size-[36rem] rounded-full bg-amber-500/20 blur-3xl" />
      <div aria-hidden="true" className="absolute -right-32 top-20 size-[28rem] rounded-full bg-rose-500/10 blur-3xl" />
      <div className="container-page relative">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Your Movie List</p>
        <h2 className="mt-3 max-w-3xl text-balance font-display text-5xl leading-[0.95] text-white sm:text-7xl">
          Every film you love, want to see and can&apos;t stop talking about.
        </h2>
        <div className="mt-8 flex flex-wrap gap-3">
          <LinkButton to="/discover" variant="primary" size="lg">
            <Sparkles aria-hidden="true" className="size-[18px]" /> Discover movies
          </LinkButton>
          <LinkButton to="/library" variant="glass" size="lg">
            Your library
          </LinkButton>
        </div>
        {error && error.code !== 'not_configured' && (
          <div className="mt-10 max-w-xl">
            <ErrorState compact error={error} onRetry={onRetry} />
          </div>
        )}
      </div>
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-page to-transparent" />
    </section>
  );
}

function TrendingRow({ prefs }) {
  const [period, setPeriod] = useState('week');
  // Family mode needs certification filters, which only the Discover endpoint supports.
  if (prefs.familyMode) {
    return (
      <MovieRow
        title="Trending now"
        description="Popular in the last few months, family-friendly picks"
        icon={Flame}
        query={discoverQuery('trending', prefs)}
        href={discoverHref({ category: 'trending' })}
        eager
      />
    );
  }
  return (
    <MovieRow
      title="Trending"
      icon={Flame}
      query={queries.trending(period)}
      href={discoverHref({ category: 'trending' })}
      eager
      actions={
        <SegmentedControl
          label="Trending period"
          size="sm"
          value={period}
          onChange={setPeriod}
          options={[
            { value: 'day', label: 'Today' },
            { value: 'week', label: 'This week' },
          ]}
        />
      }
    />
  );
}

function UpNextRow() {
  const watchlist = useStore((s) => s.watchlist);
  if (watchlist.length === 0) return null;
  const movies = [...watchlist].sort((a, b) => String(b.dateAdded).localeCompare(String(a.dateAdded)));
  return (
    <MovieRow
      title="Up next on your watchlist"
      icon={Popcorn}
      movies={movies.slice(0, 20)}
      href="/watchlist"
      hrefLabel={watchlist.length > 20 ? `All ${watchlist.length}` : 'Open'}
      cardSubtitle={(movie) => (movie.dateAdded ? `Added ${formatRelative(movie.dateAdded)}` : undefined)}
    />
  );
}

function BecauseYouLikedRow() {
  const favorites = useStore((s) => s.favorites);
  const watched = useStore((s) => s.watched);
  const ratings = useStore((s) => s.ratings);

  // Seed: your latest favorite, or else the latest movie you rated 8 or more.
  const latest = (list, field) => [...list].sort((a, b) => String(b[field]).localeCompare(String(a[field])))[0];
  const seed =
    latest(favorites, 'dateAdded') ??
    latest(
      watched.filter((movie) => (ratings[movie.id]?.rating ?? 0) >= 8),
      'watchedDate',
    );
  if (!seed) return null;

  const watchedIds = new Set(watched.map((movie) => movie.id));
  return (
    <MovieRow
      title={`Because you liked ${seed.title}`}
      icon={Sparkles}
      query={queries.recommendations(seed.id)}
      select={(movies) => movies.filter((movie) => !watchedIds.has(movie.id) && movie.id !== seed.id)}
      href={`/movie/${seed.id}`}
      hrefLabel="About this movie"
    />
  );
}

function GenreGrid() {
  return (
    <section aria-labelledby="genres-heading" className="container-page">
      <h2 id="genres-heading" className="mb-4 flex items-center gap-2.5 text-xl font-semibold tracking-tight sm:text-2xl">
        <Clapperboard aria-hidden="true" className="size-5 text-accent" /> Browse by genre
      </h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
        {GENRES.filter((genre) => genre.id !== 10770).map((genre, index) => {
          const style = GENRE_STYLES[genre.id];
          return (
            <li key={genre.id}>
              <Link
                to={discoverHref({ genres: [genre.id], sort: 'popularity.desc' })}
                className="genre-tile relative flex h-20 items-end overflow-hidden rounded-2xl bg-neutral-900 p-3.5 ring-1 ring-inset ring-white/10 sm:h-24"
                style={{ '--g-from': style.from, '--g-to': style.to, '--glow-delay': `${-((index * 1.7) % 12)}s` }}
              >
                <img
                  src={style.image}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  width="640"
                  height="320"
                  className="genre-tile__photo absolute inset-0 -z-10 size-full object-cover"
                />
                <span aria-hidden="true" className="genre-tile__glow -z-10" />
                <span aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-black/75 via-black/25 to-transparent" />
                <span aria-hidden="true" className="genre-tile__sheen" />
                <span className="relative text-[15px] font-semibold text-white drop-shadow-md">{genre.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function HomePage() {
  useDocumentTitle(null);
  const prefs = usePreferences();
  const trending = useApi(discoverQuery('trending', prefs));
  const featured = (trending.data?.results ?? []).filter((movie) => movie.backdrop_path && movie.overview).slice(0, 6);
  const trendingIds = new Set((trending.data?.results ?? []).map((movie) => movie.id));

  let hero;
  if (trending.isError) hero = <Welcome error={trending.error} onRetry={trending.refetch} />;
  else if (trending.isLoading) hero = <HeroSkeleton />;
  else if (featured.length) hero = <Hero movies={featured} eyebrow="Trending" />;
  else hero = <Welcome />;

  return (
    <>
      <h1 className="sr-only">YML · Your Movie List</h1>
      {hero}
      <div className="relative flex flex-col gap-12 pt-4 sm:gap-14">
        <UpNextRow />
        <TrendingRow prefs={prefs} />
        <BecauseYouLikedRow />
        <MovieRow
          title="Popular right now"
          icon={Sparkles}
          query={discoverQuery('popular', prefs)}
          // Skip what the trending row already shows.
          select={(data) => (data?.results ?? []).filter((movie) => !trendingIds.has(movie.id))}
          href={discoverHref({ category: 'popular' })}
        />
        <MovieRow
          title="In theaters"
          icon={Ticket}
          description="Now playing in cinemas near you"
          query={discoverQuery('now_playing', prefs)}
          href={discoverHref({ category: 'now_playing' })}
        />
        <MovieRow
          title="Coming soon"
          icon={CalendarClock}
          query={discoverQuery('upcoming', prefs)}
          select={(data) =>
            [...(data?.results ?? [])].sort((a, b) => String(a.release_date).localeCompare(String(b.release_date)))
          }
          href={discoverHref({ category: 'upcoming' })}
          cardSubtitle={releaseLabel}
        />
        <MovieRow
          title="All-time greats"
          icon={Trophy}
          query={discoverQuery('top_rated', prefs)}
          href={discoverHref({ category: 'top_rated' })}
        />
        <GenreGrid />
      </div>
    </>
  );
}
