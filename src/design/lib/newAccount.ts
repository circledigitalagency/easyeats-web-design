/**
 * Demo only: a restaurant that has just been approved and has nothing set up yet. Open any portal page with
 * ?demo=new to see every screen with no orders, menu, promotions or reviews. Off unless asked for.
 */
export const KEY = 'demo_empty';

export function newAccountDemo(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    const q = new URLSearchParams(window.location.search).get('demo');
    if (q === 'new') sessionStorage.setItem(KEY, '1');
    else if (q) sessionStorage.removeItem(KEY);
    return sessionStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}
