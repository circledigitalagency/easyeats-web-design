import { USE_MOCKS } from '../../lib/config';
import type { SettingsApi } from './settingsApi';
import { mockSettingsApi } from './mockSettingsApi';

const notYet = () => {
  throw new Error('HTTP settingsApi not implemented yet');
};

export const settingsApi: SettingsApi = USE_MOCKS
  ? mockSettingsApi
  : { updateName: notYet, requestEmailChange: notYet, cancelEmailChange: notYet, pendingEmail: notYet, verifyPassword: notYet, requestPhoneChange: notYet, securityInfo: notYet, requestPasswordChange: notYet, confirmPhoneChange: notYet, getStore: notYet, setStoreLanguage: notYet, changePassword: notYet, listSessions: notYet, signOutOthers: notYet };
