import { NextRequest, NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import {
  buildOtpAuthUri,
  encryptTotpSecret,
  generateTotpSecret,
  isAdminMfaSecretConfigured,
} from '@/lib/admin/totp';

export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/mfa/enroll
 * Starts (or restarts) TOTP enrolment for a Clerk-authenticated administrator who has no
 * verified factor yet. Returns the otpauth URI, a QR code and the manual-entry secret.
 * The factor stays 'pending' until confirmed via /api/admin/mfa/verify.
 */
export async function POST(req: NextRequest) {
  const admin = await verifyAdminRequest({ requireMfa: false, request: req });
  if (!admin.authorized || !admin.userId) {
    return NextResponse.json({ success: false, error: admin.error }, { status: admin.status || 403 });
  }

  if (admin.authSource !== 'clerk') {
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

  const db = getPyqServerSupabase();
  const { data: existing } = await db
    .from('admin_mfa_factors')
    .select('status')
    .eq('user_id', admin.userId)
    .maybeSingle();

  if (existing?.status === 'verified') {
    return NextResponse.json(
      { success: false, error: 'An authenticator is already set up for this account. Enter its code instead.', code: 'ALREADY_ENROLLED' },
      { status: 409 }
    );
  }

  const secret = generateTotpSecret();
  const { error } = await db.from('admin_mfa_factors').upsert(
    {
      user_id: admin.userId,
      secret_ciphertext: encryptTotpSecret(secret),
      status: 'pending',
      recovery_code_hashes: [],
      last_used_step: null,
      failed_attempts: 0,
      locked_until: null,
      verified_at: null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );

  if (error) {
    console.error('[MFA enroll] Failed to store factor:', error.message);
    return NextResponse.json({ success: false, error: 'Failed to start enrolment.' }, { status: 500 });
  }

  const uri = buildOtpAuthUri(secret, admin.email || 'admin');
  const qrCode = await QRCode.toDataURL(uri, { margin: 1, width: 240 });

  return NextResponse.json(
    { success: true, secret, uri, qrCode },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
