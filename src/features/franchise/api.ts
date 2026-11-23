import { USE_MOCKS } from '../../lib/config';
import type { FranchiseApi } from './franchiseApi';
import { mockFranchiseApi } from './mockFranchiseApi';

const notYet = () => {
  throw new Error('HTTP franchiseApi not implemented yet');
};

export const franchiseApi: FranchiseApi = USE_MOCKS ? mockFranchiseApi : { list: notYet, listBanks: notYet, loadWizardContext: notYet, submit: notYet, updateDetails: notYet, setImage: notYet, listDocuments: notYet, saveHours: notYet };
