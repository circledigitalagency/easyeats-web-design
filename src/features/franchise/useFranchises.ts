import { useCallback, useEffect, useState } from 'react';
import { franchiseApi } from './api';
import type { Bank, Franchise } from './types';

/** The owner's franchises. Reload after anything that changes them. */
export function useFranchises() {
  const [data, setData] = useState<Franchise[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setData(await franchiseApi.list());
      setError(null);
    } catch {
      setError('We could not load your franchises. Please try again.');
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, error, reload };
}

/** Supported banks and their branch codes. `retry` matters because the mapping can be briefly unavailable (FR-567). */
export function useBanks() {
  const [banks, setBanks] = useState<Bank[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    setFailed(false);
    franchiseApi.listBanks().then(
      (b) => live && setBanks(b),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [attempt]);

  return { banks: banks ?? [], loading: !banks && !failed, failed, retry: () => setAttempt((n) => n + 1) };
}
