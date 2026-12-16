import { Link } from 'react-router';
import { ArrowRight, Bookmark, Clock, Compass, Eye, FolderHeart, Heart, ShieldCheck, Star } from 'lucide-react';
import { BarList, ChartCard, ColumnChart, DataTable, StatTile } from '../../components/library/Charts';
import { CollectionCard } from '../../components/library/CollectionCard';
import { MovieRow } from '../../components/movie/MovieRow';
import { LinkButton } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/States';
import { discoverHref } from '../../lib/discover';
import { formatDuration, formatNumber, pluralize } from '../../lib/format';
import { RATING_LABELS } from '../../lib/ratings';
import { computeStats, estimateRuntime, useStats } from '../../lib/storage';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

const MONTH = new Intl.DateTimeFormat(undefined, { month: 'short' });
const MONTH_YEAR = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' });

function Insights({ stats }) {
  const months = stats.months.map((month) => ({
    key: month.key,
    label: MONTH.format(month.date),
    description: MONTH_YEAR.format(month.date),
    value: month.count,
  }));
  const ratings = stats.ratingDistribution.map((entry) => ({
    key: entry.rating,
    label: String(entry.rating),
    description: `Rated ${entry.rating}/10 (${RATING_LABELS[entry.rating]})`,
    value: entry.count,
  }));
  const genres = stats.topGenres.slice(0, 8).map((genre) => ({
    key: genre.id,
    label: genre.name,
    value: genre.count,
    href: discoverHref({ genres: [genre.id] }),
  }));
  // A time axis keeps empty decades, so gaps read as gaps.
  const decadeCounts = new Map(stats.decades.map((entry) => [entry.decade, entry.count]));
  const decades = [];
  if (stats.decades.length) {
    const first = stats.decades[0].decade;
    const last = stats.decades[stats.decades.length - 1].decade;
    for (let decade = first; decade <= last; decade += 10) {
      decades.push({
        key: decade,
        label: `${String(decade).slice(2)}s`,
        description: `${decade}s`,
        value: decadeCounts.get(decade) ?? 0,
      });
    }
  }
  const moviesLabel = (value) => pluralize(value, 'movie');
  const lastYear = months.reduce((sum, month) => sum + month.value, 0);
  const genreTotal = stats.topGenres.reduce((sum, genre) => sum + genre.count, 0);

  return (
    <section aria-labelledby="insights-heading">
      <h2 id="insights-heading" className="mb-4 text-xl font-semibold tracking-tight text-fg sm:text-2xl">
        Insights
      </h2>
      <div className="grid gap-5 lg:grid-cols-2">
        <ChartCard
          title="Your year in movies"
          subtitle={`${moviesLabel(lastYear)} watched in the last 12 months`}
          table={<DataTable caption="Movies watched per month" columns={['Month', 'Movies']} rows={months.map((m) => [m.description, m.value])} />}
        >
          <ColumnChart data={months} color="var(--chart-seen)" formatValue={moviesLabel} ariaLabel="Movies watched per month" labelEvery={1} />
        </ChartCard>

        <ChartCard
          title="How you rate"
          subtitle={
            stats.totalRated
              ? `${pluralize(stats.totalRated, 'rating')} · average ${stats.averageUserRating.toFixed(1)}`
              : 'Rate movies to see your distribution'
          }
          table={
            <DataTable caption="Your ratings" columns={['Rating', 'Movies']} rows={ratings.map((r) => [r.description, r.value])} />
          }
        >
          <ColumnChart data={ratings} color="var(--chart-rating)" formatValue={moviesLabel} ariaLabel="Number of movies per rating" />
        </ChartCard>

        {genres.length > 0 && (
          <ChartCard
            title="Favorite genres"
            subtitle="Across your watched and favorite movies"
            table={<DataTable caption="Movies per genre" columns={['Genre', 'Movies']} rows={genres.map((g) => [g.label, g.value])} />}
          >
            <BarList data={genres} color="var(--chart-seen)" total={genreTotal} ariaLabel="Movies per genre, most first" />
          </ChartCard>
        )}

        {decades.length > 0 && (
          <ChartCard
            title="By decade"
            subtitle="When the movies you watched were released"
            table={<DataTable caption="Watched movies by release decade" columns={['Decade', 'Movies']} rows={decades.map((d) => [d.description, d.value])} />}
          >
            <ColumnChart data={decades} color="var(--chart-seen)" formatValue={moviesLabel} ariaLabel="Watched movies by release decade" />
          </ChartCard>
        )}
      </div>
    </section>
  );
}

