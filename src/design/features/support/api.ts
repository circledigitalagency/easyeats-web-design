import { USE_MOCKS } from '../../lib/config';
import { mockSupportApi } from './mockSupportApi';
import type { SupportApi } from './supportApi';

export const supportApi: SupportApi = USE_MOCKS
  ? mockSupportApi
  : {
      submit() {
        throw new Error('HTTP supportApi not implemented yet');
      },
      resolve() {
        throw new Error('HTTP supportApi not implemented yet');
      },
    };
