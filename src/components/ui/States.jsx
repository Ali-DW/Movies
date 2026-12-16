import { CircleAlert, RefreshCw } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Button } from './Button';

export function EmptyState({ icon: Icon, title, description, action, className, tone = 'accent' }) {
  return (
    <div className={cn('mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center', className)}>
      {Icon && (
        <div
          className={cn(
            'mb-5 grid size-16 place-items-center rounded-2xl ring-1 ring-inset',
            tone === 'accent' && 'bg-accent/10 text-accent-text ring-accent/20',
            tone === 'fav' && 'bg-fav/10 text-fav ring-fav/20',
            tone === 'list' && 'bg-list/10 text-list ring-list/20',
            tone === 'seen' && 'bg-seen/10 text-seen ring-seen/20',
            tone === 'coll' && 'bg-coll/10 text-coll ring-coll/20',
            tone === 'muted' && 'bg-surface-2 text-fg-muted ring-line',
          )}
        >
          <Icon aria-hidden="true" className="size-7" />
        </div>
      )}
      <h2 className="text-xl font-semibold tracking-tight text-fg">{title}</h2>
      {description && <p className="mt-2 text-[15px] leading-relaxed text-fg-muted">{description}</p>}
      {action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry, title = 'Something went wrong', className, compact = false }) {
  const message = error?.message || 'Please try again in a moment.';
  if (compact) {
    return (
      <div role="alert" className={cn('flex items-center gap-3 rounded-2xl bg-danger/10 px-4 py-3 text-sm text-fg ring-1 ring-inset ring-danger/25', className)}>
        <CircleAlert aria-hidden="true" className="size-5 shrink-0 text-danger" />
        <p className="min-w-0 flex-1">{message}</p>
        {onRetry && error?.code !== 'not_configured' && (
          <Button size="sm" variant="ghost" onClick={onRetry}>
            <RefreshCw aria-hidden="true" className="size-3.5" /> Retry
          </Button>
        )}
      </div>
    );
  }
  return (
    <div role="alert" className={cn('mx-auto flex max-w-md flex-col items-center px-4 py-16 text-center', className)}>
      <div className="mb-5 grid size-16 place-items-center rounded-2xl bg-danger/10 text-danger ring-1 ring-inset ring-danger/20">
        <CircleAlert aria-hidden="true" className="size-7" />
      </div>
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-fg-muted">{message}</p>
      {onRetry && error?.code !== 'not_configured' && (
        <Button variant="primary" className="mt-6" onClick={onRetry}>
          <RefreshCw aria-hidden="true" className="size-4" /> Try again
        </Button>
      )}
    </div>
  );
}
