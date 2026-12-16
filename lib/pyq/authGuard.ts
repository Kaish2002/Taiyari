import { validateMutationOrigin } from '@/lib/security/originProtection';
import { resolveServerAdminAuth } from '@/lib/admin/serverAuth';
import type { AdminPermissionId } from '@/lib/types';
import { NextRequest } from 'next/server';

export interface VerifyAdminResult {
  authorized: boolean;
  userId?: string;
  email?: string | null;
  isSuperAdmin?: boolean;
  permissions?: AdminPermissionId[];
  aalLevel?: 'aal1' | 'aal2';
  clerkSessionId?: string | null;
  authSource?: 'clerk' | 'supabase';
  /** HTTP status the caller should use when authorized === false. */
  status?: 401 | 403 | 500;
  error?: string;
}

export interface VerifyAdminOptions {
  /**
   * Require a verified second factor (Supabase AAL2, Clerk second factor, or the app-level
   * TOTP session). Defaults to true. Only the 2FA enrolment/verification endpoints themselves
   * may pass false.
   */
  requireMfa?: boolean;
  /** @deprecated use requireMfa. `false` is ignored: admin APIs always require 2FA. */
  requireAal2?: boolean;
  /** Fine-grained RBAC permission required (super admins always pass). */
  permission?: AdminPermissionId;
  /** Restrict to super administrators. */
  superAdminOnly?: boolean;
  /** Pass the incoming request so state-changing calls get an Origin/CSRF check. */
  request?: NextRequest | Request;
}

/**
 * Authoritative admin request authorization guard for server actions and API routes.
 * Uses resolveServerAdminAuth() to enforce Clerk / Supabase identity resolution,
 * profiles.id UUID mapping, active admin_users RBAC, mandatory 2FA, and permissions.
 */
export async function verifyAdminRequest(options?: VerifyAdminOptions): Promise<VerifyAdminResult> {
  const requireMfa = options?.requireMfa !== false;

  // 1. Origin and CSRF validation
  if (options?.request) {
    const originCheck = validateMutationOrigin(options.request);
    if (!originCheck.valid) {
      return { authorized: false, status: 403, error: 'CSRF_ORIGIN_MISMATCH' };
    }
  }

  // 2. ⚠️ DEV ONLY: Skip ALL admin API auth (login, role, MFA) when ADMIN_DEV_BYPASS=true in non-production environments
  if (
    process.env.NODE_ENV !== 'production' &&
    (process.env.ADMIN_DEV_BYPASS === 'true' || process.env.NEXT_PUBLIC_ADMIN_DEV_BYPASS === 'true')
  ) {
    return { authorized: true, userId: undefined, aalLevel: 'aal2', isSuperAdmin: true, permissions: [] };
  }

  try {
    const authResult = await resolveServerAdminAuth({ requireAal2: requireMfa });

    if (!authResult.authenticated) {
      return { authorized: false, status: 401, error: authResult.error || 'UNAUTHENTICATED' };
    }

    if (!authResult.authorized || !authResult.profile) {
      return {
        authorized: false,
        status: 403,
        userId: authResult.userId,
        error: authResult.error || 'FORBIDDEN_INSUFFICIENT_ROLE',
      };
    }

    if (requireMfa && !authResult.isMfaVerified) {
      return {
        authorized: false,
        status: 403,
        userId: authResult.userId,
        aalLevel: 'aal1',
        error: 'MFA_REQUIRED',
      };
    }

    if (options?.superAdminOnly && !authResult.isSuperAdmin) {
      return { authorized: false, status: 403, userId: authResult.userId, error: 'FORBIDDEN_SUPER_ADMIN_REQUIRED' };
    }

    if (
      options?.permission &&
      !authResult.isSuperAdmin &&
      !authResult.permissions.includes(options.permission)
    ) {
      return {
        authorized: false,
        status: 403,
        userId: authResult.userId,
        error: `FORBIDDEN_MISSING_PERMISSION:${options.permission}`,
      };
    }

    return {
      authorized: true,
      userId: authResult.userId, // ALWAYS profiles.id UUID
      email: authResult.profile?.email ?? null,
      isSuperAdmin: authResult.isSuperAdmin,
      permissions: authResult.permissions,
      aalLevel: authResult.aalLevel || 'aal1',
      clerkSessionId: authResult.clerkSessionId ?? null,
      authSource: authResult.authSource,
    };
  } catch (err: any) {
    console.error('Failed to verify admin request:', err);
    return {
      authorized: false,
      status: 500,
      error: 'INTERNAL_ERROR',
    };
  }
}
