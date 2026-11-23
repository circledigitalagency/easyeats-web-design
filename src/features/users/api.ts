import { USE_MOCKS } from '../../lib/config';
import { mockUsersApi } from './mockUsersApi';
import type { UsersApi } from './usersApi';

const notYet = () => {
  throw new Error('HTTP usersApi not implemented yet');
};

export const usersApi: UsersApi = USE_MOCKS ? mockUsersApi : { list: notYet, create: notYet, update: notYet, setActive: notYet, resendActivation: notYet };
