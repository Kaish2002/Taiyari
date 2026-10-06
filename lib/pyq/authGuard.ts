import { validateMutationOrigin } from '@/lib/security/originProtection';
import { resolveServerAdminAuth } from '@/lib/admin/serverAuth';
import { NextRequest } from 'next/server';

export interface VerifyAdminResult {
  authorized: boolean;
  userId?: string;
  aalLevel?: 'aal1' | 'aal2';
  error?: string;
}

/**
 * Authoritative admin request authorization guard for server actions and API routes.
 * Uses resolveServerAdminAuth() to enforce Clerk / Supabase identity resolution,
 * profiles.id UUID mapping, and active admin_users RBAC.
 */
export async function verifyAdminRequest(options?: { requireAal2?: boolean; request?: NextRequest }): Promise<VerifyAdminResult> {
  const requireAal2 = options?.requireAal2 !== false; // Default true

  // 1. Origin and CSRF validation
  if (options?.request) {
    const originCheck = validateMutationOrigin(options.request);
    if (!originCheck.valid) {
      return { authorized: false, error: 'CSRF_ORIGIN_MISMATCH' };
    }
  }

  // 2. ⚠️ DEV ONLY: Skip ALL admin API auth (login, role, MFA) when ADMIN_DEV_BYPASS=true in non-production environments
  if (
    process.env.NODE_ENV !== 'production' &&
    (process.env.ADMIN_DEV_BYPASS === 'true' || process.env.NEXT_PUBLIC_ADMIN_DEV_BYPASS === 'true')
  ) {
    return { authorized: true, userId: undefined, aalLevel: 'aal2' };
  }

  try {
    const authResult = await resolveServerAdminAuth({ requireAal2 });

    if (!authResult.authenticated || !authResult.authorized || !authResult.profile) {
      return {
        authorized: false,
        userId: authResult.userId,
        error: authResult.error || 'FORBIDDEN_INSUFFICIENT_ROLE',
      };
    }

    if (authResult.authSource === 'supabase' && requireAal2 && authResult.aalLevel !== 'aal2') {
      return {
        authorized: false,
        userId: authResult.userId,
        aalLevel: 'aal1',
        error: 'MFA_REQUIRED_AAL2',
      };
    }

    return {
      authorized: true,
      userId: authResult.userId, // ALWAYS profiles.id UUID
      aalLevel: authResult.aalLevel || 'aal1',
    };
  } catch (err: any) {
    console.error('Failed to verify admin request:', err);
    return {
      authorized: false,
      error: 'INTERNAL_ERROR',
    };
  }
}
