import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

/**
 * A tiny query cache (think "mini React Query"):
 *  - results are cached by key and shared between components
 *  - concurrent requests for the same key are de-duplicated
 *  - stale results are shown instantly and refreshed in the background
 *  - UI reads by key, so out-of-order responses can never show stale data
 */

const DEFAULT_STALE_MS = 5 * 60 * 1000;
const MAX_ENTRIES = 400;

const cache = new Map();
const inflight = new Map();
const listeners = new Map();

const IDLE = Object.freeze({ status: 'idle', data: undefined, error: null, updatedAt: 0 });

export function queryKey(...parts) {
  return JSON.stringify(parts);
}

function emit(key) {
  listeners.get(key)?.forEach((listener) => listener());
}

function setEntry(key, entry) {
  cache.delete(key);
  cache.set(key, entry);
  if (cache.size > MAX_ENTRIES) {
    for (const candidate of cache.keys()) {
      if (cache.size <= MAX_ENTRIES) break;
      if (!listeners.get(candidate)?.size && !inflight.has(candidate)) cache.delete(candidate);
    }
  }
  emit(key);
}

function isFresh(entry, staleTime) {
  return entry?.status === 'success' && Date.now() - entry.updatedAt < staleTime;
}

export function fetchQuery(key, fetcher, { force = false, staleTime = DEFAULT_STALE_MS } = {}) {
  const previous = cache.get(key);
  if (!force && isFresh(previous, staleTime)) return Promise.resolve(previous.data);
  if (inflight.has(key)) return inflight.get(key);

  setEntry(key, { status: 'loading', data: previous?.data, error: null, updatedAt: previous?.updatedAt ?? 0 });

  const promise = Promise.resolve()
    .then(fetcher)
    .then(
      (data) => {
        inflight.delete(key);
        setEntry(key, { status: 'success', data, error: null, updatedAt: Date.now() });
        return data;
      },
      (error) => {
        inflight.delete(key);
        setEntry(key, { status: 'error', data: previous?.data, error, updatedAt: previous?.updatedAt ?? 0 });
        throw error;
      },
    );

  inflight.set(key, promise);
  return promise;
}

/** Warms the cache (e.g. on hover) without surfacing errors. */
export function prefetchQuery(key, fetcher, options) {
  fetchQuery(key, fetcher, options).catch(() => {});
}

export function peekQuery(key) {
  return cache.get(key)?.data;
}

function subscribe(key, listener) {
  let set = listeners.get(key);
  if (!set) {
    set = new Set();
    listeners.set(key, set);
  }
  set.add(listener);
  return () => {
    set.delete(listener);
    if (!set.size) listeners.delete(key);
  };
}

const noopUnsubscribe = () => {};

/**
 * @param {string|null} key     cache key (null disables the query)
 * @param {() => Promise<any>} fetcher
 * @param {{ enabled?: boolean, staleTime?: number, keepPrevious?: boolean }} [options]
 *   keepPrevious keeps showing the last results while a new key loads (pagination, filters).
 */
export function useQuery(key, fetcher, { enabled = true, staleTime = DEFAULT_STALE_MS, keepPrevious = false } = {}) {
  const activeKey = enabled && key ? key : null;

  const entry = useSyncExternalStore(
    useCallback((listener) => (activeKey ? subscribe(activeKey, listener) : noopUnsubscribe), [activeKey]),
    () => (activeKey && cache.get(activeKey)) || IDLE,
    () => IDLE,
  );

  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const attemptedKey = useRef(null);
  useEffect(() => {
    if (!activeKey) return;
    const current = cache.get(activeKey);
    if (isFresh(current, staleTime) || current?.status === 'loading') return;
    // Don't hammer a failing endpoint: retry errors only on remount or refetch().
    if (current?.status === 'error' && attemptedKey.current === activeKey) return;
    attemptedKey.current = activeKey;
    fetchQuery(activeKey, () => fetcherRef.current(), { staleTime }).catch(() => {});
  }, [activeKey, staleTime, entry.status]);

  const refetch = useCallback(() => {
    if (activeKey) fetchQuery(activeKey, () => fetcherRef.current(), { force: true }).catch(() => {});
  }, [activeKey]);

  // Remember the last data we showed so pagination/filter changes don't flash a skeleton.
  const [previousData, setPreviousData] = useState(entry.data);
  if (keepPrevious && entry.data !== undefined && entry.data !== previousData) {
    setPreviousData(entry.data);
  }

  const hasOwnData = entry.data !== undefined;
  const data = hasOwnData ? entry.data : keepPrevious ? previousData : undefined;
  const pending = Boolean(activeKey) && (entry.status === 'loading' || entry.status === 'idle');

  return {
    data,
    error: entry.status === 'error' ? entry.error : null,
    isLoading: data === undefined && pending,
    isFetching: pending,
    isError: entry.status === 'error' && !hasOwnData,
    isPlaceholder: !hasOwnData && data !== undefined,
    refetch,
  };
}

/** Test helper. */
export function clearQueryCache() {
  cache.clear();
  inflight.clear();
}
