/**
 * Signed "admin 2FA verified" session marker.
 *
 * After an administrator passes the app-level TOTP challenge, an httpOnly cookie is set
 * containing an HMAC-SHA256 signed token bound to:
 *   - the admin's profiles.id (UUID), and
 *   - the current Clerk session ID,
 * with a fixed expiry. Signing out (new Clerk session) or switching accounts invalidates it.
 *
 * Uses only Web Crypto so it runs in both the Edge middleware and Node route handlers.
 */

export const ADMIN_MFA_COOKIE = 'tb_admin_mfa';
export const ADMIN_MFA_SESSION_TTL_SECONDS = 12 * 60 * 60; // 12 hours

interface MfaSessionPayload {
  p: string; // profiles.id
  s: string; // Clerk session id
  e: number; // expiry (unix seconds)
}

const encoder = new TextEncoder();

function base64UrlEncode(bytes: Uint8Array): string {
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlDecode(input: string): Uint8Array<ArrayBuffer> {
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function getHmacKey(): Promise<CryptoKey | null> {
  const secret = process.env.ADMIN_MFA_SECRET;
  if (!secret || secret.length < 32) return null;
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(`admin-mfa-session:${secret}`),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function createAdminMfaSessionToken(
  profileId: string,
  clerkSessionId: string,
  ttlSeconds: number = ADMIN_MFA_SESSION_TTL_SECONDS
): Promise<string> {
  const key = await getHmacKey();
  if (!key) throw new Error('ADMIN_MFA_SECRET is not configured (min 32 characters).');
  const payload: MfaSessionPayload = {
    p: profileId,
    s: clerkSessionId,
    e: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const body = base64UrlEncode(encoder.encode(JSON.stringify(payload)));
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(body)));
  return `${body}.${base64UrlEncode(sig)}`;
}

/**
 * Returns true only if the token is well-formed, correctly signed, unexpired,
 * and bound to exactly this profile and Clerk session. Fails closed.
 */
export async function verifyAdminMfaSessionToken(
  token: string | null | undefined,
  profileId: string | null | undefined,
  clerkSessionId: string | null | undefined
): Promise<boolean> {
  try {
    if (!token || !profileId || !clerkSessionId) return false;
    const [body, sig] = token.split('.');
    if (!body || !sig) return false;

    const key = await getHmacKey();
    if (!key) return false;

    const valid = await crypto.subtle.verify('HMAC', key, base64UrlDecode(sig), encoder.encode(body));
    if (!valid) return false;

    const payload = JSON.parse(new TextDecoder().decode(base64UrlDecode(body))) as MfaSessionPayload;
    if (payload.p !== profileId || payload.s !== clerkSessionId) return false;
    if (typeof payload.e !== 'number' || payload.e <= Math.floor(Date.now() / 1000)) return false;
    return true;
  } catch {
    return false;
  }
}

export function adminMfaCookieOptions(maxAgeSeconds: number = ADMIN_MFA_SESSION_TTL_SECONDS) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: maxAgeSeconds,
  };
}
