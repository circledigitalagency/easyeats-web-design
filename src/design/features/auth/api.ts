import { defineFeatureApi } from '../../integration/featureApi';
import { live } from '../../integration/live/auth';
import { authNeeds } from '../../integration/needs';
import type { AuthApi } from './authApi';
import { mockAuthApi } from './mockAuthApi';

export const authApi = defineFeatureApi<AuthApi>('auth', 'Sign-in and recovery', mockAuthApi, authNeeds, live);
