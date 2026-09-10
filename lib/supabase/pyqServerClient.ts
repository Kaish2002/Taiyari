import { createClient, SupabaseClient } from '@supabase/supabase-js';

let serverClientInstance: SupabaseClient | null = null;

/**
 * Returns a privileged Supabase client for server-side administrative operations.
 * Requires SUPABASE_SERVICE_ROLE_KEY to be set in environment variables.
 * Fails fast if the service-role key is missing to prevent silent fallback to unprivileged anon key.
 */
export function getPyqServerSupabase(): SupabaseClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!serviceRoleKey || serviceRoleKey === 'placeholder-key') {
    throw new Error(
      '[pyqServerClient] Missing SUPABASE_SERVICE_ROLE_KEY. Server-side administrative operations require the privileged service-role key.'
    );
  }

  if (!supabaseUrl) {
    throw new Error(
      '[pyqServerClient] Missing NEXT_PUBLIC_SUPABASE_URL environment variable.'
    );
  }

  if (!serverClientInstance) {
    serverClientInstance = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }
  return serverClientInstance;
}
