/**
 * Demo only: a restaurant that has just been approved and has nothing set up yet. Open any portal page with
 * ?demo=new to see every screen with no orders, menu, promotions or reviews. Off unless asked for.
 *
 * It lasts until the page is reloaded. Moving around the portal keeps it (the links drop the ?demo=new), but a
 * fresh visit or a reload without ?demo=new in the address is the normal sample data again.
 */
let on: boolean | null = null;

export function newAccountDemo(): boolean {
  if (on === null) {
    try {
      on = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('demo') === 'new';
    } catch {
      on = false;
    }
  }
  return on;
}
