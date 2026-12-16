import { useState } from 'react';
import { Link } from 'react-router';
import { Users } from 'lucide-react';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Rail, railListClass } from '../ui/Rail';
import { PersonAvatar, PersonCard } from '../movie/PersonCard';

function groupCrew(crew) {
  const departments = new Map();
  for (const member of crew) {
    const department = member.department || 'Other';
    if (!departments.has(department)) departments.set(department, new Map());
    const people = departments.get(department);
    // One row per person, listing every job they did in this department.
    const existing = people.get(member.id);
    if (existing) existing.jobs.push(member.job);
    else people.set(member.id, { ...member, jobs: [member.job] });
  }
  const order = ['Directing', 'Writing', 'Production', 'Sound', 'Camera', 'Editing', 'Art', 'Costume & Make-Up', 'Visual Effects', 'Crew', 'Lighting'];
  return [...departments.entries()]
    .map(([department, people]) => [department, [...people.values()]])
    .sort(([a], [b]) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99));
}

function PersonRow({ person, detail }) {
  return (
    <li>
      <Link to={`/person/${person.id}`} className="flex items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-surface-2">
        <PersonAvatar person={person} sizes="48px" className="size-12 shrink-0 rounded-full" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium text-fg">{person.name}</span>
          {detail && <span className="block truncate text-xs text-fg-muted">{detail}</span>}
        </span>
      </Link>
    </li>
  );
}

function FullCredits({ cast, crew }) {
  const [tab, setTab] = useState(cast.length ? 'cast' : 'crew');
  const departments = groupCrew(crew);
  return (
    <div>
      <div role="tablist" aria-label="Credits" className="mb-4 inline-flex rounded-xl bg-surface-2 p-1 ring-1 ring-inset ring-line">
        {[
          ['cast', `Cast · ${cast.length}`],
          ['crew', `Crew · ${crew.length}`],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={
              tab === value
                ? 'h-8 rounded-lg bg-surface px-3 text-[13px] font-medium text-fg shadow-sm ring-1 ring-line'
                : 'h-8 rounded-lg px-3 text-[13px] font-medium text-fg-muted hover:text-fg'
            }
          >
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" aria-label={tab === 'cast' ? 'Cast' : 'Crew'}>
        {tab === 'cast' ? (
          <ul className="grid gap-1 sm:grid-cols-2">
            {cast.map((person) => (
              <PersonRow key={person.credit_id || person.id} person={person} detail={person.character} />
            ))}
          </ul>
        ) : (
          <div className="flex flex-col gap-6">
            {departments.map(([department, people]) => (
              <section key={department}>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-fg-subtle">{department}</h3>
                <ul className="grid gap-1 sm:grid-cols-2">
                  {people.map((person) => (
                    <PersonRow key={person.id} person={person} detail={person.jobs.join(', ')} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function CreditsSection({ movie }) {
  const [open, setOpen] = useState(false);
  const cast = movie.cast || [];
  const crew = movie.crew || [];
  if (!cast.length && !crew.length) return null;
  const top = cast.slice(0, 15);

  return (
    <>
      {top.length > 0 ? (
        <Rail
          title="Cast"
          bleed={false}
          size="md"
          contentKey={top.length}
          actions={
            <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
              <Users aria-hidden="true" className="size-4" /> Full cast &amp; crew
            </Button>
          }
        >
          <ul className={railListClass}>
            {top.map((person) => (
              <li key={person.credit_id || person.id} className="w-28 shrink-0 snap-start sm:w-32">
                <PersonCard person={person} role={person.character} />
              </li>
            ))}
          </ul>
        </Rail>
      ) : (
        <Button variant="secondary" onClick={() => setOpen(true)} className="self-start">
          <Users aria-hidden="true" className="size-4" /> Crew
        </Button>
      )}
      <Dialog open={open} onClose={() => setOpen(false)} title={`${movie.title}: cast & crew`} size="lg">
        <FullCredits cast={cast} crew={crew} />
      </Dialog>
    </>
  );
}
