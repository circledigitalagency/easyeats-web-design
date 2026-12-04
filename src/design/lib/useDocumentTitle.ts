import { useEffect } from 'react';

export const SITE_NAME = 'EasyEats';

/** Tab title for a portal page: the page name, then the product name. Goes back to "EasyEats" when the page closes. */
export function useDocumentTitle(page?: string) {
  useEffect(() => {
    document.title = page ? `${page} · ${SITE_NAME}` : SITE_NAME;
    return () => {
      document.title = SITE_NAME;
    };
  }, [page]);
}
