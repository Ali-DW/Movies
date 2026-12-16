import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ArrowLeft, Film, ShieldAlert, Sparkles } from 'lucide-react';
import { CreditsSection } from '../components/details/CreditsSection';
import { FranchiseSection } from '../components/details/FranchiseSection';
import { MovieFacts } from '../components/details/MovieFacts';
import { MovieHeader, MovieHeaderSkeleton } from '../components/details/MovieHeader';
import { VideosSection } from '../components/details/VideosSection';
import { WatchProviders } from '../components/details/WatchProviders';
import { MovieRow } from '../components/movie/MovieRow';
import { Button, LinkButton } from '../components/ui/Button';
import { EmptyState, ErrorState } from '../components/ui/States';
import { isFamilyFriendly } from '../lib/contentFilter';
import { yearOf } from '../lib/format';
import { backdropSrcSet, tmdbImage } from '../lib/images';
import { queries, useApi } from '../lib/queries';
import { enrichSavedMovie, setPreference, usePreferences } from '../lib/storage';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

function FamilyGate({ movie, onReveal }) {
  const navigate = useNavigate();
  return (
    <div className="dark relative -mt-16 overflow-hidden bg-[#0b0b0f] text-fg">
      {movie.backdrop_path && (
        <img
          src={tmdbImage(movie.backdrop_path, 'w780')}
          srcSet={backdropSrcSet(movie.backdrop_path)}
          sizes="100vw"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 size-full scale-110 object-cover opacity-40 blur-2xl"
        />
      )}
      <div className="absolute inset-0 bg-black/60" />
      <div className="container-page relative flex min-h-[80vh] flex-col items-center justify-center py-28 text-center">
        <div className="mb-6 grid size-16 place-items-center rounded-2xl bg-amber-400/15 text-amber-300 ring-1 ring-inset ring-amber-300/30">
          <ShieldAlert aria-hidden="true" className="size-8" />
        </div>
        <h1 className="max-w-2xl text-balance font-display text-4xl leading-tight text-white sm:text-5xl">
          {movie.title} is rated {movie.certification}
        </h1>
        <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-white/75">
          Family-friendly mode is on, so details for movies rated above PG-13 are hidden. You can view this one
          anyway, or turn the mode off to stop seeing this message.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button variant="white" size="lg" onClick={onReveal}>
            Show anyway
          </Button>
          <Button variant="glass" size="lg" onClick={() => setPreference('familyMode', false)}>
            Turn off family mode
          </Button>
          <Button variant="glass" size="lg" onClick={() => navigate(-1)}>
            <ArrowLeft aria-hidden="true" className="size-4" /> Go back
          </Button>
        </div>
      </div>
    </div>
  );
}

function MovieBody({ movie }) {
  return (
    <div className="container-page grid gap-12 pt-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-16">
      <div className="flex min-w-0 flex-col gap-12">
        <CreditsSection movie={movie} />
        <VideosSection movie={movie} />
        <FranchiseSection movie={movie} />
        <MovieRow
          title="You might also like"
          icon={Sparkles}
          size="md"
          bleed={false}
          movies={movie.recommendations?.slice(0, 20)}
          hideWhenEmpty
        />
        <MovieRow title="Similar movies" size="md" bleed={false} movies={movie.similar?.slice(0, 20)} hideWhenEmpty />
      </div>
      <aside className="flex flex-col gap-6" aria-label="More about this movie">
        <WatchProviders providers={movie.providers} title={movie.title} />
        <MovieFacts movie={movie} />
      </aside>
    </div>
  );
}

export default function MoviePage() {
  const { id } = useParams();
  const movieId = Number(id);
  const valid = Number.isInteger(movieId) && movieId > 0;
  const prefs = usePreferences();
  const result = useApi(valid ? queries.movie(movieId) : null);
  const movie = result.data;
  const [revealedId, setRevealedId] = useState(null);

  useDocumentTitle(movie ? `${movie.title}${movie.release_date ? ` (${yearOf(movie.release_date)})` : ''}` : 'Movie');

  // Movies saved from lists lack runtime and genres; fill them in for better stats.
  useEffect(() => {
    if (movie) enrichSavedMovie(movie);
  }, [movie]);

  if (!valid || result.error?.code === 'not_found') {
    return (
      <div className="pt-16">
        <EmptyState
          icon={Film}
          tone="muted"
          title="Movie not found"
          description="This movie doesn’t exist or isn’t available."
          action={<LinkButton to="/discover" variant="primary">Discover movies</LinkButton>}
        />
      </div>
    );
  }

  if (result.isError) {
    return (
      <div className="pt-16">
        <ErrorState error={result.error} onRetry={result.refetch} title="Couldn’t load this movie" />
      </div>
    );
  }

  if (!movie) return <MovieHeaderSkeleton />;

  if (prefs.familyMode && !isFamilyFriendly(movie.certification) && revealedId !== movie.id) {
    return <FamilyGate movie={movie} onReveal={() => setRevealedId(movie.id)} />;
  }

  return (
    <article key={movie.id}>
      <MovieHeader movie={movie} />
      <MovieBody movie={movie} />
    </article>
  );
}
