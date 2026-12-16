import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { createClient } from '@/lib/supabase/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { validateMutationOrigin } from '@/lib/security/originProtection';
import { checkRateLimitDurable, recordFailedAttemptDurable, resetRateLimitDurable } from '@/lib/security/durableRateLimit';
import { PRIMARY_SUPER_ADMIN_EMAIL } from '@/lib/admin/primarySuperAdmin';
import { hasVerifiedClerkSecondFactor } from '@/lib/admin/clerkMfa';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    // 1. Origin and CSRF check
    const originCheck = validateMutationOrigin(req);
    if (!originCheck.valid) {
      return originCheck.response || NextResponse.json(
        { success: false, error: 'Request origin not allowed.', code: 'CSRF_BLOCKED' },
        { status: 403 }
      );
    }

    // 2. Authenticate caller session (Dual-stack: Clerk + Supabase)
    let authType: 'clerk' | 'supabase' = 'supabase';
    let userEmail: string | null = null;
    let userId: string | null = null;
    let isClerkMfaValid = false;

    try {
      const clerkAuth = await auth();
      if (clerkAuth?.userId) {
        const { getPyqServerSupabase, isServiceRoleConfigured } = await import('@/lib/supabase/pyqServerClient');
        const dbClient = isServiceRoleConfigured() ? getPyqServerSupabase() : await createClient();
        const { data: profile } = await dbClient
          .from('profiles')
          .select('id, email')
          .eq('clerk_user_id', clerkAuth.userId)
          .maybeSingle();

        if (profile?.email) {
          authType = 'clerk';
          userEmail = profile.email;
          userId = profile.id;
          isClerkMfaValid = hasVerifiedClerkSecondFactor(clerkAuth.factorVerificationAge);
        }
      }
    } catch {
      // Fall through to Supabase auth
    }

    let serverSupabase: any = null;
    if (!userEmail) {
      serverSupabase = await createClient();
      const { data: { user: sbUser }, error: authErr } = await serverSupabase.auth.getUser();
      if (!authErr && sbUser?.email) {
        authType = 'supabase';
        userEmail = sbUser.email;
        userId = sbUser.id;
      }
    }

    if (!userEmail || !userId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Authentication required.', code: 'UNAUTHORIZED' },
        { status: 401 }
      );
    }

    const user = { id: userId, email: userEmail };

    // 3. Verify caller is strictly the SUPER ADMIN
    const isSuperAdminEmail = userEmail.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase();
    if (!isSuperAdminEmail) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Only the Primary Super Admin can approve administrators.', code: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    // 4. Rate limiting: Brute-force protection
    const rateLimitKey = `otp:superadmin:${user.id}`;
    const rlStatus = await checkRateLimitDurable(rateLimitKey, 5, 15 * 60 * 1000);
    if (!rlStatus.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many verification attempts. Please wait 15 minutes before trying again.', code: 'RATE_LIMITED' },
        { status: 429 }
      );
    }

    // 5. Parse request body
    const body = await req.json().catch(() => ({}));
    const { targetEmail, roleId = 'admin', otpCode } = body;

    if (!targetEmail || typeof targetEmail !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Target user email is required.', code: 'INVALID_INPUT' },
        { status: 400 }
      );
    }

    // 6. Verify caller MFA assurance
    if (authType === 'clerk') {
      if (!isClerkMfaValid) {
        await recordFailedAttemptDurable(rateLimitKey);
        return NextResponse.json(
          { success: false, error: 'Super Admin two-factor authentication is required. Please verify MFA.', code: 'MFA_REQUIRED' },
          { status: 403 }
        );
      }
    } else {
      const cleanedOtp = (otpCode || '').replace(/\s+/g, '').trim();
      if (!cleanedOtp || cleanedOtp.length !== 6 || !/^\d{6}$/.test(cleanedOtp)) {
        await recordFailedAttemptDurable(rateLimitKey);
        return NextResponse.json(
          { success: false, error: 'A valid 6-digit Super Admin authenticator code is required.', code: 'INVALID_OTP' },
          { status: 400 }
        );
      }

      // Verify caller's TOTP factor server-side via Supabase MFA
      const factorsRes = await serverSupabase.auth.mfa.listFactors();
      if (factorsRes.error || !factorsRes.data) {
        return NextResponse.json(
          { success: false, error: 'Failed to inspect authentication factors.', code: 'AUTH_ERROR' },
          { status: 500 }
        );
      }

      const allFactors = (factorsRes.data.all || factorsRes.data.totp || []) as Array<{
        id: string;
        factor_type: string;
        status: string;
      }>;

      const verifiedTotpFactor = allFactors.find(
        (f) => f.factor_type === 'totp' && f.status === 'verified'
      );

      if (!verifiedTotpFactor) {
        return NextResponse.json(
          { success: false, error: 'Super Admin two-factor authentication is not configured.', code: 'MFA_NOT_CONFIGURED' },
          { status: 400 }
        );
      }

      // Challenge & verify the Super Admin's TOTP code
      const { error: verifyError } = await serverSupabase.auth.mfa.challengeAndVerify({
        factorId: verifiedTotpFactor.id,
        code: cleanedOtp,
      });

      if (verifyError) {
        await recordFailedAttemptDurable(rateLimitKey);
        return NextResponse.json(
          { success: false, error: 'Invalid authenticator code. Verification failed.', code: 'INVALID_OTP' },
          { status: 400 }
        );
      }
    }

    // Reset rate limit upon successful validation
    await resetRateLimitDurable(rateLimitKey);

    // 7. Validate target user
    const targetEmailClean = targetEmail.trim().toLowerCase();
    if (targetEmailClean === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase()) {
      return NextResponse.json(
        { success: false, error: 'The Primary Super Admin account role cannot be modified.', code: 'CANNOT_MODIFY_SUPER_ADMIN' },
        { status: 400 }
      );
    }

    const dbClient = getPyqServerSupabase();

    const { data: targetProfile, error: targetProfileErr } = await dbClient
      .from('profiles')
      .select('id, email, name')
      .ilike('email', targetEmailClean)
      .maybeSingle();

    if (targetProfileErr || !targetProfile) {
      return NextResponse.json(
        {
          success: false,
          error: `No registered account found with email "${targetEmailClean}". The user must first register an account on TaiyariBook.`,
          code: 'USER_NOT_FOUND',
        },
        { status: 404 }
      );
    }

    // 8. Promote target user in admin_users
    const validRoleId = ['admin', 'moderator'].includes(roleId) ? roleId : 'admin';

    const { data: newAdminUser, error: upsertErr } = await dbClient
      .from('admin_users')
      .upsert(
        [
          {
            user_id: targetProfile.id,
            email: targetProfile.email,
            role_id: validRoleId,
            status: 'active',
            created_by: user.id,
            updated_at: new Date().toISOString(),
          },
        ],
        { onConflict: 'user_id' }
      )
      .select('*, role:admin_roles(*)')
      .single();

    if (upsertErr || !newAdminUser) {
      console.error('[APPROVE_ADMIN] Failed to insert into admin_users:', upsertErr);
      return NextResponse.json(
        { success: false, error: 'Failed to assign administrator role in the database.', code: 'DB_ERROR' },
        { status: 500 }
      );
    }

    // 9. Sync profiles.role to 'admin'
    await dbClient.from('profiles').update({ role: 'admin', updated_at: new Date().toISOString() }).eq('id', targetProfile.id);

    // 10. Log admin activity audit record
    await dbClient.from('admin_activity_logs').insert({
      actor_id: user.id,
      actor_email: user.email || PRIMARY_SUPER_ADMIN_EMAIL,
      action: 'admin.approved_with_totp',
      entity_type: 'admin_users',
      entity_id: newAdminUser.id,
      metadata: {
        targetEmail: targetProfile.email,
        targetUserId: targetProfile.id,
        assignedRole: validRoleId,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Successfully approved ${targetProfile.email} as ${validRoleId}. They will be required to set up their own TOTP authenticator upon next login.`,
      admin: newAdminUser,
    });
  } catch (err: any) {
    console.error('[APPROVE_ADMIN] Exception:', err);
    return NextResponse.json(
      { success: false, error: 'Internal server error processing administrator approval.', code: 'INTERNAL_ERROR' },
      { status: 500 }
    );
  }
}
