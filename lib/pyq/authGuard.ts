import { auth } from '@clerk/nextjs/server';
import { createClient } from '@/lib/supabase/server';
import { PRIMARY_SUPER_ADMIN_EMAIL } from '@/lib/admin/rbac';
import { validateMutationOrigin } from '@/lib/security/originProtection';
import { hasVerifiedClerkSecondFactor } from '@/lib/admin/clerkMfa';
import { NextRequest } from 'next/server';

export interface VerifyAdminResult {
  authorized: boolean;
  userId?: string;
  aalLevel?: 'aal1' | 'aal2';
  error?: string;
}

export async function verifyAdminRequest(options?: { requireAal2?: boolean; request?: NextRequest }): Promise<VerifyAdminResult> {
  const requireAal2 = options?.requireAal2 !== false; // Default true

  // 1. Origin and CSRF validation
  if (options?.request) {
    const originCheck = validateMutationOrigin(options.request);
    if (!originCheck.valid) {
      return { authorized: false, error: 'CSRF_ORIGIN_MISMATCH' };
    }
  }

  // 2. ⚠️ DEV ONLY: Skip ALL admin API auth (login, role, MFA) when ADMIN_DEV_BYPASS=true
  if (process.env.ADMIN_DEV_BYPASS === 'true' || process.env.NEXT_PUBLIC_ADMIN_DEV_BYPASS === 'true') {
    return { authorized: true, userId: undefined, aalLevel: 'aal2' };
  }

  try {
    const { getPyqServerSupabase, isServiceRoleConfigured } = await import('@/lib/supabase/pyqServerClient');
    const serverSupabase = await createClient();
    const dbClient = isServiceRoleConfigured() ? getPyqServerSupabase() : serverSupabase;

    // 3. Attempt Clerk server authentication
    let clerkAuth: any = null;
    let clerkUserId: string | null = null;
    try {
      clerkAuth = await auth();
      clerkUserId = clerkAuth?.userId ?? null;
    } catch {
      // Unauthenticated or outside Next.js request context; fall back to Supabase
    }

    if (clerkUserId) {
      // 4. Resolve the application profile using clerk_user_id
      const { data: profile } = await dbClient
        .from('profiles')
        .select('id, email')
        .eq('clerk_user_id', clerkUserId)
        .maybeSingle();

      // 5. If no matching profile exists, deny access
      if (!profile) {
        return {
          authorized: false,
          error: 'FORBIDDEN_INSUFFICIENT_ROLE',
        };
      }

      // 6. Check admin authorization (Primary Super Admin email or active admin_users record)
      let isAuthorizedAdmin = false;

      if (profile.email && profile.email.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase()) {
        isAuthorizedAdmin = true;
      } else {
        const { data: adminUser } = await dbClient
          .from('admin_users')
          .select('role_id, status')
          .eq('user_id', profile.id)
          .eq('status', 'active')
          .maybeSingle();

        if (adminUser) {
          isAuthorizedAdmin = true;
        }
      }

      // 7. If the user is not an active admin and not super admin, deny access
      if (!isAuthorizedAdmin) {
        return {
          authorized: false,
          userId: profile.id,
          error: 'FORBIDDEN_INSUFFICIENT_ROLE',
        };
      }

      // 8. Authorized Clerk admin: enforce genuine MFA assurance
      if (process.env.ADMIN_DEV_BYPASS === 'true') {
        return { authorized: true, userId: profile.id, aalLevel: 'aal2' };
      }

      const isMfaVerified = hasVerifiedClerkSecondFactor(clerkAuth?.factorVerificationAge);

      if (requireAal2) {
        if (!isMfaVerified) {
          return {
            authorized: false,
            userId: profile.id,
            aalLevel: 'aal1',
            error: 'MFA_REQUIRED_AAL2',
          };
        }

        return {
          authorized: true,
          userId: profile.id,
          aalLevel: 'aal2',
        };
      }

      return {
        authorized: true,
        userId: profile.id,
        aalLevel: isMfaVerified ? 'aal2' : 'aal1',
      };
    }

    // 9. Legacy Supabase Auth fallback
    const { data: { user } } = await serverSupabase.auth.getUser();

    if (user) {
      let isAuthorizedAdmin = false;

      if (user.email && user.email.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase()) {
        isAuthorizedAdmin = true;
      } else {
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
        if (process.env.ADMIN_DEV_BYPASS === 'true') {
          return { authorized: true, userId: user.id, aalLevel: 'aal2' };
        }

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

      return {
        authorized: false,
        userId: user.id,
        error: 'FORBIDDEN_INSUFFICIENT_ROLE',
      };
    }

    // No user session found (neither Clerk nor Supabase)
    return { authorized: false, error: 'UNAUTHORIZED' };
  } catch (err: any) {
    return { authorized: false, error: err?.message || 'AUTH_GUARD_EXCEPTION' };
  }
}
