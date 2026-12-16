import { Layers } from 'lucide-react';
import { queries } from '../../lib/queries';
import { MovieRow } from '../movie/MovieRow';

/** Other films in the same franchise (TMDB "collection"), in release order. */
export function FranchiseSection({ movie }) {
  const franchise = movie.belongs_to_collection;
  if (!franchise?.id) return null;

  return (
    <MovieRow
      title={franchise.name}
      description="In release order"
      icon={Layers}
      bleed={false}
      size="md"
      query={queries.franchise(franchise.id)}
      select={(data) => data?.parts ?? []}
      hideWhenEmpty
      cardSubtitle={(part) => (part.id === movie.id ? '● You’re viewing this' : undefined)}
    />
  );
}
