import { createBrowserClient } from '@supabase/ssr';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

/**
 * Sends the active Clerk session token to Supabase (Third-Party Auth) on data and storage
 * requests, so RLS sees the signed-in user (public.current_user_profile_id()) instead of `anon`.
 *
 * Supabase Auth endpoints (/auth/v1/*) are left untouched so the legacy Supabase login and
 * MFA flows keep working. If there is no Clerk session, the request is sent unchanged
 * (legacy Supabase session token or the anon key).
 */
const clerkAwareFetch: typeof fetch = async (input, init) => {
  if (typeof window === 'undefined') return fetch(input, init);

  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  if (url.includes('/auth/v1/')) return fetch(input, init);

  const clerk = (window as any).Clerk;
  let token: string | null = null;
  if (clerk?.session) {
    try {
      token = await clerk.session.getToken();
    } catch {
      token = null;
    }
  }
  if (!token) return fetch(input, init);

  const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
  headers.set('Authorization', `Bearer ${token}`);
  return fetch(input, { ...init, headers });
};

export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey, {
  global: { fetch: clerkAwareFetch },
});
