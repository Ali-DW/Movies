import { Heart, Sparkles } from 'lucide-react';
import { LibraryListPage } from '../../components/library/LibraryListPage';
import { LinkButton } from '../../components/ui/Button';
import { pluralize } from '../../lib/format';
import { useFavorites, useRatings } from '../../lib/storage';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

export default function FavoritesPage() {
  useDocumentTitle('Favorites');
  const favorites = useFavorites();
  const ratings = useRatings();
  const rated = favorites.filter((movie) => ratings[movie.id]);
  const average = rated.length
    ? (rated.reduce((sum, movie) => sum + ratings[movie.id].rating, 0) / rated.length).toFixed(1)
    : null;

  return (
    <LibraryListPage
      title="Favorites"
      summary={`${pluralize(favorites.length, 'movie')} you love${average ? ` · you rate them ${average}/10 on average` : ''}`}
      items={favorites}
      dateField="dateAdded"
      sorts={['added', 'oldest', 'title', 'newest', 'release_oldest', 'score', 'mine']}
      empty={{
        icon: Heart,
        tone: 'fav',
        title: 'No favorites yet',
        description: 'Tap the heart on any movie you love. Your favorites also shape the recommendations on the home page.',
        action: (
          <LinkButton to="/discover?category=top_rated" variant="primary">
            <Sparkles aria-hidden="true" className="size-4" /> Browse top rated
          </LinkButton>
        ),
      }}
    />
  );
}
