import { createClient } from '@/lib/supabase/server';
import { PRIMARY_SUPER_ADMIN_EMAIL } from '@/lib/admin/rbac';

export async function verifyAdminRequest(): Promise<{ authorized: boolean; userId?: string }> {
  try {
    const serverSupabase = await createClient();
    const { data: { user } } = await serverSupabase.auth.getUser();

    if (user) {
      // 1. Super Admin email check
      if (user.email && user.email.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase()) {
        return { authorized: true, userId: user.id };
      }

      // 2. Query admin permissions using privileged server client to bypass client RLS context
      const { getPyqServerSupabase, isServiceRoleConfigured } = await import('@/lib/supabase/pyqServerClient');
      const dbClient = isServiceRoleConfigured() ? getPyqServerSupabase() : serverSupabase;

      // Active record in admin_users table
      const { data: adminUser } = await dbClient
        .from('admin_users')
        .select('role_id, status')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .maybeSingle();

      if (adminUser) {
        return { authorized: true, userId: user.id };
      }

      // 3. profiles table role check
      const { data: profile } = await dbClient
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();

      if (profile?.role === 'admin') {
        return { authorized: true, userId: user.id };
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
