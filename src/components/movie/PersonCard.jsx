import { Link } from 'react-router';
import { cn } from '../../lib/cn';
import { profileSrcSet, tmdbImage } from '../../lib/images';
import { prefetch, queries } from '../../lib/queries';
import { Img } from '../ui/Img';

function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export function PersonAvatar({ person, className, sizes = '128px' }) {
  return (
    <div className={cn('overflow-hidden bg-surface-2 ring-1 ring-line', className)}>
      <Img
        key={person.profile_path}
        src={tmdbImage(person.profile_path, 'w185')}
        srcSet={profileSrcSet(person.profile_path)}
        sizes={sizes}
        className="size-full object-cover"
        fallback={
          <div className="grid size-full place-items-center bg-gradient-to-br from-surface-2 to-surface-3 font-display text-2xl text-fg-muted">
            {initials(person.name)}
          </div>
        }
      />
    </div>
  );
}

/** Portrait card linking to a person's page (cast, crew, search results). */
export function PersonCard({ person, role, className }) {
  return (
    <Link
      to={`/person/${person.id}`}
      onPointerEnter={() => prefetch(queries.person(person.id))}
      className={cn('group/person block rounded-xl focus-visible:outline-offset-4', className)}
    >
      <PersonAvatar
        person={person}
        className="aspect-[2/3] rounded-xl transition-transform duration-300 pointer-fine:group-hover/person:-translate-y-1"
      />
      <p className="mt-2 line-clamp-1 text-sm font-medium text-fg transition-colors group-hover/person:text-accent-text">
        {person.name}
      </p>
      {role && <p className="line-clamp-2 text-xs leading-snug text-fg-muted">{role}</p>}
    </Link>
  );
}
