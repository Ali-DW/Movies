import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/cn';
import { usePrefersReducedMotion } from '../../hooks/useMediaQuery';

function useScrollEdges(ref, contentKey) {
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const update = () => {
      const start = element.scrollLeft <= 8;
      const end = element.scrollLeft + element.clientWidth >= element.scrollWidth - 8;
      setEdges((previous) => (previous.start === start && previous.end === end ? previous : { start, end }));
    };
    element.addEventListener('scroll', update, { passive: true });
    // ResizeObserver reports once right away, which sets the initial state.
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(element);
    if (element.firstElementChild) observer?.observe(element.firstElementChild);
    return () => {
      element.removeEventListener('scroll', update);
      observer?.disconnect();
    };
  }, [ref, contentKey]);

  return edges;
}

const arrowClass =
  'grid size-9 place-items-center rounded-full bg-surface-2 text-fg ring-1 ring-line transition-all hover:bg-surface-3 disabled:pointer-events-none disabled:opacity-35';

/**
 * A titled section whose content scrolls horizontally with snap points.
 * `bleed` rows span the full viewport width while staying aligned with the page grid.
 */
export function Rail({
  title,
  description,
  icon: Icon,
  href,
  hrefLabel = 'See all',
  actions,
  children,
  contentKey,
  bleed = true,
  size = 'lg',
  className,
  sectionRef,
  status,
}) {
  const scrollerRef = useRef(null);
  const headingId = useId();
  const reducedMotion = usePrefersReducedMotion();
  const edges = useScrollEdges(scrollerRef, contentKey);

  const scrollBy = (direction) => {
    const element = scrollerRef.current;
    if (!element) return;
    element.scrollBy({ left: direction * element.clientWidth * 0.85, behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  return (
    <section ref={sectionRef} aria-labelledby={headingId} className={cn('relative', className)}>
      <div className={cn('mb-4 flex items-end justify-between gap-4', bleed && 'container-page')}>
        <div className="min-w-0">
          <h2
            id={headingId}
            className={cn(
              'flex items-center gap-2.5 font-semibold tracking-tight text-fg',
              size === 'lg' ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl',
            )}
          >
            {Icon && <Icon aria-hidden="true" className="size-5 shrink-0 text-accent" />}
            <span className="min-w-0 text-balance [overflow-wrap:anywhere]">{title}</span>
          </h2>
          {description && <p className="mt-1 line-clamp-2 text-sm text-fg-muted sm:line-clamp-1">{description}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {actions}
          {href && (
            <Link
              to={href}
              className="group/see inline-flex h-9 items-center gap-1 rounded-full px-3 text-sm font-medium text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
            >
              {hrefLabel}
              <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover/see:translate-x-0.5" />
            </Link>
          )}
          {!(edges.start && edges.end) && (
            <div className="hidden items-center gap-1.5 pointer-fine:md:flex">
              <button type="button" onClick={() => scrollBy(-1)} disabled={edges.start} aria-label={`Scroll ${title} back`} className={arrowClass}>
                <ChevronLeft aria-hidden="true" className="size-5" />
              </button>
              <button type="button" onClick={() => scrollBy(1)} disabled={edges.end} aria-label={`Scroll ${title} forward`} className={arrowClass}>
                <ChevronRight aria-hidden="true" className="size-5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {status ? (
        <div className={cn(bleed && 'container-page')}>{status}</div>
      ) : (
        <div
          ref={scrollerRef}
          className={cn(
            'scrollbar-none flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain pb-3 pt-1',
            bleed ? 'row-gutter' : '-mx-1 scroll-px-1 px-1',
          )}
        >
          {children}
        </div>
      )}
    </section>
  );
}

/** Item wrapper for Rail children. */
export const railListClass = 'flex gap-3 sm:gap-4';
