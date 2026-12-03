import { defineFeatureApi } from '../../integration/featureApi';
import { live } from '../../integration/live/settings';
import { settingsNeeds } from '../../integration/needs';
import { mockSettingsApi } from './mockSettingsApi';
import type { SettingsApi } from './settingsApi';

/** Live where the backend has the call, sample data where it does not. See src/design/integration. */
export const settingsApi: SettingsApi = defineFeatureApi('settings', 'Settings', mockSettingsApi, settingsNeeds, live);
