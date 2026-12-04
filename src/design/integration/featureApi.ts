/**
 * How a feature gets its data, and how the "API needed" overlay knows what is still missing.
 *
 * Every feature has a mock (sample data) and, once the backend has the endpoint, a live method in
 * src/design/integration/live/<feature>.ts. defineFeatureApi() uses the live method when there is one
 * and the mock otherwise, and remembers which is which. The <ApiNeeded> overlay lists the methods that
 * are still on the mock. When the last one is replaced the overlay disappears on its own. Nothing else
 * needs to change.
 */

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiNeed {
  method: HttpMethod;
  /** The path the backend should serve. */
  path: string;
  /** What it is for, in plain words. */
  purpose: string;
  /** Their backend already has something close to this. The live method only has to call it and map the result. */
  existing?: string;
  /** The method is connected, but their backend has to change before it fully works (a new field, a longer value, a new status code). Listed in the overlay until the change is made and this line is removed. */
  change?: string;
}

export type Needs<T> = { [K in keyof T]: ApiNeed };

export interface FeatureEntry {
  feature: string;
  /** Shown in the overlay. */
  label: string;
  needs: Record<string, ApiNeed>;
  /** Methods that run against the real backend. */
  live: ReadonlySet<string>;
}

const registry = new Map<string, FeatureEntry>();

export function defineFeatureApi<T extends object>(feature: string, label: string, mock: T, needs: Needs<T>, live: Partial<T> = {}): T {
  const out = { ...mock } as Record<string, unknown>;
  const liveKeys = new Set<string>();
  for (const key of Object.keys(mock)) {
    const impl = (live as Record<string, unknown>)[key];
    if (typeof impl === 'function') {
      // The demo build has no backend to call, so it keeps the sample data. The overlay still tells the truth about what is connected.
      if (import.meta.env.VITE_DEMO !== 'true') out[key] = impl;
      liveKeys.add(key);
    }
  }
  registry.set(feature, { feature, label, needs: needs as Record<string, ApiNeed>, live: liveKeys });
  return out as T;
}

export interface MissingApi {
  key: string;
  need: ApiNeed;
}

/** The methods of a feature that still run on sample data. Pass `only` for a part of a feature. */
export function missingApis(feature: string, only?: readonly string[]): MissingApi[] {
  const entry = registry.get(feature);
  if (!entry) return [];
  return Object.entries(entry.needs)
    .filter(([key]) => !entry.live.has(key) && (!only || only.includes(key)))
    .map(([key, need]) => ({ key, need }));
}

/** Connected methods that still need a change on their backend. */
export function backendChanges(feature: string, only?: readonly string[]): MissingApi[] {
  const entry = registry.get(feature);
  if (!entry) return [];
  return Object.entries(entry.needs)
    .filter(([key, need]) => entry.live.has(key) && !!need.change && (!only || only.includes(key)))
    .map(([key, need]) => ({ key, need }));
}

export const featureLabel = (feature: string): string => registry.get(feature)?.label ?? feature;

/** Every feature and how much of it is connected. Used by the status list and tests. */
export function apiStatus(): { feature: string; label: string; total: number; live: number }[] {
  return [...registry.values()].map((e) => ({ feature: e.feature, label: e.label, total: Object.keys(e.needs).length, live: e.live.size }));
}

/** Set VITE_HIDE_API_NEEDED=true to hide every overlay, for example in a demo. */
export const overlaysHidden = (): boolean => import.meta.env.VITE_HIDE_API_NEEDED === 'true';

/** True when this one method runs against the real backend. */
export const isLive = (feature: string, key: string): boolean => registry.get(feature)?.live.has(key) ?? false;
