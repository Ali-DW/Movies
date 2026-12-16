import { cn } from '../../lib/cn';

export function Skeleton({ className }) {
  return <div aria-hidden="true" className={cn('skeleton rounded-lg', className)} />;
}

export function PosterSkeleton({ className }) {
  return (
    <div className={cn('flex flex-col gap-2.5', className)} aria-hidden="true">
      <Skeleton className="aspect-[2/3] w-full rounded-xl" />
      <Skeleton className="h-3.5 w-4/5" />
      <Skeleton className="h-3 w-2/5" />
    </div>
  );
}

export function GridSkeleton({ count = 12, className }) {
  return (
    <div role="status" aria-label="Loading movies" className={cn('grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-x-4 gap-y-7 sm:grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] sm:gap-x-5', className)}>
      {Array.from({ length: count }, (_, i) => (
        <PosterSkeleton key={i} />
      ))}
    </div>
  );
}

export function ListSkeleton({ count = 6 }) {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex gap-4 rounded-2xl bg-surface p-3 ring-1 ring-line">
          <Skeleton className="aspect-[2/3] w-16 shrink-0 rounded-lg sm:w-20" />
          <div className="flex flex-1 flex-col gap-2 py-1">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-1/4" />
            <Skeleton className="h-3 w-5/6" />
          </div>
        </div>
      ))}
    </div>
  );
}
