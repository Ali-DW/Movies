import { Film, Star } from 'lucide-react';
import { cn } from '../../lib/cn';

export function PosterFallback({ title, className }) {
  return (
    <div
      className={cn(
        'flex size-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-surface-2 to-surface-3 p-4 text-center',
        className,
      )}
    >
      <Film aria-hidden="true" className="size-7 text-fg-subtle" />
      <span className="line-clamp-3 font-display text-lg leading-tight text-fg-muted">{title}</span>
    </div>
  );
}

export function RatingPill({ value, className }) {
  if (!(value > 0)) return null;
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex items-center gap-1 rounded-md bg-black/65 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-white ring-1 ring-white/10 backdrop-blur-sm',
        className,
      )}
    >
      <Star className="size-3 fill-amber-400 text-amber-400" />
      {value.toFixed(1)}
    </span>
  );
}
