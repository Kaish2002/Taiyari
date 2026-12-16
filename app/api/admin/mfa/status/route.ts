import { NextResponse } from 'next/server';
import { resolveServerAdminAuth } from '@/lib/admin/serverAuth';
import { isAdminMfaSecretConfigured } from '@/lib/admin/totp';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/mfa/status
 * Reports the caller's 2FA state. Does not itself require 2FA.
 */
export async function GET() {
  const auth = await resolveServerAdminAuth();
  if (!auth.authenticated) {
    return NextResponse.json({ success: false, error: 'UNAUTHENTICATED' }, { status: 401 });
  }
  if (!auth.authorized) {
    return NextResponse.json({ success: false, error: 'FORBIDDEN_INSUFFICIENT_ROLE' }, { status: 403 });
  }

  return NextResponse.json(
    {
      success: true,
      authSource: auth.authSource,
      enrolled: auth.authSource === 'clerk' ? Boolean(auth.isMfaEnrolled) : undefined,
      verified: Boolean(auth.isMfaVerified),
      configured: isAdminMfaSecretConfigured(),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
