/**
 * Demo mode, for previews on Netlify where the real backend cannot be reached.
 * Build with VITE_DEMO=true. API calls are answered with sample data and any sign-in works.
 * Sign in with an email containing sales, manager or admin to pick that role (anything else is the owner).
 * The sample people work too: kagiso@ is the owner, thabo@ a manager and lerato@ sales (any domain).
 * locked@, suspended@, ratelimit@ and expired@ (any domain) show the locked, suspended, too-many-attempts and must-change-password cases.
 * Or open a link with ?demo=owner | manager | sales | admin to start already signed in.
 * ?demo=new signs in as an owner whose restaurant has just been approved and has nothing set up yet (see lib/newAccount.ts).
 * Off by default: without VITE_DEMO nothing here runs.
 */
import api from '../../lib/api';
import { authStorage } from '../../lib/authStorage';
import { newAccountDemo } from '../lib/newAccount';

const ROLES: Record<string, string> = { owner: 'STOREOWNER', manager: 'STOREMANAGER', sales: 'STORESALES', admin: 'ADMINISTRATOR' };

// The ids match the sample data behind each screen. An owner sees all three stores, everyone else only the first.
const allStores = [
  { id: 'midrand', name: 'Midrand', status: 'ACTIVE' },
  { id: 'sandton', name: 'Sandton Central', status: 'ACTIVE' },
  { id: 'rosebank', name: 'Rosebank Mall', status: 'ACTIVE' },
];
const storesFor = () => (['owner', 'admin'].includes(sessionStorage.getItem('demo_role') ?? 'owner') && !newAccountDemo() ? allStores : allStores.slice(0, 1));

const minsAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
const orders = [
  { id: 4815, status: 'INCOMING', paidAtIso: minsAgo(2), orderTotal: 189.5, customerPhone: '+27821234567', customerNotes: 'No onions please', items: [{ itemName: 'Chicken burger', quantity: 2, specialInstructions: 'No onions' }, { itemName: 'Chips', quantity: 1 }] },
  { id: 4814, status: 'ACCEPTED', paidAtIso: minsAgo(14), orderTotal: 96, customerPhone: '+27839876543', items: [{ itemName: 'Margherita pizza', quantity: 1 }] },
  { id: 4813, status: 'READY', paidAtIso: minsAgo(25), orderTotal: 142, customerPhone: '+27711112222', items: [{ itemName: 'Wings (12)', quantity: 1 }, { itemName: 'Coke 330ml', quantity: 2 }] },
  { id: 4812, status: 'COMPLETED', paidAtIso: minsAgo(70), orderTotal: 64, customerPhone: '+27724445555', items: [{ itemName: 'Wrap', quantity: 1 }] },
  { id: 4811, status: 'DECLINED', paidAtIso: minsAgo(120), orderTotal: 80, customerPhone: '+27765556666', declineReason: 'Out of stock', items: [{ itemName: 'Ribs', quantity: 1 }] },
];

function answer(url: string, body?: unknown): unknown {
  const path = url.replace(/^https?:\/\/[^/]+/, '').split('?')[0];
  if (path === '/api/auth/login') {
    // Any password works. The email picks the role: sales@..., manager@..., admin@..., otherwise owner. locked@, suspended@, ratelimit@, wrong@ and expired@ show those cases.
    let id = '';
    try {
      id = String((typeof body === 'string' ? JSON.parse(body) : body as { identifier?: string })?.identifier ?? '').toLowerCase();
    } catch { /* keep owner */ }
    // These sign-ins fail the way the real backend does, so the locked, suspended and wrong-password screens can be seen.
    const refuse = (status: number, message: string): never => {
      throw Object.assign(new Error(message), { isAxiosError: true, response: { status, data: { message } } });
    };
    if (id.includes('locked')) refuse(423, 'This account is locked after too many wrong passwords.');
    if (id.includes('suspended')) refuse(403, 'This account has been suspended.');
    if (id.includes('ratelimit')) refuse(429, 'Too many attempts. Try again in a few minutes.');
    // The sample people sign in as their own role; otherwise the role is picked from a word in the email.
    const PEOPLE: Record<string, 'owner' | 'manager' | 'sales'> = { kagiso: 'owner', thabo: 'manager', lerato: 'sales' };
    const who = (PEOPLE[id.split('@')[0]] ?? (['sales', 'manager', 'admin'] as const).find((r) => id.includes(r))) ?? 'owner';
    sessionStorage.setItem('demo_role', who);
    // An expired password signs in, then has to be changed before anything else (the same screen as a first sign-in).
    const firstLogin = id.includes('expired');
    const NAMES: Record<string, string> = { kagiso: 'Kagiso Mokoena', thabo: 'Thabo Nkosi', lerato: 'Lerato Sales' };
    return { token: 'demo-token', role: ROLES[who], userId: 1, name: NAMES[id.split('@')[0]] ?? 'Thandi Mokoena', email: id || 'demo@easyeats.example', username: id, firstLogin };
  }
  if (path === '/api/franchises') return storesFor();
  if (path === '/api/users/me') return { firstName: 'Thandi', surname: 'Mokoena', email: 'demo@easyeats.example', companyName: 'EasyEats Demo' };
  if (/\/api\/transactions\/store\/[^/]+\/orders$/.test(path)) return orders;
  return {};
}

export function startDemo(): void {
  newAccountDemo(); // reads ?demo=new before anything else asks
  const q = new URLSearchParams(window.location.search).get('demo');
  if (q === 'new') sessionStorage.setItem('demo_role', 'owner');
  else if (q && ROLES[q]) sessionStorage.setItem('demo_role', q);
  const who = sessionStorage.getItem('demo_role') ?? 'owner';
  // Public pages stay public. A session is only pre-filled when the link asks for one (?demo=...) or points into the portal.
  if (q || window.location.pathname.startsWith('/dashboard')) {
    authStorage.set('token', 'demo-token');
    authStorage.set('role', ROLES[who]);
    authStorage.set('userId', '1');
    authStorage.set('name', 'Thandi Mokoena');
    authStorage.set('email', 'demo@easyeats.example');
    authStorage.set('firstLogin', 'false');
  }
  api.defaults.adapter = async (config) => ({
    data: answer(String(config.url ?? ''), config.data),
    status: 200,
    statusText: 'OK',
    headers: {},
    config,
  });
}

if (import.meta.env.VITE_DEMO === 'true') startDemo();
