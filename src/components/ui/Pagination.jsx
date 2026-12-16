import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { cn } from '../../lib/cn';

function pageItems(current, total) {
  const delta = 1;
  const pages = new Set([1, total]);
  for (let page = current - delta; page <= current + delta; page += 1) {
    if (page > 1 && page < total) pages.add(page);
  }
  const sorted = [...pages].sort((a, b) => a - b);
  const items = [];
  sorted.forEach((page, index) => {
    if (index > 0 && page - sorted[index - 1] > 1) items.push(`gap-${page}`);
    items.push(page);
  });
  return items;
}

const itemClass =
  'inline-grid h-10 min-w-10 place-items-center rounded-xl px-3 text-sm font-medium transition-colors';

/** Link-based pagination: every page has a real URL (shareable, back-button friendly). */
export function Pagination({ page, totalPages, hrefFor, className }) {
  if (totalPages <= 1) return null;
  const items = pageItems(page, totalPages);
  const prevDisabled = page <= 1;
  const nextDisabled = page >= totalPages;

  return (
    <nav aria-label="Pagination" className={cn('flex items-center justify-center gap-1.5', className)}>
      {prevDisabled ? (
        <span className={cn(itemClass, 'text-fg-subtle opacity-50')} aria-hidden="true">
          <ChevronLeft className="size-4" />
        </span>
      ) : (
        <Link to={hrefFor(page - 1)} className={cn(itemClass, 'text-fg-muted hover:bg-surface-2 hover:text-fg')} aria-label="Previous page">
          <ChevronLeft aria-hidden="true" className="size-4" />
          <span className="sr-only">Previous</span>
        </Link>
      )}

      <ol className="hidden items-center gap-1.5 sm:flex">
        {items.map((item) =>
          typeof item === 'string' ? (
            <li key={item} aria-hidden="true" className="px-1 text-fg-subtle">
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                to={hrefFor(item)}
                aria-label={`Page ${item}`}
                aria-current={item === page ? 'page' : undefined}
                className={cn(
                  itemClass,
                  item === page
                    ? 'bg-accent text-accent-fg shadow-[0_4px_14px_-4px] shadow-accent/60'
                    : 'text-fg-muted hover:bg-surface-2 hover:text-fg',
                )}
              >
                {item}
              </Link>
            </li>
          ),
        )}
      </ol>

      <p className="px-3 text-sm text-fg-muted sm:hidden">
        Page <span className="font-semibold text-fg">{page}</span> of {totalPages}
      </p>

      {nextDisabled ? (
        <span className={cn(itemClass, 'text-fg-subtle opacity-50')} aria-hidden="true">
          <ChevronRight className="size-4" />
        </span>
      ) : (
        <Link to={hrefFor(page + 1)} className={cn(itemClass, 'text-fg-muted hover:bg-surface-2 hover:text-fg')} aria-label="Next page">
          <ChevronRight aria-hidden="true" className="size-4" />
          <span className="sr-only">Next</span>
        </Link>
      )}
    </nav>
  );
}
