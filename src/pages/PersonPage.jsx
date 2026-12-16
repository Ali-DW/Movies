import { useId, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ExternalLink, Star, UserRound } from 'lucide-react';
import { MovieRow } from '../components/movie/MovieRow';
import { PersonAvatar } from '../components/movie/PersonCard';
import { LinkButton } from '../components/ui/Button';
import { SegmentedControl } from '../components/ui/Controls';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorState } from '../components/ui/States';
import { cn } from '../lib/cn';
import { ageFrom, formatDate, safeExternalUrl, yearOf } from '../lib/format';
import { queries, useApi } from '../lib/queries';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

function Biography({ text }) {
  const [expanded, setExpanded] = useState(false);
  const contentId = useId();
  const paragraphs = text
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  const long = text.length > 600;
  const collapsed = long && !expanded;
  return (
    <div>
      <div
        id={contentId}
        className={cn(
          'flex flex-col gap-3 text-[15px] leading-relaxed text-fg-muted',
          // Height clamp rather than line-clamp: line-clamp does not apply to a flex column of paragraphs.
          collapsed && 'max-h-[6lh] overflow-hidden [mask-image:linear-gradient(to_bottom,#000_55%,transparent)]',
        )}
      >
        {paragraphs.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>
      {long && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          aria-controls={contentId}
          className="mt-2 text-sm font-semibold text-accent-text hover:underline"
        >
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </div>
  );
}

function buildFilmography(person) {
  const groups = new Map();
  const add = (department, credit, role) => {
    if (!groups.has(department)) groups.set(department, new Map());
    const items = groups.get(department);
    const existing = items.get(credit.id);
    if (existing) {
      if (role && !existing.roles.includes(role)) existing.roles.push(role);
    } else {
      items.set(credit.id, { ...credit, roles: role ? [role] : [] });
    }
  };
  for (const credit of person.cast) add('Acting', credit, credit.character);
  for (const credit of person.crew) add(credit.department || 'Crew', credit, credit.job);

  return [...groups.entries()]
    .map(([department, items]) => [
      department,
      [...items.values()].sort((a, b) => String(b.release_date || '9999').localeCompare(String(a.release_date || '9999'))),
    ])
    .sort((a, b) => {
      // The person's main department first, then by size.
      if (a[0] === person.known_for_department) return -1;
      if (b[0] === person.known_for_department) return 1;
      return b[1].length - a[1].length;
    });
}

function Filmography({ person }) {
  const departments = buildFilmography(person);
  const [chosen, setChosen] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const department = departments.find(([name]) => name === chosen) ?? departments[0];
  if (!department) return null;
  const [name, allCredits] = department;
  const credits = showAll ? allCredits : allCredits.slice(0, 40);

  return (
    <section aria-labelledby="filmography-heading">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 id="filmography-heading" className="text-xl font-semibold tracking-tight text-fg sm:text-2xl">
          Filmography
        </h2>
        {departments.length > 1 && (
          <SegmentedControl
            label="Department"
            size="sm"
            value={name}
            onChange={(value) => {
              setChosen(value);
              setShowAll(false);
            }}
            options={departments.slice(0, 5).map(([label, items]) => ({ value: label, label: `${label} · ${items.length}` }))}
            className="max-w-full overflow-x-auto scrollbar-none"
          />
        )}
      </div>
      <ol className="divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
        {credits.map((credit) => (
          <li key={credit.id}>
            <Link to={`/movie/${credit.id}`} className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-surface-2">
              <span className="w-12 shrink-0 text-sm tabular-nums text-fg-subtle">{yearOf(credit.release_date) ?? '—'}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-fg">{credit.title}</span>
                {credit.roles.length > 0 && (
                  <span className="block truncate text-xs text-fg-muted">
                    {name === 'Acting' ? 'as ' : ''}
                    {credit.roles.join(', ')}
                  </span>
                )}
              </span>
              {credit.vote_average > 0 && credit.vote_count >= 10 && (
                <span className="inline-flex shrink-0 items-center gap-1 text-xs tabular-nums text-fg-muted">
                  <Star aria-hidden="true" className="size-3 fill-accent text-accent" />
                  {credit.vote_average.toFixed(1)}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ol>
      {allCredits.length > credits.length && (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => setShowAll(true)}
            className="h-10 rounded-xl px-4 text-sm font-medium text-fg-muted ring-1 ring-inset ring-line-strong transition-colors hover:bg-surface-2 hover:text-fg"
          >
            Show all {allCredits.length} credits
          </button>
        </div>
      )}
    </section>
  );
}

function Facts({ person }) {
  const age = ageFrom(person.birthday, person.deathday);
  const facts = [
    ['Known for', person.known_for_department],
    ['Born', person.birthday ? `${formatDate(person.birthday)}${!person.deathday && age !== null ? ` (age ${age})` : ''}` : null],
    ['Place of birth', person.place_of_birth],
    ['Died', person.deathday ? `${formatDate(person.deathday)}${age !== null ? ` (aged ${age})` : ''}` : null],
    ['Credits', `${person.cast.length} acting · ${person.crew.length} crew`],
  ].filter(([, value]) => value);
  const homepage = safeExternalUrl(person.homepage);

  return (
    <div className="flex flex-col gap-5">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-1">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs font-medium text-fg-subtle">{label}</dt>
            <dd className="mt-0.5 text-sm text-fg">{value}</dd>
          </div>
        ))}
      </dl>
      <ul className="flex flex-wrap gap-2">
        {person.imdbId && (
          <li>
            <a
              href={`https://www.imdb.com/name/${person.imdbId}/`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-surface-2 px-3.5 text-[13px] font-medium text-fg ring-1 ring-inset ring-line hover:bg-surface-3"
            >
              IMDb <ExternalLink aria-hidden="true" className="size-3.5 text-fg-subtle" />
            </a>
          </li>
        )}
        <li>
          <a
            href={`https://www.themoviedb.org/person/${person.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-surface-2 px-3.5 text-[13px] font-medium text-fg ring-1 ring-inset ring-line hover:bg-surface-3"
          >
            TMDB <ExternalLink aria-hidden="true" className="size-3.5 text-fg-subtle" />
          </a>
        </li>
        {homepage && (
          <li>
            <a
              href={homepage}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-surface-2 px-3.5 text-[13px] font-medium text-fg ring-1 ring-inset ring-line hover:bg-surface-3"
            >
              Website <ExternalLink aria-hidden="true" className="size-3.5 text-fg-subtle" />
            </a>
          </li>
        )}
      </ul>
    </div>
  );
}

function PersonSkeleton() {
  return (
    <div className="container-page grid gap-8 pt-10 md:grid-cols-[16rem_1fr] lg:gap-12">
      <Skeleton className="mx-auto aspect-[2/3] w-48 rounded-2xl md:w-full" />
      <div className="flex flex-col gap-4">
        <Skeleton className="h-14 w-2/3 rounded-xl" />
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    </div>
  );
}

export default function PersonPage() {
  const { id } = useParams();
  const personId = Number(id);
  const valid = Number.isInteger(personId) && personId > 0;
  const result = useApi(valid ? queries.person(personId) : null);
  const person = result.data;
  useDocumentTitle(person?.name ?? 'Person');

  if (!valid || result.error?.code === 'not_found') {
    return (
      <div className="pt-16">
        <EmptyState
          icon={UserRound}
          tone="muted"
          title="Person not found"
          description="This profile doesn’t exist or isn’t available."
          action={<LinkButton to="/" variant="primary">Back home</LinkButton>}
        />
      </div>
    );
  }
  if (result.isError) {
    return (
      <div className="pt-16">
        <ErrorState error={result.error} onRetry={result.refetch} title="Couldn’t load this profile" />
      </div>
    );
  }
  if (!person) return <PersonSkeleton />;

  return (
    <article key={person.id} className="flex flex-col gap-14 pb-8">
      <div className="container-page grid gap-8 pt-10 md:grid-cols-[16rem_1fr] lg:grid-cols-[18rem_1fr] lg:gap-14">
        <div className="flex flex-col gap-6">
          <PersonAvatar
            person={person}
            sizes="(min-width: 768px) 288px, 192px"
            className="mx-auto aspect-[2/3] w-48 rounded-2xl shadow-xl md:w-full"
          />
          <div className="hidden md:block">
            <Facts person={person} />
          </div>
        </div>
        <div className="min-w-0 animate-fade-up">
          <p className="text-sm font-medium text-accent-text">{person.known_for_department}</p>
          <h1 className="mt-1 text-balance font-display text-5xl leading-none tracking-tight text-fg sm:text-6xl">{person.name}</h1>
          <div className="mt-6 md:hidden">
            <Facts person={person} />
          </div>
          <div className="mt-6">
            {person.biography ? (
              <Biography text={person.biography} />
            ) : (
              <p className="text-[15px] text-fg-muted">No biography available yet.</p>
            )}
          </div>
          {person.knownFor.length > 0 && (
            <div className="mt-10">
              <MovieRow title="Known for" size="md" bleed={false} movies={person.knownFor} />
            </div>
          )}
        </div>
      </div>
      <div className="container-page">
        <Filmography person={person} />
      </div>
    </article>
  );
}
