import { ReactNode, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { API_BASE_URL } from '@/services/api';

const apiOrigin = API_BASE_URL.replace(/\/$/, '').replace(/\/api$/, '');

/**
 * Listens for backend data-change SSE events and notifies active loaders in-place
 * without unmounting the React tree or flashing the page.
 */
export default function RealtimeBoundary({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const refreshTimer = useRef<number | undefined>();

  useEffect(() => {
    const stream = new EventSource(`${apiOrigin}/api/realtime`);
    const handleChange = (event: MessageEvent) => {
      window.clearTimeout(refreshTimer.current);
      refreshTimer.current = window.setTimeout(() => {
        let detail: unknown = undefined;
        try {
          detail = event.data ? JSON.parse(event.data) : undefined;
        } catch {
          detail = undefined;
        }
        void queryClient.invalidateQueries();
        window.dispatchEvent(new CustomEvent('app:data-change', { detail }));
      }, 400);
    };
    stream.addEventListener('data-change', handleChange as EventListener);
    return () => {
      window.clearTimeout(refreshTimer.current);
      stream.removeEventListener('data-change', handleChange as EventListener);
      stream.close();
    };
  }, [queryClient]);

  return <>{children}</>;
}
