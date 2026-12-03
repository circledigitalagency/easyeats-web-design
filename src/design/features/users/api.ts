import { defineFeatureApi } from '../../integration/featureApi';
import { live } from '../../integration/live/users';
import { usersNeeds } from '../../integration/needs';
import { mockUsersApi } from './mockUsersApi';
import type { UsersApi } from './usersApi';

/** Live where the backend has the call, sample data where it does not. See src/design/integration. */
export const usersApi: UsersApi = defineFeatureApi('users', 'Users', mockUsersApi, usersNeeds, live);
