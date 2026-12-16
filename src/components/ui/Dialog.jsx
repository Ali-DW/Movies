import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn';

const SIZES = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-lg',
  lg: 'sm:max-w-2xl',
  xl: 'sm:max-w-4xl',
  video: 'sm:max-w-5xl',
};

/**
 * Accessible modal built on the native <dialog> element: focus is trapped,
 * Escape closes it, the page behind is inert and focus returns to the
 * trigger on close. On small screens it becomes a bottom sheet.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  sheet = true,
  hideTitle = false,
  bare = false,
  padded = true,
  className,
  bodyClassName,
}) {
  const ref = useRef(null);
  const pointerDownOnBackdrop = useRef(false);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // showModal() focuses the first focusable element (the close button); prefer a marked target.
      dialog.querySelector('[data-autofocus]')?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Portalled to <body> so dialogs opened from dark-scoped sections (hero, movie header) use the page theme.
  return createPortal(
    <dialog
      ref={ref}
      aria-labelledby={title ? titleId : undefined}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        onClose?.();
      }}
      onPointerDown={(event) => {
        pointerDownOnBackdrop.current = event.target === ref.current;
      }}
      onClick={(event) => {
        if (event.target === ref.current && pointerDownOnBackdrop.current) onClose?.();
      }}
      className={cn(
        'm-auto max-h-[min(88dvh,56rem)] w-[calc(100%-2rem)] max-w-[calc(100%-2rem)] overflow-hidden p-0 text-fg',
        !bare && 'rounded-2xl bg-surface shadow-2xl shadow-black/40 ring-1 ring-line',
        'open:animate-scale-in',
        sheet &&
          !bare &&
          'max-sm:mb-0 max-sm:max-h-[92dvh] max-sm:w-full max-sm:max-w-full max-sm:rounded-b-none max-sm:open:animate-sheet-up',
        bare && 'bg-transparent',
        SIZES[size],
        className,
      )}
    >
      {open && (
        <div className={cn('flex max-h-[inherit] flex-col', sheet && 'max-sm:pb-[env(safe-area-inset-bottom)]')}>
          {sheet && !bare && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-line-strong sm:hidden"
            />
          )}
          {!bare && (title || onClose) && (
            <header
              className={cn(
                'flex items-start gap-4 px-5 pt-5 sm:px-6',
                hideTitle ? 'absolute right-0 top-0 z-10' : 'pb-1',
              )}
            >
              <div className={cn('min-w-0 flex-1', hideTitle && 'sr-only')}>
                {title && (
                  <h2 id={titleId} className="text-lg font-semibold tracking-tight text-fg">
                    {title}
                  </h2>
                )}
                {description && (
                  <p id={descriptionId} className="mt-1 text-sm text-fg-muted">
                    {description}
                  </p>
                )}
              </div>
              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="-mr-2 -mt-1 grid size-9 shrink-0 place-items-center rounded-full text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
                >
                  <X className="size-5" aria-hidden="true" />
                </button>
              )}
            </header>
          )}
          {children != null && children !== false ? (
            <div className={cn(!bare && 'overflow-y-auto', !bare && padded && 'px-5 py-4 sm:px-6', bodyClassName)}>{children}</div>
          ) : (
            <div className="h-3" />
          )}
          {footer && (
            <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-4 sm:px-6">
              {footer}
            </footer>
          )}
        </div>
      )}
    </dialog>,
    document.body,
  );
}
