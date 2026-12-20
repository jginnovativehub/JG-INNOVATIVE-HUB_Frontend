import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

const FOCUS_REFETCH_COOLDOWN_MS = 10000;

/**
 * Custom hook that calls a fetch function:
 * 1. On initial mount
 * 2. Every time the route path changes (navigating away and back)
 * 3. When the browser tab regains focus (throttled to avoid rapid-switch bursts)
 * 4. When backend emits an in-place data-change notification
 * 5. Optionally on a polling interval
 */
export function useFreshData(
  fetchFn: () => void | Promise<void>,
  options: {
    /** Extra dependencies that should trigger a re-fetch */
    deps?: unknown[];
    /** Re-fetch when tab regains focus. Default: true */
    refetchOnFocus?: boolean;
    /** Polling interval in ms. 0 = no polling. Default: 0 */
    pollingInterval?: number;
  } = {}
) {
  const { deps = [], refetchOnFocus = true, pollingInterval = 0 } = options;
  const location = useLocation();
  const fetchRef = useRef(fetchFn);
  const lastFetchedAtRef = useRef(0);
  fetchRef.current = fetchFn;

  const runFetch = () => {
    lastFetchedAtRef.current = Date.now();
    return fetchRef.current();
  };

  // Re-fetch on mount + route change + dependency change
  useEffect(() => {
    runFetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, ...deps]);

  // Re-fetch when browser tab regains focus or backend emits a data change
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!refetchOnFocus || document.visibilityState !== 'visible') return;
      if (Date.now() - lastFetchedAtRef.current < FOCUS_REFETCH_COOLDOWN_MS) return;
      runFetch();
    };
    const handleDataChange = () => {
      runFetch();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('app:data-change', handleDataChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('app:data-change', handleDataChange);
    };
  }, [refetchOnFocus]);

  // Optional polling
  useEffect(() => {
    if (!pollingInterval || pollingInterval <= 0) return;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') runFetch();
    }, pollingInterval);
    return () => clearInterval(id);
  }, [pollingInterval]);
}
