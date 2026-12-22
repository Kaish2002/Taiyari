/** Browser side of guest sessions. The session itself is an httpOnly cookie; this is only a marker for the page. */

const MARKER = 'taiyari_guest_name';

const storage = () => (typeof window === 'undefined' ? null : window.localStorage);

export const guestName = () => storage()?.getItem(MARKER) || null;
export const isGuest = () => guestName() !== null;
export const forgetGuest = () => storage()?.removeItem(MARKER);

async function post(path: string, body: unknown) {
  const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (data?.error === 'NO_GUEST') forgetGuest();
  if (!data?.success) throw new Error(data?.error || 'Could not connect. Check your internet and try again.');
  return data;
}

export async function startGuest(name: string, email: string) {
  const data = await post('/api/guest/start', { name, email });
  storage()?.setItem(MARKER, data.name);
}

export async function guestCall(action: string, args: Record<string, unknown>): Promise<any> {
  return (await post('/api/guest/attempt', { action, args })).data;
}

export async function getSharedResult(shareKey: string): Promise<any> {
  return (await post('/api/guest/attempt', { share_key: shareKey })).data;
}

let claiming: Promise<boolean> | null = null;

/** After signing in: moves the guest's results to the account. Safe to call from several places. */
export function claimGuest(): Promise<boolean> {
  claiming ??= post('/api/guest/claim', {})
    .then(({ moved }) => {
      forgetGuest();
      return Boolean(moved);
    })
    .finally(() => {
      claiming = null;
    });
  return claiming;
}
