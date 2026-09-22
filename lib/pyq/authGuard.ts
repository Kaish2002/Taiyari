import { createClient } from '@/lib/supabase/server';
import { PRIMARY_SUPER_ADMIN_EMAIL } from '@/lib/admin/rbac';
import { validateMutationOrigin } from '@/lib/security/originProtection';
import { NextRequest } from 'next/server';

export interface VerifyAdminResult {
  authorized: boolean;
  userId?: string;
  aalLevel?: 'aal1' | 'aal2';
  error?: string;
}

export async function verifyAdminRequest(options?: { requireAal2?: boolean; request?: NextRequest }): Promise<VerifyAdminResult> {
  const requireAal2 = options?.requireAal2 !== false; // Default true

  if (options?.request) {
    const originCheck = validateMutationOrigin(options.request);
    if (!originCheck.valid) {
      return { authorized: false, error: 'CSRF_ORIGIN_MISMATCH' };
    }
  }

  // ⚠️ DEV ONLY: Skip ALL admin API auth (login, role, MFA) when ADMIN_DEV_BYPASS=true
  if (process.env.ADMIN_DEV_BYPASS === 'true' || process.env.NEXT_PUBLIC_ADMIN_DEV_BYPASS === 'true') {
    return { authorized: true, userId: undefined, aalLevel: 'aal2' };
  }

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
        }
      }

      if (isAuthorizedAdmin) {
        // ⚠️ DEV ONLY: Skip AAL2 check when ADMIN_DEV_BYPASS=true (server env var, never exposed to client)
        if (process.env.ADMIN_DEV_BYPASS === 'true') {
          return { authorized: true, userId: user.id, aalLevel: 'aal2' };
        }

        // 2. Check Authenticator Assurance Level (AAL)
        const { data: aalData } = await serverSupabase.auth.mfa.getAuthenticatorAssuranceLevel();
        const currentLevel = (aalData?.currentLevel as 'aal1' | 'aal2') || 'aal1';

        if (requireAal2 && currentLevel !== 'aal2') {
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

      // Authenticated user exists but lacks admin authorization
      return {
        authorized: false,
        userId: user.id,
        error: 'FORBIDDEN_INSUFFICIENT_ROLE',
      };
    }

    // No user session found
    return { authorized: false, error: 'UNAUTHORIZED' };
  } catch (err: any) {
    return { authorized: false, error: err?.message || 'AUTH_GUARD_EXCEPTION' };
  }
}
