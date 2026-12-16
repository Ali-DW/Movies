import { useId, useState } from 'react';
import { Check, FolderPlus, Plus } from 'lucide-react';
import { cn } from '../../lib/cn';
import { pluralize } from '../../lib/format';
import { addMovieToCollection, createCollection, removeMovieFromCollection, useCollections } from '../../lib/storage';
import { Button } from '../ui/Button';
import { useFeedback } from '../ui/feedbackContext';

/** Checklist of the user's collections for one movie, with inline "new collection". */
export function CollectionPicker({ movie }) {
  const collections = useCollections();
  const [creating, setCreating] = useState(collections.length === 0);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const inputId = useId();
  const { toast } = useFeedback();

  const toggle = (collection, included) => {
    try {
      if (included) removeMovieFromCollection(collection.id, movie.id);
      else addMovieToCollection(collection.id, movie);
    } catch (toggleError) {
      toast({ title: toggleError.message, tone: 'error' });
    }
  };

  const onCreate = (event) => {
    event.preventDefault();
    try {
      const collection = createCollection(name);
      addMovieToCollection(collection.id, movie);
      setName('');
      setError('');
      setCreating(false);
    } catch (createError) {
      setError(createError.message);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {collections.length > 0 && (
        <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto" aria-label="Your collections">
          {collections.map((collection) => {
            const included = collection.movies.some((item) => item.id === movie.id);
            return (
              <li key={collection.id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={included}
                  onClick={() => toggle(collection, included)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
                    included ? 'bg-coll/10 ring-1 ring-inset ring-coll/30' : 'hover:bg-surface-2',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'grid size-5 shrink-0 place-items-center rounded-md ring-1 ring-inset transition-colors',
                      included ? 'bg-coll text-white ring-coll' : 'ring-line-strong',
                    )}
                  >
                    {included && <Check className="size-3.5" strokeWidth={3} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-fg">{collection.name}</span>
                    <span className="block text-xs text-fg-muted">{pluralize(collection.movies.length, 'movie')}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {creating ? (
        <form onSubmit={onCreate} className="flex flex-col gap-2 rounded-xl bg-surface-2 p-3 ring-1 ring-inset ring-line">
          <label htmlFor={inputId} className="text-xs font-medium text-fg-muted">
            New collection
          </label>
          <div className="flex gap-2">
            <input
              id={inputId}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError('');
              }}
              maxLength={50}
              placeholder="e.g. Weekend classics"
              autoFocus
              aria-invalid={Boolean(error)}
              className="h-10 min-w-0 flex-1 rounded-lg bg-surface px-3 text-sm text-fg ring-1 ring-inset ring-line placeholder:text-fg-subtle"
            />
            <Button type="submit" variant="primary" disabled={name.trim().length < 2}>
              <Plus aria-hidden="true" className="size-4" /> Create
            </Button>
          </div>
          {error && (
            <p role="alert" className="text-xs text-danger">
              {error}
            </p>
          )}
        </form>
      ) : (
        <Button variant="ghost" className="justify-start" onClick={() => setCreating(true)}>
          <FolderPlus aria-hidden="true" className="size-4" /> New collection
        </Button>
      )}
    </div>
  );
}
