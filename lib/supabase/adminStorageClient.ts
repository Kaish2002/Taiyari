import { SupabaseClient } from '@supabase/supabase-js';
import { getPyqServerSupabase } from './pyqServerClient';

/**
 * Returns an authenticated, privileged Supabase client capable of performing admin-level
 * storage operations (upload, delete, signed URLs) on private buckets like 'documents'
 * as well as administrative database operations.
 *
 * Strictly uses getPyqServerSupabase() with SUPABASE_SERVICE_ROLE_KEY.
 * Never silently falls back to unprivileged anon key or client credentials.
 */
export async function getAdminStorageClient(): Promise<SupabaseClient> {
  return getPyqServerSupabase();
}
