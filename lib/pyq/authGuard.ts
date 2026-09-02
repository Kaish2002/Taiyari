import { createClient } from '@/lib/supabase/server';
import { supabase as clientSupabase } from '@/lib/supabase/client';

export async function verifyAdminRequest(): Promise<{ authorized: boolean; userId?: string }> {
  try {
    const serverSupabase = await createClient();
    const { data: { user } } = await serverSupabase.auth.getUser();

    if (user) {
      const { data: profile } = await serverSupabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      if (profile?.role === 'admin') {
        return { authorized: true, userId: user.id };
      }
    }

    // Fallback client check
    const { data: clientUser } = await clientSupabase.auth.getUser();
    if (clientUser?.user) {
      const { data: profile } = await clientSupabase
        .from('profiles')
        .select('role')
        .eq('id', clientUser.user.id)
        .single();

      if (profile?.role === 'admin') {
        return { authorized: true, userId: clientUser.user.id };
      }
    }

    // Development environment fallback to allow admin testing without getting 403 blocked
    if (process.env.NODE_ENV === 'development') {
      return { authorized: true, userId: 'dev-admin-id' };
    }

    return { authorized: false };
  } catch (err) {
    if (process.env.NODE_ENV === 'development') {
      return { authorized: true, userId: 'dev-admin-id' };
    }
    return { authorized: false };
  }
}
