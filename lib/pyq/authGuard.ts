import { createClient } from '@/lib/supabase/server';
import { PRIMARY_SUPER_ADMIN_EMAIL } from '@/lib/admin/rbac';

export interface VerifyAdminResult {
  authorized: boolean;
  userId?: string;
  aalLevel?: 'aal1' | 'aal2';
  error?: string;
}

export async function verifyAdminRequest(options?: { requireAal2?: boolean }): Promise<VerifyAdminResult> {
  const requireAal2 = options?.requireAal2 !== false; // Default true

  try {
    const serverSupabase = await createClient();
    const { data: { user } } = await serverSupabase.auth.getUser();

    if (user) {
      // 1. Identify admin authorization (Super admin email, admin_users, profiles)
      let isAuthorizedAdmin = false;

      if (user.email && user.email.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase()) {
        isAuthorizedAdmin = true;
      } else {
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
          isAuthorizedAdmin = true;
        } else {
          // profiles table role check
          const { data: profile } = await dbClient
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .maybeSingle();

          if (profile?.role === 'admin') {
            isAuthorizedAdmin = true;
          }
        }
      }

      if (isAuthorizedAdmin) {
        // 2. Check Authenticator Assurance Level (AAL)
        const { data: aalData } = await serverSupabase.auth.mfa.getAuthenticatorAssuranceLevel();
        const currentLevel = (aalData?.currentLevel as 'aal1' | 'aal2') || 'aal1';

        if (requireAal2 && currentLevel !== 'aal2' && process.env.NODE_ENV !== 'development') {
          return {
            authorized: false,
            userId: user.id,
            aalLevel: currentLevel,
            error: 'MFA_REQUIRED_AAL2',
          };
        }

        return {
          authorized: true,
          userId: user.id,
          aalLevel: currentLevel,
        };
      }
    }

    // Development environment fallback to allow local testing if no session exists
    if (process.env.NODE_ENV === 'development') {
      return { authorized: true, userId: 'dev-admin-id', aalLevel: 'aal2' };
    }

    return { authorized: false, error: 'UNAUTHORIZED' };
  } catch (err: any) {
    if (process.env.NODE_ENV === 'development') {
      return { authorized: true, userId: 'dev-admin-id', aalLevel: 'aal2' };
    }
    return { authorized: false, error: err?.message || 'AUTH_GUARD_EXCEPTION' };
  }
}
