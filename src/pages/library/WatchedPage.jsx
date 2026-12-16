import { useId } from 'react';
import { CalendarDays, Eye, Star } from 'lucide-react';
import { LibraryListPage } from '../../components/library/LibraryListPage';
import { MovieGrid } from '../../components/movie/MovieGrid';
import { LinkButton } from '../../components/ui/Button';
import { useFeedback } from '../../components/ui/feedbackContext';
import { formatDuration, formatMonthYear, formatShortDate, pluralize } from '../../lib/format';
import { setWatchedDate, useRatings, useWatched } from '../../lib/storage';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

/** ISO timestamp → YYYY-MM-DD in local time (for <input type="date">). */
function toLocalDateInput(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function WatchedDateField({ movie }) {
  const id = useId();
  const { toast } = useFeedback();
  const today = toLocalDateInput(new Date().toISOString());
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-fg-muted">
      <label htmlFor={id} className="inline-flex items-center gap-1.5 text-xs">
        <CalendarDays aria-hidden="true" className="size-3.5" /> Watched on
      </label>
      <input
        id={id}
        type="date"
        value={toLocalDateInput(movie.watchedDate)}
        min="1990-01-01"
        max={today}
        onChange={(event) => {
          if (!event.target.value) return;
          // Local noon avoids the date shifting a day in time zones behind UTC.
          const undo = setWatchedDate(movie.id, `${event.target.value}T12:00:00`);
          if (undo) toast({ title: 'Watched date updated', description: movie.title, action: { label: 'Undo', onClick: undo } });
        }}
        className="h-8 rounded-lg bg-surface-2 px-2 text-xs text-fg ring-1 ring-inset ring-line"
      />
    </div>
  );
}

export default function WatchedPage() {
  useDocumentTitle('Watched');
  const watched = useWatched();
  const ratings = useRatings();
  const minutes = watched.reduce((sum, movie) => sum + (movie.runtime || 0), 0);
  const ratedCount = watched.filter((movie) => ratings[movie.id]).length;

  const subtitle = (movie) => {
    const rating = ratings[movie.id]?.rating;
    const date = formatShortDate(movie.watchedDate);
    return [date, rating ? `★ ${rating}` : null].filter(Boolean).join(' · ') || undefined;
  };

  // Default order: a diary grouped by the month you watched them. Sparse posters grids
  // read better ungrouped, so the grid only groups when months hold a few movies each.
  const renderSections = (movies, view) => {
    const groups = [];
    for (const movie of movies) {
      const label = formatMonthYear(movie.watchedDate) ?? 'Unknown date';
      const last = groups[groups.length - 1];
      if (last?.label === label) last.movies.push(movie);
      else groups.push({ label, movies: [movie] });
    }
    if (view === 'grid' && movies.length / groups.length < 3) {
      return <MovieGrid movies={movies} view={view} cardSubtitle={subtitle} />;
    }
    return (
      <div className="flex flex-col gap-10">
        {groups.map((group) => (
          <section key={group.label} aria-label={group.label}>
            <h2 className="mb-4 flex items-baseline gap-3 text-lg font-semibold tracking-tight text-fg">
              {group.label}
              <span className="text-sm font-normal text-fg-muted">{pluralize(group.movies.length, 'movie')}</span>
            </h2>
            <MovieGrid
              movies={group.movies}
              view={view}
              cardSubtitle={subtitle}
              renderExtra={(movie) => <WatchedDateField movie={movie} />}
              className={view === 'list' ? 'max-w-5xl' : undefined}
            />
          </section>
        ))}
      </div>
    );
  };

  const summary = [
    pluralize(watched.length, 'movie'),
    minutes > 0 ? `${formatDuration(minutes)} watched` : null,
    ratedCount ? `${ratedCount} rated` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <LibraryListPage
      title="Watched"
      summary={summary}
      items={watched}
      dateField="watchedDate"
      sorts={['added', 'oldest', 'mine', 'title', 'newest', 'score']}
      cardSubtitle={subtitle}
      renderExtra={(movie) => <WatchedDateField movie={movie} />}
      renderSections={renderSections}
      empty={{
        icon: Eye,
        tone: 'seen',
        title: 'Nothing watched yet',
        description: 'Mark movies as watched to build your diary, then rate them to get better recommendations and stats.',
        action: (
          <LinkButton to="/watchlist" variant="primary">
            <Star aria-hidden="true" className="size-4" /> Go to your watchlist
          </LinkButton>
        ),
      }}
    />
  );
}
