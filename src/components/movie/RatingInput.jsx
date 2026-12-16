import { useRef, useState } from 'react';
import { Star } from 'lucide-react';
import { cn } from '../../lib/cn';
import { RATING_LABELS } from '../../lib/ratings';

function StarCell({ fill, size }) {
  return (
    <span className="relative inline-block shrink-0" style={{ width: size, height: size }}>
      <Star className="absolute inset-0 size-full text-fg-subtle/50" strokeWidth={1.5} />
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
        <Star className="fill-accent text-accent" strokeWidth={1.5} style={{ width: size, height: size }} />
      </span>
    </span>
  );
}

/**
 * Five stars with half-star precision, mapped to the app's 1–10 scale.
 * Exposed as an ARIA slider: arrow keys change the value, Delete clears it.
 */
export function RatingInput({ value, onChange, size = 36, className, showLabel = true, autoFocus = false }) {
  const [hover, setHover] = useState(null);
  const ref = useRef(null);
  const display = hover ?? value ?? 0;

  const valueAt = (clientX) => {
    const rect = ref.current.getBoundingClientRect();
    const ratio = (clientX - rect.left) / rect.width;
    return Math.min(10, Math.max(1, Math.ceil(ratio * 10)));
  };

  const onKeyDown = (event) => {
    const current = value ?? 0;
    let next;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next = Math.min(10, current + 1);
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = Math.max(1, current - 1);
    else if (event.key === 'Home') next = 1;
    else if (event.key === 'End') next = 10;
    else if (/^[1-9]$/.test(event.key)) next = Number(event.key);
    else if (event.key === '0') next = 10;
    else if ((event.key === 'Delete' || event.key === 'Backspace') && value) {
      event.preventDefault();
      onChange(null);
      return;
    }
    if (next !== undefined) {
      event.preventDefault();
      if (next !== value) onChange(next);
    }
  };

  return (
    <div className={cn('flex flex-col items-center gap-2', className)}>
      <div
        ref={ref}
        role="slider"
        tabIndex={0}
        data-autofocus={autoFocus || undefined}
        aria-label="Your rating"
        aria-valuemin={1}
        aria-valuemax={10}
        aria-valuenow={value ?? undefined}
        aria-valuetext={value ? `${value} out of 10, ${RATING_LABELS[value]}` : 'Not rated'}
        onPointerMove={(event) => setHover(valueAt(event.clientX))}
        onPointerLeave={() => setHover(null)}
        onClick={(event) => onChange(valueAt(event.clientX))}
        onKeyDown={onKeyDown}
        className="flex touch-none select-none items-center gap-1 rounded-xl p-1 focus-visible:outline-offset-4"
      >
        {[0, 1, 2, 3, 4].map((index) => (
          <StarCell key={index} size={size} fill={Math.min(2, Math.max(0, display - index * 2)) / 2} />
        ))}
      </div>
      {showLabel && (
        <p className="h-5 text-sm tabular-nums text-fg-muted" aria-hidden="true">
          {display ? (
            <>
              <span className="font-semibold text-fg">{display}/10</span> · {RATING_LABELS[display]}
            </>
          ) : (
            'Tap a star to rate'
          )}
        </p>
      )}
    </div>
  );
}
