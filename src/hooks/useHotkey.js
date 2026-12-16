import { useEffect, useRef } from 'react';

const isTypingTarget = (target) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

/**
 * Registers a global keyboard shortcut.
 * `match(event)` decides whether the event is the shortcut; typing in form fields is ignored
 * unless `allowInInputs` is set.
 */
export function useHotkey(match, handler, { allowInInputs = false, enabled = true } = {}) {
  const handlerRef = useRef(handler);
  const matchRef = useRef(match);
  useEffect(() => {
    handlerRef.current = handler;
    matchRef.current = match;
  });

  useEffect(() => {
    if (!enabled) return undefined;
    const onKeyDown = (event) => {
      if (!allowInInputs && isTypingTarget(event.target)) return;
      if (matchRef.current(event)) handlerRef.current(event);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [allowInInputs, enabled]);
}
