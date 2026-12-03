import { delay } from '../../lib/delay';
import type { AuditsApi } from './auditsApi';
import type { AuditEntry } from './types';

const at = (min: number) => new Date(Date.now() - min * 60_000).toISOString();
const seed = (): AuditEntry[] =>
  [
    ['LOGIN_SUCCESS', 'AUTH', 'Signed in', 'kagiso@pizzapalace.co.za', 'USER', 5],
    ['USER_CREATED', 'USERS', 'Invited naledi@pizzapalace.co.za as Sales', 'kagiso@pizzapalace.co.za', 'USER', 42],
    ['PROMOTION_CREATED', 'PROMOTIONS', 'Created promotion Weekend Special', 'thabo@pizzapalace.co.za', 'USER', 130],
    ['PASSWORD_CHANGED', 'AUTH', 'Password changed', 'thabo@pizzapalace.co.za', 'USER', 300],
    ['JIRA_SYNC', 'SUPPORT', 'Enquiry EE-ENQ-2026-0040 sent to Jira', '', 'SYSTEM', 520],
    ['FRANCHISE_SUBMITTED', 'FRANCHISE', 'Application EE-FRN-2026-0044 submitted', 'kagiso@pizzapalace.co.za', 'USER', 900],
    ['LOGIN_FAILED', 'AUTH', 'Wrong password for lauren@pizzapalace.co.za', '', 'SYSTEM', 1200],
    ['MENU_UPDATED', 'MENU', 'Updated item Margherita', 'thabo@pizzapalace.co.za', 'USER', 1500],
    ['LOGIN_SUCCESS', 'AUTH', 'Signed in', 'lauren@pizzapalace.co.za', 'USER', 2000],
    ['ORDER_COMPLETED', 'ORDERS', 'Order WA-2041 completed', 'naledi@pizzapalace.co.za', 'USER', 2300],
    ['REVIEW_REPLIED', 'REVIEWS', 'Replied to a review', 'thabo@pizzapalace.co.za', 'USER', 2600],
    ['USER_DEACTIVATED', 'USERS', 'Switched off kevin.hart@example.com', 'kagiso@pizzapalace.co.za', 'USER', 3000],
  ].map(([eventType, eventCategory, message, actor, actorType, min], i) => ({ id: String(i + 1), eventType, eventCategory, message, actor, actorType, at: at(min as number) }) as AuditEntry);

let db = seed();
export const resetMockAudits = () => (db = seed());

export const mockAuditsApi: AuditsApi = {
  async list() {
    await delay(300);
    return db.map((e) => ({ ...e }));
  },
  async clear() {
    await delay(400);
    db = [];
  },
};
