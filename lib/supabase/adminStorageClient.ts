import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { createClient as createServerSupabase } from './server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

let cachedAdminClient: SupabaseClient | null = null;

/**
 * Returns an authenticated Supabase client capable of performing admin-level
 * storage operations (upload, delete, signed URLs) on private buckets like 'documents'.
 */
export async function getAdminStorageClient(): Promise<SupabaseClient> {
  // 1. If service role key is configured, use it directly (bypasses RLS)
  if (serviceRoleKey && serviceRoleKey !== 'placeholder-key') {
    return createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  // 2. Check if running in a Next.js request context with an active admin cookie session
  try {
    const serverClient = await createServerSupabase();
    const { data: { user } } = await serverClient.auth.getUser();
    if (user) {
      const { data: profile } = await serverClient
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      if (profile?.role === 'admin') {
        return serverClient;
      }
    }
  } catch {
    // Outside request context (e.g. CLI script or background task), continue to fallback
  }

  // 3. Fallback: Authenticate via admin account credentials for server-side operations
  if (cachedAdminClient) {
    const { data: { session } } = await cachedAdminClient.auth.getSession();
    if (session && session.expires_at && session.expires_at * 1000 > Date.now() + 60000) {
      return cachedAdminClient;
    }
  }

  const client = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    // If no credentials configured in env, return base server client
    return client;
  }

  const { data: authData, error: authErr } = await client.auth.signInWithPassword({
    email: adminEmail,
    password: adminPassword,
  });

  if (authErr || !authData.session) {
    console.warn('[AdminStorageClient] Could not sign in with admin credentials:', authErr?.message);
    return client;
  }

  cachedAdminClient = client;
  return client;
}
