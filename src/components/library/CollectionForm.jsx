import { useId, useState } from 'react';
import { LIMITS } from '../../lib/validate';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';

function FormBody({ initial, submitLabel, onSubmit, onCancel }) {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [error, setError] = useState('');
  const nameId = useId();
  const descriptionId = useId();
  const errorId = useId();

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        try {
          onSubmit({ name, description });
        } catch (submitError) {
          setError(submitError.message);
        }
      }}
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor={nameId} className="text-sm font-medium text-fg">
          Name
        </label>
        <input
          id={nameId}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setError('');
          }}
          maxLength={LIMITS.collectionName}
          required
          autoFocus
          data-autofocus
          placeholder="e.g. Rainy Sunday comfort films"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className="h-11 rounded-xl bg-surface-2 px-3.5 text-sm text-fg ring-1 ring-inset ring-line placeholder:text-fg-subtle focus:outline-none focus:ring-2 focus:ring-accent"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between">
          <label htmlFor={descriptionId} className="text-sm font-medium text-fg">
            Description <span className="font-normal text-fg-subtle">(optional)</span>
          </label>
          <span className="text-xs tabular-nums text-fg-subtle" aria-hidden="true">
            {description.length}/{LIMITS.collectionDescription}
          </span>
        </div>
        <textarea
          id={descriptionId}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={LIMITS.collectionDescription}
          rows={3}
          placeholder="What ties these movies together?"
          className="resize-none rounded-xl bg-surface-2 px-3.5 py-2.5 text-sm text-fg ring-1 ring-inset ring-line placeholder:text-fg-subtle focus:outline-none focus:ring-2 focus:ring-accent"
        />
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2 pt-1">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={name.trim().length < 2}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

/** Create / edit dialog for one of the user's collections. */
export function CollectionFormDialog({ open, onClose, initial, title, submitLabel, onSubmit }) {
  return (
    <Dialog open={open} onClose={onClose} title={title} size="md">
      <FormBody initial={initial} submitLabel={submitLabel} onSubmit={onSubmit} onCancel={onClose} />
    </Dialog>
  );
}
