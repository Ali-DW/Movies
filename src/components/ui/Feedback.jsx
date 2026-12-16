import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { FeedbackContext } from './feedbackContext';

/**
 * App-wide feedback: toasts (with optional Undo action) and a promise-based
 * confirm dialog that replaces window.confirm().
 */

let nextToastId = 1;

const TONE_ICONS = {
  default: Info,
  success: CircleCheck,
  error: CircleAlert,
};

function ToastItem({ toast, onDismiss }) {
  const [paused, setPaused] = useState(false);
  const remaining = useRef(toast.duration);
  const startedAt = useRef(0);

  useEffect(() => {
    if (paused) return undefined;
    startedAt.current = Date.now();
    const timer = setTimeout(() => onDismiss(toast.id), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current -= Date.now() - startedAt.current;
    };
  }, [paused, toast.id, onDismiss]);

  const Icon = toast.icon || TONE_ICONS[toast.tone] || Info;

  return (
    <li
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="pointer-events-auto flex w-full max-w-md animate-toast-in items-center gap-3 rounded-2xl bg-neutral-900/95 py-3 pl-4 pr-2 text-sm text-white shadow-2xl shadow-black/40 ring-1 ring-white/10 backdrop-blur-md dark:bg-neutral-800/95"
    >
      <Icon
        aria-hidden="true"
        className={cn(
          'size-5 shrink-0',
          toast.tone === 'error' ? 'text-red-400' : toast.tone === 'success' ? 'text-emerald-400' : 'text-amber-300',
        )}
      />
      <div className="min-w-0 flex-1">
        <p className="font-medium leading-snug">{toast.title}</p>
        {toast.description && <p className="mt-0.5 truncate text-xs text-white/70">{toast.description}</p>}
      </div>
      {toast.action && (
        <button
          type="button"
          onClick={() => {
            toast.action.onClick();
            onDismiss(toast.id);
          }}
          className="shrink-0 rounded-lg px-3 py-1.5 text-[13px] font-semibold text-amber-300 transition-colors hover:bg-white/10"
        >
          {toast.action.label}
        </button>
      )}
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="grid size-8 shrink-0 place-items-center rounded-lg text-white/60 transition-colors hover:bg-white/10 hover:text-white"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </li>
  );
}

export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const toast = useCallback((options) => {
    const id = nextToastId++;
    setToasts((current) => [...current.slice(-2), { duration: 5000, tone: 'default', ...options, id }]);
    return id;
  }, []);

  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        setConfirmState({ confirmLabel: 'Confirm', cancelLabel: 'Cancel', tone: 'default', ...options, resolve });
      }),
    [],
  );

  const closeConfirm = (result) => {
    confirmState?.resolve(result);
    setConfirmState(null);
  };

  const value = useMemo(() => ({ toast, dismiss, confirm }), [toast, dismiss, confirm]);

  return (
    <FeedbackContext.Provider value={value}>
      {children}

      <section aria-label="Notifications" className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-[60] px-4 md:bottom-6">
        <ol role="status" aria-live="polite" className="flex flex-col items-center gap-2">
          {toasts.map((item) => (
            <ToastItem key={item.id} toast={item} onDismiss={dismiss} />
          ))}
        </ol>
      </section>

      <Dialog
        open={Boolean(confirmState)}
        onClose={() => closeConfirm(false)}
        title={confirmState?.title}
        description={confirmState?.description}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => closeConfirm(false)}>
              {confirmState?.cancelLabel}
            </Button>
            <Button
              variant={confirmState?.tone === 'danger' ? 'danger' : 'primary'}
              onClick={() => closeConfirm(true)}
              autoFocus
            >
              {confirmState?.confirmLabel}
            </Button>
          </>
        }
      >
        {confirmState?.body}
      </Dialog>
    </FeedbackContext.Provider>
  );
}
