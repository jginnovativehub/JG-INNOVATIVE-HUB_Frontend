import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { consumeScrollAfterLogin } from '@/utils/authRedirect';

/**
 * Restores pre-login scroll position or scrolls to a hash target; otherwise scrolls to top on route changes.
 */
const ScrollToTop = () => {
  const { pathname, search, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = hash.replace(/^#/, '');
      const tryScroll = () => {
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return true;
        }
        return false;
      };
      if (!tryScroll()) {
        const timer = window.setTimeout(tryScroll, 150);
        return () => window.clearTimeout(timer);
      }
      return;
    }

    const savedY = consumeScrollAfterLogin({ pathname, search, hash });
    if (savedY !== null) {
      const timer = window.setTimeout(() => {
        window.scrollTo({ top: savedY, left: 0, behavior: 'auto' });
      }, 80);
      return () => window.clearTimeout(timer);
    }

    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname, search, hash]);

  return null;
};

export default ScrollToTop;
