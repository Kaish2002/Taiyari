import { auth } from '@clerk/nextjs/server';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

export interface ClerkServerSupabaseContext {
  userId: string | null;
  supabase: SupabaseClient;
  token: string | null;
}

/**
 * Creates an isolated, user-scoped Supabase client for Route Handlers and Server Components.
 * Passes the caller's active Clerk session token to Supabase Third-Party Auth.
 * Never uses SUPABASE_SERVICE_ROLE_KEY.
 * Never exposes secrets to the client.
 * Safely handles unauthenticated requests.
 */
export async function getClerkServerSupabase(): Promise<ClerkServerSupabaseContext> {
  let userId: string | null = null;
  let token: string | null = null;

  try {
    const authObj = await auth();
    userId = authObj?.userId ?? null;
    if (userId && typeof authObj.getToken === 'function') {
      token = await authObj.getToken();
    }
  } catch {
    // If Clerk auth resolution encounters an issue or caller is unauthenticated, safely proceed as anon
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return {
    userId,
    supabase,
    token,
  };
}
