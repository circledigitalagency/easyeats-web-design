import { USE_MOCKS } from '../../lib/config';
import type { CasesApi } from './casesApi';
import { mockCasesApi } from './mockCasesApi';

const notYet = () => {
  throw new Error('HTTP casesApi not implemented yet');
};

export const casesApi: CasesApi = USE_MOCKS ? mockCasesApi : { list: notYet, get: notYet, create: notYet, reply: notYet, confirmResolved: notYet };
