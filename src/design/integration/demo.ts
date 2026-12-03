/**
 * Demo mode, for previews on Netlify where the real backend cannot be reached.
 * Build with VITE_DEMO=true. It signs in a sample user and answers API calls with sample data.
 * Pick who you are with ?demo=owner | manager | sales | admin (remembered for the tab).
 * Off by default: without VITE_DEMO nothing here runs.
 */
import api from '../../lib/api';
import { authStorage } from '../../lib/authStorage';

const ROLES: Record<string, string> = { owner: 'STOREOWNER', manager: 'STOREMANAGER', sales: 'STORESALES', admin: 'ADMINISTRATOR' };

const stores = [
  { id: 1, name: 'Braamfontein', status: 'ACTIVE' },
  { id: 2, name: 'Rosebank', status: 'ACTIVE' },
  { id: 3, name: 'Sandton City', status: 'ACTIVE' },
];

const minsAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
const orders = [
  { id: 4815, status: 'INCOMING', paidAtIso: minsAgo(2), orderTotal: 189.5, customerPhone: '+27821234567', customerNotes: 'No onions please', items: [{ itemName: 'Chicken burger', quantity: 2, specialInstructions: 'No onions' }, { itemName: 'Chips', quantity: 1 }] },
  { id: 4814, status: 'ACCEPTED', paidAtIso: minsAgo(14), orderTotal: 96, customerPhone: '+27839876543', items: [{ itemName: 'Margherita pizza', quantity: 1 }] },
  { id: 4813, status: 'READY', paidAtIso: minsAgo(25), orderTotal: 142, customerPhone: '+27711112222', items: [{ itemName: 'Wings (12)', quantity: 1 }, { itemName: 'Coke 330ml', quantity: 2 }] },
  { id: 4812, status: 'COMPLETED', paidAtIso: minsAgo(70), orderTotal: 64, customerPhone: '+27724445555', items: [{ itemName: 'Wrap', quantity: 1 }] },
  { id: 4811, status: 'DECLINED', paidAtIso: minsAgo(120), orderTotal: 80, customerPhone: '+27765556666', declineReason: 'Out of stock', items: [{ itemName: 'Ribs', quantity: 1 }] },
];

function answer(url: string): unknown {
  const path = url.replace(/^https?:\/\/[^/]+/, '').split('?')[0];
  if (path === '/api/franchises') return stores;
  if (path === '/api/users/me') return { firstName: 'Thandi', surname: 'Mokoena', email: 'demo@easyeats.example', companyName: 'EasyEats Demo' };
  if (/\/api\/transactions\/store\/[^/]+\/orders$/.test(path)) return orders;
  return {};
}

export function startDemo(): void {
  const q = new URLSearchParams(window.location.search).get('demo');
  if (q && ROLES[q]) sessionStorage.setItem('demo_role', q);
  const who = sessionStorage.getItem('demo_role') ?? 'owner';
  authStorage.set('token', 'demo-token');
  authStorage.set('role', ROLES[who]);
  authStorage.set('userId', '1');
  authStorage.set('name', 'Thandi Mokoena');
  authStorage.set('email', 'demo@easyeats.example');
  authStorage.set('firstLogin', 'false');
  api.defaults.adapter = async (config) => ({
    data: answer(String(config.url ?? '')),
    status: 200,
    statusText: 'OK',
    headers: {},
    config,
  });
  if (window.location.pathname === '/') window.history.replaceState(null, '', '/dashboard');
}

if (import.meta.env.VITE_DEMO === 'true') startDemo();
