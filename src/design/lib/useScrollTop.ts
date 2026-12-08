import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** Moving to another page starts at the top, as a browser does. Links to a place on a page (#section) are left alone. */
export function useScrollTop(): void {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);
}
