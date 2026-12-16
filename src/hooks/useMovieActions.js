import { useCallback } from 'react';
import { BookmarkCheck, BookmarkMinus, Eye, EyeOff, Heart, HeartOff, Star } from 'lucide-react';
import { useFeedback } from '../components/ui/feedbackContext';
import {
  addToFavorites,
  addToWatchlist,
  markAsWatched,
  rateMovie,
  removeFromFavorites,
  removeFromWatched,
  removeFromWatchlist,
  useMovieStatus,
} from '../lib/storage';

/**
 * Library actions for one movie, each with a toast that offers Undo.
 * Replaces the old window.confirm() prompts with a faster, reversible flow.
 */
export function useMovieActions(movie) {
  const { toast } = useFeedback();
  const status = useMovieStatus(movie?.id);

  const notify = useCallback(
    (undo, title, icon, tone = 'success') => {
      if (!undo) return;
      toast({ title, description: movie?.title, icon, tone, action: { label: 'Undo', onClick: undo } });
    },
    [toast, movie?.title],
  );

  const toggleWatchlist = useCallback(() => {
    if (!movie) return;
    if (status.inWatchlist) notify(removeFromWatchlist(movie.id), 'Removed from watchlist', BookmarkMinus, 'default');
    else notify(addToWatchlist(movie), 'Added to watchlist', BookmarkCheck);
  }, [movie, status.inWatchlist, notify]);

  const toggleFavorite = useCallback(() => {
    if (!movie) return;
    if (status.isFavorite) notify(removeFromFavorites(movie.id), 'Removed from favorites', HeartOff, 'default');
    else notify(addToFavorites(movie), 'Added to favorites', Heart);
  }, [movie, status.isFavorite, notify]);

  const toggleWatched = useCallback(() => {
    if (!movie) return;
    if (status.isWatched) notify(removeFromWatched(movie.id), 'Removed from watched', EyeOff, 'default');
    else notify(markAsWatched(movie), status.inWatchlist ? 'Watched — removed from your watchlist' : 'Marked as watched', Eye);
  }, [movie, status.isWatched, status.inWatchlist, notify]);

  const rate = useCallback(
    (value) => {
      if (!movie) return;
      const wasWatched = status.isWatched;
      const undo = rateMovie(movie, value);
      if (value === null) notify(undo, 'Rating removed', Star, 'default');
      else notify(undo, wasWatched ? `Rated ${value}/10` : `Rated ${value}/10 · marked as watched`, Star);
    },
    [movie, status.isWatched, notify],
  );

  return { ...status, toggleWatchlist, toggleFavorite, toggleWatched, rate };
}
