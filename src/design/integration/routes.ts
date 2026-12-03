/**
 * Our screens link to each other with short paths like '/orders'. In their portal every screen lives under
 * /dashboard and a few have their names (Transactions, Support). dash() turns ours into theirs.
 */
const THEIR_NAME: Record<string, string> = { orders: 'transactions', cases: 'support' };

export function dash(path: string): string {
  const [pathAndQuery, hash = ''] = path.split('#');
  const [pathname, query = ''] = pathAndQuery.split('?');
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length && THEIR_NAME[segments[0]]) segments[0] = THEIR_NAME[segments[0]];
  return `/dashboard${segments.length ? `/${segments.join('/')}` : ''}${query ? `?${query}` : ''}${hash ? `#${hash}` : ''}`;
}
