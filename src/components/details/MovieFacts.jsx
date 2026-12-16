import { Link } from 'react-router';
import { ExternalLink, Hash } from 'lucide-react';
import { cn } from '../../lib/cn';
import { discoverHref } from '../../lib/discover';
import { formatCompactMoney, formatDate, formatMoney, formatRuntime, languageName, safeExternalUrl } from '../../lib/format';

function Fact({ label, children }) {
  if (children === null || children === undefined || children === false || children === '') return null;
  return (
    <div className="flex flex-col gap-0.5 py-2.5 first:pt-0">
      <dt className="text-xs font-medium text-fg-subtle">{label}</dt>
      <dd className="text-sm text-fg">{children}</dd>
    </div>
  );
}

const linkClass =
  'inline-flex h-9 items-center gap-1.5 rounded-full bg-surface-2 px-3.5 text-[13px] font-medium text-fg ring-1 ring-inset ring-line transition-colors hover:bg-surface-3';

export function MovieFacts({ movie }) {
  const profit = movie.budget > 0 && movie.revenue > 0 ? movie.revenue - movie.budget : null;
  const homepage = safeExternalUrl(movie.homepage);
  const companies = (movie.production_companies || []).slice(0, 4).map((company) => company.name).filter(Boolean);
  const countries = (movie.production_countries || []).map((country) => country.name).filter(Boolean);
  const languages = (movie.spoken_languages || []).map((language) => language.english_name || language.name).filter(Boolean);

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="facts-heading" className="rounded-2xl bg-surface p-5 ring-1 ring-line">
        <h2 id="facts-heading" className="mb-3 text-base font-semibold text-fg">
          Details
        </h2>
        <dl className="flex flex-col divide-y divide-line">
          <Fact label="Status">{movie.status}</Fact>
          <Fact label="Release date">{formatDate(movie.release_date)}</Fact>
          <Fact label="Runtime">{formatRuntime(movie.runtime)}</Fact>
          <Fact label="Original language">{languageName(movie.original_language)}</Fact>
          {movie.original_title && movie.original_title !== movie.title && (
            <Fact label="Original title">{movie.original_title}</Fact>
          )}
          <Fact label="Budget">{movie.budget > 0 ? formatMoney(movie.budget) : null}</Fact>
          <Fact label="Box office">{movie.revenue > 0 ? formatMoney(movie.revenue) : null}</Fact>
          {profit !== null && (
            <Fact label={profit >= 0 ? 'Profit' : 'Loss'}>
              <span className={cn('font-medium', profit >= 0 ? 'text-seen' : 'text-danger')}>
                {profit >= 0 ? '+' : '−'}
                {formatCompactMoney(Math.abs(profit))}
              </span>
              <span className="text-fg-muted"> · {(movie.revenue / movie.budget).toFixed(1)}× budget</span>
            </Fact>
          )}
          <Fact label="Production">{companies.join(', ')}</Fact>
          <Fact label={countries.length > 1 ? 'Countries' : 'Country'}>{countries.join(', ')}</Fact>
          <Fact label="Spoken languages">{languages.join(', ')}</Fact>
        </dl>
      </section>

      {movie.keywordList?.length > 0 && (
        <section aria-labelledby="keywords-heading">
          <h2 id="keywords-heading" className="mb-3 text-base font-semibold text-fg">
            Keywords
          </h2>
          <ul className="flex flex-wrap gap-1.5">
            {movie.keywordList.map((keyword) => (
              <li key={keyword.id}>
                <Link
                  to={discoverHref({ keyword: keyword.id, keywordName: keyword.name, sort: 'popularity.desc' })}
                  className="inline-flex h-7 items-center gap-1 rounded-full bg-surface-2 px-2.5 text-xs text-fg-muted ring-1 ring-inset ring-line transition-colors hover:text-fg"
                >
                  <Hash aria-hidden="true" className="size-3 text-fg-subtle" />
                  {keyword.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="links-heading">
        <h2 id="links-heading" className="sr-only">
          External links
        </h2>
        <ul className="flex flex-wrap gap-2">
          {movie.imdbId && (
            <li>
              <a href={`https://www.imdb.com/title/${movie.imdbId}/`} target="_blank" rel="noopener noreferrer" className={linkClass}>
                IMDb <ExternalLink aria-hidden="true" className="size-3.5 text-fg-subtle" />
              </a>
            </li>
          )}
          <li>
            <a href={`https://www.themoviedb.org/movie/${movie.id}`} target="_blank" rel="noopener noreferrer" className={linkClass}>
              TMDB <ExternalLink aria-hidden="true" className="size-3.5 text-fg-subtle" />
            </a>
          </li>
          {homepage && (
            <li>
              <a href={homepage} target="_blank" rel="noopener noreferrer" className={linkClass}>
                Official site <ExternalLink aria-hidden="true" className="size-3.5 text-fg-subtle" />
              </a>
            </li>
          )}
        </ul>
      </section>
    </div>
  );
}
