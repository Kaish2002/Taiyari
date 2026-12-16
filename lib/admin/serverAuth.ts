import { auth, currentUser, clerkClient } from '@clerk/nextjs/server';
import { createClient as createServerSupabase } from '@/lib/supabase/server';
import { getPyqServerSupabase, isServiceRoleConfigured } from '@/lib/supabase/pyqServerClient';
import { PRIMARY_SUPER_ADMIN_EMAIL } from '@/lib/admin/primarySuperAdmin';
import type { AdminPermissionId, AdminUser } from '@/lib/types';
import { hasVerifiedClerkSecondFactor } from '@/lib/admin/clerkMfa';
import { ADMIN_MFA_COOKIE, verifyAdminMfaSessionToken } from '@/lib/admin/mfaSession';
import { cookies } from 'next/headers';
import crypto from 'crypto';

export interface ServerAdminAuthResult {
  authenticated: boolean;
  authorized: boolean;
  isSuperAdmin: boolean;
  isAdmin: boolean;
  isModerator: boolean;
  permissions: AdminPermissionId[];
  userId?: string; // Always profiles.id UUID, NEVER Clerk user_... ID
  clerkUserId?: string | null;
  profile?: any | null;
  adminUser?: AdminUser | null;
  aalLevel?: 'aal1' | 'aal2';
  isMfaVerified?: boolean;
  /** Clerk admins: true when an app-level TOTP factor has been verified/enrolled. */
  isMfaEnrolled?: boolean;
  clerkSessionId?: string | null;
  authSource?: 'clerk' | 'supabase';
  error?: string;
}

/**
 * Authoritative server-side identity, profile, and admin RBAC resolution.
 *
 * Identity Architecture:
 * Clerk authenticated user
 *        ↓
 * Clerk user ID: user_...
 *        ↓
 * public.profiles.clerk_user_id
 *        ↓
 * public.profiles.id (UUID)
 *        ↓
 * public.admin_users.user_id (UUID)
 *        ↓
 * Admin authorization / RBAC
 *
 * CRITICAL ID CONSTRAINTS:
 * - public.profiles.id MUST ALWAYS remain UUID.
 * - public.admin_users.user_id MUST ALWAYS remain UUID.
 * - Clerk IDs (user_...) MUST NEVER be stored in UUID columns.
 */
