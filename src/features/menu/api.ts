import { USE_MOCKS } from '../../lib/config';
import type { MenuApi } from './menuApi';
import { mockMenuApi } from './mockMenuApi';

const notYet = () => {
  throw new Error('HTTP menuApi not implemented yet');
};

export const menuApi: MenuApi = USE_MOCKS
  ? mockMenuApi
  : { load: notYet, saveItem: notYet, deleteItem: notYet, uploadItemImage: notYet, setAvailable: notYet, saveGroup: notYet, addCategory: notYet, uploadCatalog: notYet, deleteCatalog: notYet, importCsv: notYet };
