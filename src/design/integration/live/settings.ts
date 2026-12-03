import api from '../../../lib/api';
import { SettingsError } from '../../features/settings/types';
import type { SettingsApi } from '../../features/settings/settingsApi';

/**
 * Connect Settings to the backend here. Add each method as it becomes available.
 * The methods still missing are listed on the "API needed" tag on the screen, with the endpoint for each
 * (see src/design/integration/needs.ts). Once every method is here the tag disappears.
 */
export const live: Partial<SettingsApi> = {
  /** Their endpoint answers true or false. */
  async verifyPassword(_userId, password) {
    let ok = false;
    try {
      ok = (await api.post('/api/users/verify-password', { password })).data === true;
    } catch {
      throw new SettingsError('failed');
    }
    if (!ok) throw new SettingsError('wrong_password');
  },
};