export async function resolveServerAdminAuth(options?: {
  clerkUserId?: string | null;
  clerkSessionId?: string | null;
  factorVerificationAge?: [number, number] | null;
  requireAal2?: boolean;
}): Promise<ServerAdminAuthResult> {
  try {
    const dbClient = isServiceRoleConfigured() ? getPyqServerSupabase() : await createServerSupabase();

    // 1. Identify active session across Clerk and Supabase providers
    let clerkUserId: string | null = options?.clerkUserId ?? null;
    let clerkSessionId: string | null = options?.clerkSessionId ?? null;
    let factorVerificationAge: [number, number] | null | undefined = options?.factorVerificationAge;
    let authSource: 'clerk' | 'supabase' | undefined = undefined;

    if (!clerkUserId) {
      try {
        const clerkAuth = await auth();
        if (clerkAuth?.userId) {
          clerkUserId = clerkAuth.userId;
          clerkSessionId = clerkAuth.sessionId ?? null;
          factorVerificationAge = clerkAuth.factorVerificationAge;
          authSource = 'clerk';
        }
      } catch {
        // Outside Clerk context or unauthenticated
      }
    } else {
      authSource = 'clerk';
    }

    let supabaseUser: any = null;
    let serverSupabase: any = null;
    if (!clerkUserId) {
      try {
        serverSupabase = await createServerSupabase();
        const { data: { user: sbUser } } = await serverSupabase.auth.getUser();
        if (sbUser) {
          supabaseUser = sbUser;
          authSource = 'supabase';
        }
      } catch {
        // Outside Supabase request context
      }
    }

    if (!clerkUserId && !supabaseUser) {
      return {
        authenticated: false,
        authorized: false,
        isSuperAdmin: false,
        isAdmin: false,
        isModerator: false,
        permissions: [],
        error: 'UNAUTHENTICATED',
      };
    }

    // 2. Resolve application profile
    let profile: any = null;

    if (authSource === 'clerk' && clerkUserId) {
      // Primary lookup: Match profiles.clerk_user_id = clerkUserId
      const { data: existingByClerkId, error: selectErr } = await dbClient
        .from('profiles')
        .select('*')
        .eq('clerk_user_id', clerkUserId)
        .maybeSingle();

      if (selectErr) {
        console.error('[serverAuth] Error querying profile by clerk_user_id:', selectErr);
      }

      if (existingByClerkId) {
        profile = existingByClerkId;
      } else {
        // Fallback: Check if Clerk user has a verified email that matches an existing unlinked profile
        try {
          let verifiedEmails: string[] = [];
          let displayName: string | null = null;
          let avatarUrl: string | null = null;

          const cUser = await currentUser().catch(() => null);
          if (cUser) {
            displayName = [cUser.firstName, cUser.lastName].filter(Boolean).join(' ') || cUser.username || null;
            avatarUrl = cUser.imageUrl || null;
            verifiedEmails = (cUser.emailAddresses || [])
              .filter((e) => e.verification?.status === 'verified')
              .map((e) => e.emailAddress.trim().toLowerCase());
          } else {
            const clerk = await clerkClient().catch(() => null);
            if (clerk && clerkUserId) {
              const u = await clerk.users.getUser(clerkUserId).catch(() => null);
              if (u) {
                displayName = [u.firstName, u.lastName].filter(Boolean).join(' ') || u.username || null;
                avatarUrl = u.imageUrl || null;
                verifiedEmails = (u.emailAddresses || [])
                  .filter((e) => e.verification?.status === 'verified')
                  .map((e) => e.emailAddress.trim().toLowerCase());
              }
            }
          }

          if (verifiedEmails.length > 0) {
            // Find existing legacy profile matching verified email where clerk_user_id IS NULL
            const { data: legacyProfile } = await dbClient
              .from('profiles')
              .select('*')
              .in('email', verifiedEmails)
              .is('clerk_user_id', null)
              .maybeSingle();

            if (legacyProfile) {
              // Safely link clerk_user_id into existing profile row (preserves legacy UUID id!)
              const updateData: Record<string, any> = {
                clerk_user_id: clerkUserId,
                updated_at: new Date().toISOString(),
              };
              if (displayName && (!legacyProfile.name || legacyProfile.name === 'Aspirant')) {
                updateData.name = displayName;
              }
              if (avatarUrl && !legacyProfile.avatar_url) {
                updateData.avatar_url = avatarUrl;
              }

              const { data: linked } = await dbClient
                .from('profiles')
                .update(updateData)
                .eq('id', legacyProfile.id)
                .select('*')
                .maybeSingle();

              if (linked) {
                profile = linked;
              }
            }
          }

          // If no existing profile matched, create a new student profile with a fresh UUID
          if (!profile && verifiedEmails.length > 0) {
            const newId = crypto.randomUUID();
            const { data: created, error: insertErr } = await dbClient
              .from('profiles')
              .insert({
                id: newId,
                clerk_user_id: clerkUserId,
                email: verifiedEmails[0],
                name: displayName || 'Aspirant',
                avatar_url: avatarUrl,
                role: 'user',
                preferred_language: 'en',
                onboarding_completed: false,
                streak_count: 0,
                longest_streak: 0,
                target_exams: [],
                preparation_level: 'beginner',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              })
              .select('*')
              .maybeSingle();

            if (insertErr && insertErr.code === '23505') {
              const { data: retry } = await dbClient
                .from('profiles')
                .select('*')
                .eq('clerk_user_id', clerkUserId)
                .maybeSingle();
              profile = retry;
            } else if (created) {
              profile = created;
            }
          }
        } catch (linkErr) {
          console.warn('[serverAuth] Auto-linking attempt failed:', linkErr);
        }
      }
    } else if (authSource === 'supabase' && supabaseUser) {
      const { data: sbProfile } = await dbClient
        .from('profiles')
        .select('*')
        .eq('id', supabaseUser.id)
        .maybeSingle();
      profile = sbProfile;
    }

    if (!profile) {
      return {
        authenticated: true,
        authorized: false,
        isSuperAdmin: false,
        isAdmin: false,
        isModerator: false,
        permissions: [],
        clerkUserId,
        authSource,
        error: 'NO_PROFILE',
      };
    }

    // 3. Resolve Admin RBAC via admin_users table (USING UUID profile.id!)
    // CRITICAL: profile.id is UUID; never pass Clerk ID into admin_users.user_id
    const effectiveUserId = profile.id;

    const { data: adminRecord } = await dbClient
      .from('admin_users')
      .select('*, role:admin_roles(*)')
      .eq('user_id', effectiveUserId)
      .eq('status', 'active')
      .maybeSingle();

    const activeEmail = (profile.email || supabaseUser?.email || '').toLowerCase().trim();
    const isSuperAdminEmail = activeEmail === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase().trim();
    const isSuperAdmin = isSuperAdminEmail || (adminRecord?.role_id === 'super_admin');
    const isModerator = adminRecord?.role_id === 'moderator';
    const isAdmin = isSuperAdmin || (adminRecord && ['admin', 'super_admin', 'moderator'].includes(adminRecord.role_id));

    // 4. Retrieve effective role permissions
    let permissions: AdminPermissionId[] = [];
    if (isSuperAdmin) {
      const { data: allPerms } = await dbClient
        .from('admin_role_permissions')
        .select('permission_id')
        .eq('role_id', 'super_admin');
      permissions = (allPerms || []).map((p: any) => p.permission_id as AdminPermissionId);
    } else if (adminRecord) {
      const { data: rolePerms } = await dbClient
        .from('admin_role_permissions')
        .select('permission_id')
        .eq('role_id', adminRecord.role_id);
      permissions = (rolePerms || []).map((p: any) => p.permission_id as AdminPermissionId);
    }

    // 5. Check MFA Assurance Level
    let aalLevel: 'aal1' | 'aal2' = 'aal1';
    let isMfaVerified = false;
    let isMfaEnrolled = false;

    if (authSource === 'clerk') {
      // Clerk-native second factor (paid Clerk plans) OR the app-level TOTP session cookie
      let appTotpVerified = false;
      try {
        const cookieStore = await cookies();
        appTotpVerified = await verifyAdminMfaSessionToken(
          cookieStore.get(ADMIN_MFA_COOKIE)?.value,
          effectiveUserId,
          clerkSessionId
        );
      } catch {
        appTotpVerified = false;
      }
      isMfaVerified = appTotpVerified || hasVerifiedClerkSecondFactor(factorVerificationAge);
      aalLevel = isMfaVerified ? 'aal2' : 'aal1';

      if (isAdmin) {
        const { data: factor } = await dbClient
          .from('admin_mfa_factors')
          .select('status')
          .eq('user_id', effectiveUserId)
          .maybeSingle();
        isMfaEnrolled = factor?.status === 'verified';
      }
    } else if (authSource === 'supabase') {
      try {
        const sbClient = serverSupabase || (await createServerSupabase());
        const { data: aalData } = await sbClient.auth.mfa.getAuthenticatorAssuranceLevel();
        aalLevel = (aalData?.currentLevel as 'aal1' | 'aal2') || 'aal1';
        isMfaVerified = aalLevel === 'aal2';
      } catch {
        // Fall back to aal1
      }
    }

    return {
      authenticated: true,
      authorized: Boolean(isAdmin),
      isSuperAdmin: Boolean(isSuperAdmin),
      isAdmin: Boolean(isAdmin),
      isModerator: Boolean(isModerator),
      permissions,
      userId: effectiveUserId, // ALWAYS profiles.id UUID
      clerkUserId,
      profile,
      adminUser: adminRecord || null,
      aalLevel,
      isMfaVerified,
      isMfaEnrolled,
      clerkSessionId,
      authSource,
      error: isAdmin ? undefined : 'FORBIDDEN_INSUFFICIENT_ROLE',
    };
  } catch (err: any) {
    console.error('[serverAuth] Unexpected error resolving admin authorization:', err);
    return {
      authenticated: false,
      authorized: false,
      isSuperAdmin: false,
      isAdmin: false,
      isModerator: false,
      permissions: [],
      error: err?.message || 'INTERNAL_ERROR',
    };
  }
}