function GettingStarted() {
  const steps = [
    { icon: Bookmark, title: 'Save', text: 'Bookmark movies to your watchlist as you browse.' },
    { icon: Eye, title: 'Watch & rate', text: 'Mark them watched and rate them from 1 to 10.' },
    { icon: FolderHeart, title: 'Curate', text: 'Group favourites into collections you can share as a backup.' },
  ];
  return (
    <div className="flex flex-col gap-10">
      <EmptyState
        icon={Compass}
        title="Your library starts here"
        description="Everything you save, watch and rate shows up here, with stats about your taste."
        action={
          <LinkButton to="/discover" variant="primary">
            Discover movies <ArrowRight aria-hidden="true" className="size-4" />
          </LinkButton>
        }
        className="pb-4"
      />
      <ol className="mx-auto grid max-w-4xl gap-4 sm:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.title} className="rounded-2xl bg-surface p-5 ring-1 ring-line">
            <step.icon aria-hidden="true" className="size-5 text-accent" />
            <p className="mt-3 text-sm font-semibold text-fg">
              {index + 1}. {step.title}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-fg-muted">{step.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function LibraryOverviewPage() {
  useDocumentTitle('Your library');
  const slices = useStats();
  const stats = computeStats(slices);
  const { watched, ratings, collections, watchlist } = slices;
  const empty = !watched.length && !watchlist.length && !slices.favorites.length && !collections.length;

  const recentlyWatched = [...watched].sort((a, b) => String(b.watchedDate).localeCompare(String(a.watchedDate)));
  const topRated = watched
    .filter((movie) => (ratings[movie.id]?.rating ?? 0) >= 8)
    .sort((a, b) => ratings[b.id].rating - ratings[a.id].rating || String(b.watchedDate).localeCompare(String(a.watchedDate)));
  const watchlistTime = estimateRuntime(watchlist);
  const recentCollections = [...collections].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0, 3);

  return (
    <div className="flex flex-col gap-12">
      <header>
        <h1 className="font-display text-5xl leading-none tracking-tight text-fg sm:text-6xl">Your library</h1>
        <p className="mt-2 flex items-center gap-1.5 text-[15px] text-fg-muted">
          <ShieldCheck aria-hidden="true" className="size-4 text-seen" />
          Private to this browser.{' '}
          <Link to="/settings#backup" className="font-medium text-fg underline-offset-4 hover:underline">
            Back it up
          </Link>
        </p>
      </header>

      {empty ? (
        <GettingStarted />
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-6" aria-label="Library totals">
            <li>
              <StatTile label="Watched" value={formatNumber(stats.totalWatched)} icon={Eye} tone="text-seen" to="/watched" detail={`${stats.totalRated} rated`} />
            </li>
            <li>
              <StatTile
                label="Time watched"
                value={stats.watchedMinutes ? formatDuration(stats.watchedMinutes) : '—'}
                icon={Clock}
                tone="text-seen"
                detail={
                  stats.totalWatched > stats.watchedWithRuntime
                    ? `Runtime known for ${stats.watchedWithRuntime} of ${stats.totalWatched}`
                    : 'All watched movies'
                }
              />
            </li>
            <li>
              <StatTile
                label="Average rating"
                value={stats.totalRated ? stats.averageUserRating.toFixed(1) : '—'}
                icon={Star}
                tone="text-accent-text"
                detail={stats.totalRated ? RATING_LABELS[Math.round(stats.averageUserRating)] : 'No ratings yet'}
              />
            </li>
            <li>
              <StatTile
                label="Watchlist"
                value={formatNumber(stats.totalWatchlist)}
                icon={Bookmark}
                tone="text-list"
                to="/watchlist"
                detail={
                  watchlistTime.minutes
                    ? `${watchlistTime.exact ? '' : 'About '}${formatDuration(watchlistTime.minutes)} to watch`
                    : undefined
                }
              />
            </li>
            <li>
              <StatTile label="Favorites" value={formatNumber(stats.totalFavorites)} icon={Heart} tone="text-fav" to="/favorites" />
            </li>
            <li>
              <StatTile
                label="Collections"
                value={formatNumber(stats.totalCollections)}
                icon={FolderHeart}
                tone="text-coll"
                to="/collections"
                detail={stats.totalCollections ? pluralize(stats.totalMoviesInCollections, 'movie') : undefined}
              />
            </li>
          </ul>

          {recentlyWatched.length > 0 && (
            <MovieRow
              title="Recently watched"
              bleed={false}
              size="md"
              movies={recentlyWatched.slice(0, 20)}
              href="/watched"
              cardSubtitle={(movie) => (ratings[movie.id] ? `Your rating ★ ${ratings[movie.id].rating}` : undefined)}
            />
          )}
          {topRated.length > 0 && (
            <MovieRow
              title="Your highest rated"
              bleed={false}
              size="md"
              movies={topRated.slice(0, 20)}
              href="/watched?sort=mine"
              cardSubtitle={(movie) => `Your rating ★ ${ratings[movie.id].rating}`}
            />
          )}

          {(stats.totalWatched > 0 || stats.totalRated > 0) && <Insights stats={stats} />}

          {recentCollections.length > 0 && (
            <section aria-labelledby="collections-heading">
              <div className="mb-4 flex items-end justify-between">
                <h2 id="collections-heading" className="text-xl font-semibold tracking-tight text-fg sm:text-2xl">
                  Collections
                </h2>
                <Link to="/collections" className="inline-flex items-center gap-1 text-sm font-medium text-fg-muted hover:text-fg">
                  All collections <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </div>
              <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {recentCollections.map((collection) => (
                  <li key={collection.id}>
                    <CollectionCard collection={collection} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
