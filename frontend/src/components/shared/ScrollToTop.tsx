import { useEffect, useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

export function scrollAdminToTop(behavior: ScrollBehavior = 'instant') {
  const adminMain = document.getElementById('admin-main-scroll');
  if (adminMain) {
    adminMain.scrollTop = 0;
    adminMain.scrollTo({ top: 0, left: 0, behavior });
  } else {
    window.scrollTo({ top: 0, left: 0, behavior });
  }
}

function forceScrollTop() {
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
}

export function ScrollToTop() {
  const { pathname, search, hash, key } = useLocation();

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  useLayoutEffect(() => {
    if (hash) {
      const targetId = hash.slice(1);
      let cancelled = false;
      const stopOnUserInput = () => {
        cancelled = true;
      };
      window.addEventListener('wheel', stopOnUserInput, { passive: true, once: true });
      window.addEventListener('touchstart', stopOnUserInput, { passive: true, once: true });

      const scrollToTarget = () => {
        if (cancelled) return;
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      };

      // Re-align after async homepage sections (products/reviews/FAQs) finish expanding
      const timers = [40, 250, 700].map((delay) => window.setTimeout(scrollToTarget, delay));
      return () => {
        cancelled = true;
        timers.forEach((t) => window.clearTimeout(t));
        window.removeEventListener('wheel', stopOnUserInput);
        window.removeEventListener('touchstart', stopOnUserInput);
      };
    }

    const activeTag = document.activeElement?.tagName;
    const isTypingInFilter = activeTag === 'INPUT' || activeTag === 'SELECT' || activeTag === 'TEXTAREA';
    if (!isTypingInFilter) {
      forceScrollTop();
    }
    return undefined;
  }, [pathname, search, hash, key]);

  // Always reset scroll immediately when pathname itself changes, even if an input had focus
  useLayoutEffect(() => {
    if (!hash) {
      forceScrollTop();
    }
  }, [pathname, hash]);

  return null;
}
