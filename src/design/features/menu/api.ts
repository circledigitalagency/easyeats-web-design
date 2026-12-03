import { defineFeatureApi } from '../../integration/featureApi';
import { live } from '../../integration/live/menu';
import { menuNeeds } from '../../integration/needs';
import { mockMenuApi } from './mockMenuApi';
import type { MenuApi } from './menuApi';

/** Live where the backend has the call, sample data where it does not. See src/design/integration. */
export const menuApi: MenuApi = defineFeatureApi('menu', 'Menu', mockMenuApi, menuNeeds, live);
