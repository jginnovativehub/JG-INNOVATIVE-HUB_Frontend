const AUTH_ROUTES = new Set([
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
]);

const SCROLL_RESTORE_KEY = 'ih_login_scroll_restore';

export interface RouteLocationLike {
  pathname: string;
  search?: string;
  hash?: string;
}

/**
 * Build a /login URL preserving the current page, query string, and hash fragment.
 */
export function buildLoginRedirectUrl(loc: RouteLocationLike): string {
  if (AUTH_ROUTES.has(loc.pathname)) return '/login';
  const target = `${loc.pathname}${loc.search || ''}${loc.hash || ''}`;
  if (!target || target === '/') return '/login?redirect=%2F';
  return `/login?redirect=${encodeURIComponent(target)}`;
}

/**
 * Save scroll position for the current path before leaving for /login.
 */
export function rememberScrollBeforeLogin(loc: RouteLocationLike): void {
  if (AUTH_ROUTES.has(loc.pathname)) return;
  try {
    const key = `${loc.pathname}${loc.search || ''}${loc.hash || ''}`;
    sessionStorage.setItem(SCROLL_RESTORE_KEY, JSON.stringify({ key, y: window.scrollY }));
  } catch {
    // Ignore storage errors
  }
}

export function consumeScrollAfterLogin(loc: RouteLocationLike): number | null {
  try {
    const raw = sessionStorage.getItem(SCROLL_RESTORE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { key?: string; y?: number };
    const currentKey = `${loc.pathname}${loc.search || ''}${loc.hash || ''}`;
    if (parsed?.key !== currentKey || typeof parsed.y !== 'number') return null;
    sessionStorage.removeItem(SCROLL_RESTORE_KEY);
    return parsed.y;
  } catch {
    return null;
  }
}
