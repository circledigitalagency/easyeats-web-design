/**
 * Data source switch. Mock services are used until the backend exists.
 * Each feature has an `api.ts` that exports one object; swap its implementation
 * for an HTTP one and nothing else changes.
 */
export const USE_MOCKS = import.meta.env.VITE_USE_MOCKS !== 'false';
export const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '/api';
