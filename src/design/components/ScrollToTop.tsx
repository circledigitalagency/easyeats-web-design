import { useEffect } from 'react';
import { useInRouterContext, useLocation } from 'react-router-dom';

function Inner() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

/** Moving to another page starts at the top, as a browser does. Links to a place on a page (#section) are left alone. */
export default function ScrollToTop() {
  return useInRouterContext() ? <Inner /> : null;
}
