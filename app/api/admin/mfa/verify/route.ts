import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import {
  MFA_LOCKOUT_MINUTES,
  MFA_MAX_FAILED_ATTEMPTS,
  decryptTotpSecret,
  findRecoveryCode,
  generateRecoveryCodes,
  isAdminMfaSecretConfigured,
  looksLikeRecoveryCode,
  verifyTotp,
} from '@/lib/admin/totp';
import { auth } from '@clerk/nextjs/server';
import {
  ADMIN_MFA_COOKIE,
  ADMIN_MFA_SESSION_TTL_SECONDS,
  adminMfaCookieOptions,
  createAdminMfaSessionToken,
} from '@/lib/admin/mfaSession';
import { logServerAdminActivity } from '@/lib/admin/auditLog';

export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/mfa/verify  { code }
 * Verifies a 6-digit authenticator code (or, once enrolled, a recovery code).
 * - Pending factor + valid TOTP  -> factor becomes verified, recovery codes returned once.
 * - Verified factor + valid code -> 2FA session cookie issued for this Clerk session.
 * Failed attempts are counted in the database; 5 failures lock the factor for 15 minutes.
 */
export async function POST(req: NextRequest) {
  const admin = await verifyAdminRequest({ requireMfa: false, request: req });
  if (!admin.authorized || !admin.userId) {
    return NextResponse.json({ success: false, error: admin.error }, { status: admin.status || 403 });
  }
  if (admin.authSource !== 'clerk' || !admin.clerkSessionId) {
    return NextResponse.json(
      { success: false, error: 'Legacy accounts use the Supabase authenticator flow.', code: 'WRONG_AUTH_SOURCE' },
      { status: 400 }
    );
  }
  if (!isAdminMfaSecretConfigured()) {
    return NextResponse.json(
      { success: false, error: 'Two-factor authentication is not configured on the server (ADMIN_MFA_SECRET).', code: 'MFA_NOT_CONFIGURED' },
      { status: 500 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const code = typeof body.code === 'string' ? body.code.trim() : '';
  if (!code) {
    return NextResponse.json({ success: false, error: 'Enter the code from your authenticator app.', code: 'INVALID_INPUT' }, { status: 400 });
  }

  const db = getPyqServerSupabase();
  const { data: factor } = await db
    .from('admin_mfa_factors')
    .select('*')
    .eq('user_id', admin.userId)
    .maybeSingle();

  if (!factor) {
    return NextResponse.json({ success: false, error: 'No authenticator is set up yet.', code: 'NOT_ENROLLED' }, { status: 404 });
  }

  if (factor.locked_until && new Date(factor.locked_until).getTime() > Date.now()) {
    return NextResponse.json(
      { success: false, error: `Too many failed attempts. Try again after ${new Date(factor.locked_until).toLocaleTimeString('en-IN')}.`, code: 'LOCKED' },
      { status: 429 }
    );
  }

  let secret: string;
  try {
    secret = decryptTotpSecret(factor.secret_ciphertext);
  } catch {
    console.error('[MFA verify] Could not decrypt TOTP secret (was ADMIN_MFA_SECRET changed?)');
    return NextResponse.json({ success: false, error: 'Authenticator could not be read. Ask a super admin to reset your 2FA.', code: 'DECRYPT_FAILED' }, { status: 500 });
  }

  const now = new Date().toISOString();
  const matchedStep = verifyTotp(secret, code, { lastUsedStep: factor.last_used_step });
  let recoveryIndex = -1;
  if (matchedStep === null && factor.status === 'verified' && looksLikeRecoveryCode(code)) {
    recoveryIndex = findRecoveryCode(code, factor.recovery_code_hashes || []);
  }

  if (matchedStep === null && recoveryIndex === -1) {
    const failed = (factor.failed_attempts || 0) + 1;
    const lock = failed >= MFA_MAX_FAILED_ATTEMPTS;
    await db
      .from('admin_mfa_factors')
      .update({
        failed_attempts: lock ? 0 : failed,
        locked_until: lock ? new Date(Date.now() + MFA_LOCKOUT_MINUTES * 60_000).toISOString() : null,
        updated_at: now,
      })
      .eq('user_id', admin.userId);

    if (lock) {
      await logServerAdminActivity(db, {
        actorId: admin.userId,
        actorEmail: admin.email,
        action: 'admin.mfa_locked',
        entityType: 'admin_mfa_factors',
        entityId: admin.userId,
      });
    }

    return NextResponse.json(
      {
        success: false,
        error: lock
          ? `Too many failed attempts. 2FA is locked for ${MFA_LOCKOUT_MINUTES} minutes.`
          : `Incorrect code. ${MFA_MAX_FAILED_ATTEMPTS - failed} attempt(s) left.`,
        code: lock ? 'LOCKED' : 'INVALID_CODE',
      },
      { status: lock ? 429 : 400 }
    );
  }

  const update: Record<string, any> = {
    failed_attempts: 0,
    locked_until: null,
    last_verified_at: now,
    updated_at: now,
  };
  if (matchedStep !== null) update.last_used_step = matchedStep;

  let recoveryCodes: string[] | undefined;
  const isEnrolment = factor.status !== 'verified';
  if (isEnrolment) {
    const generated = generateRecoveryCodes();
    recoveryCodes = generated.codes;
    update.status = 'verified';
    update.verified_at = now;
    update.recovery_code_hashes = generated.hashes;
  } else if (recoveryIndex !== -1) {
    update.recovery_code_hashes = (factor.recovery_code_hashes || []).filter((_: string, i: number) => i !== recoveryIndex);
  }

  const { error: updateErr } = await db.from('admin_mfa_factors').update(update).eq('user_id', admin.userId);
  if (updateErr) {
    console.error('[MFA verify] Failed to update factor:', updateErr.message);
    return NextResponse.json({ success: false, error: 'Verification could not be saved.' }, { status: 500 });
  }

  await logServerAdminActivity(db, {
    actorId: admin.userId,
    actorEmail: admin.email,
    action: isEnrolment ? 'admin.mfa_enrolled' : recoveryIndex !== -1 ? 'admin.mfa_recovery_code_used' : 'admin.mfa_verified',
    entityType: 'admin_mfa_factors',
    entityId: admin.userId,
    metadata: recoveryIndex !== -1 ? { remainingRecoveryCodes: update.recovery_code_hashes.length } : {},
  });

  // Record the 2FA-verified Clerk session so database RLS (admin_mfa_satisfied) grants
  // admin rights to this session's browser requests, and prune expired sessions.
  await db.from('admin_mfa_sessions').delete().lt('expires_at', now);
  const { error: sessionErr } = await db.from('admin_mfa_sessions').upsert(
    {
      clerk_session_id: admin.clerkSessionId,
      user_id: admin.userId,
      expires_at: new Date(Date.now() + ADMIN_MFA_SESSION_TTL_SECONDS * 1000).toISOString(),
    },
    { onConflict: 'clerk_session_id' }
  );
  if (sessionErr) {
    console.error('[MFA verify] Failed to record 2FA session:', sessionErr.message);
    return NextResponse.json({ success: false, error: 'Verification could not be saved.' }, { status: 500 });
  }

  const token = await createAdminMfaSessionToken(admin.userId, admin.clerkSessionId);
  const res = NextResponse.json(
    {
      success: true,
      enrolled: true,
      recoveryCodes,
      remainingRecoveryCodes: recoveryIndex !== -1 ? update.recovery_code_hashes.length : undefined,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
  res.cookies.set(ADMIN_MFA_COOKIE, token, adminMfaCookieOptions());
  return res;
}

/**
 * DELETE /api/admin/mfa/verify
 * Ends the 2FA session (clears the cookie). Called on admin sign-out.
 */
export async function DELETE() {
  try {
    const { sessionId } = await auth();
    if (sessionId) {
      await getPyqServerSupabase().from('admin_mfa_sessions').delete().eq('clerk_session_id', sessionId);
    }
  } catch {
    // Not signed in with Clerk, or service role unavailable: clearing the cookie is enough
  }
  const res = NextResponse.json({ success: true });
  res.cookies.set(ADMIN_MFA_COOKIE, '', adminMfaCookieOptions(0));
  return res;
}
