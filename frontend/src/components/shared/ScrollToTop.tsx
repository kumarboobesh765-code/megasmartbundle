import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export function scrollAdminToTop(behavior: ScrollBehavior = 'smooth') {
  const adminMain = document.getElementById('admin-main-scroll');
  if (adminMain) {
    adminMain.scrollTo({ top: 0, left: 0, behavior });
  } else {
    window.scrollTo({ top: 0, left: 0, behavior });
  }
}

export function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const targetId = hash.slice(1);
      const timer = window.setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
      return () => window.clearTimeout(timer);
    }

    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    return undefined;
  }, [pathname, hash]);

  return null;
}
