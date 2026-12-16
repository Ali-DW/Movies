import { useState } from 'react';
import { useNavigate } from 'react-router';
import { FolderHeart, Plus } from 'lucide-react';
import { CollectionCard } from '../../components/library/CollectionCard';
import { CollectionFormDialog } from '../../components/library/CollectionForm';
import { Button } from '../../components/ui/Button';
import { useFeedback } from '../../components/ui/feedbackContext';
import { EmptyState } from '../../components/ui/States';
import { pluralize } from '../../lib/format';
import { createCollection, useCollections } from '../../lib/storage';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

export default function CollectionsPage() {
  useDocumentTitle('Collections');
  const collections = useCollections();
  const navigate = useNavigate();
  const { toast } = useFeedback();
  const [creating, setCreating] = useState(false);
  const sorted = [...collections].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  const movieCount = collections.reduce((sum, collection) => sum + collection.movies.length, 0);

  const create = ({ name, description }) => {
    const collection = createCollection(name, description);
    setCreating(false);
    toast({ title: 'Collection created', description: collection.name, tone: 'success' });
    navigate(`/collections/${collection.id}`);
  };

  return (
    <div>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl leading-none tracking-tight text-fg sm:text-6xl">Collections</h1>
          {collections.length > 0 && (
            <p className="mt-2 text-[15px] text-fg-muted">
              {pluralize(collections.length, 'collection')} · {pluralize(movieCount, 'movie')}
            </p>
          )}
        </div>
        {collections.length > 0 && (
          <Button variant="primary" onClick={() => setCreating(true)}>
            <Plus aria-hidden="true" className="size-4" /> New collection
          </Button>
        )}
      </header>

      {collections.length === 0 ? (
        <EmptyState
          icon={FolderHeart}
          tone="coll"
          title="Curate your own collections"
          description="Group movies any way you like: a marathon plan, comfort films, the best of a director, movies to show a friend."
          action={
            <Button variant="primary" onClick={() => setCreating(true)}>
              <Plus aria-hidden="true" className="size-4" /> Create a collection
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {sorted.map((collection, index) => (
            <li key={collection.id} className="animate-fade-up" style={{ animationDelay: `${Math.min(index, 10) * 40}ms` }}>
              <CollectionCard collection={collection} />
            </li>
          ))}
        </ul>
      )}

      <CollectionFormDialog
        open={creating}
        onClose={() => setCreating(false)}
        title="New collection"
        submitLabel="Create collection"
        onSubmit={create}
      />
    </div>
  );
}
