import { USE_MOCKS } from '../../lib/config';
import type { AuthApi } from './authApi';
import { mockAuthApi } from './mockAuthApi';

/** The one place that decides which implementation the app uses. */
export const authApi: AuthApi = USE_MOCKS
  ? mockAuthApi
  : (() => {
      throw new Error('HTTP auth API not implemented yet. Set VITE_USE_MOCKS=true or add src/features/auth/httpAuthApi.ts.');
    })();
