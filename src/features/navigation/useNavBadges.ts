import { useEffect, useState } from 'react';
import { navApi, type NavBadges } from './navApi';

export function useNavBadges(storeId: string): NavBadges {
  const [badges, setBadges] = useState<NavBadges>({});
  useEffect(() => {
    let live = true;
    navApi.badges(storeId).then((b) => live && setBadges(b)).catch(() => live && setBadges({}));
    return () => {
      live = false;
    };
  }, [storeId]);
  return badges;
}
