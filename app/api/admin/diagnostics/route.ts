import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { isServiceRoleConfigured } from '@/lib/supabase/pyqServerClient';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/diagnostics
 * Safe internal diagnostic endpoint for administrators to verify server-side configuration.
 *
 * Security Requirements:
 * 1. Requires valid admin authentication session.
 * 2. NEVER prints or leaks secret values, passwords, keys, or hashes.
 * 3. Returns only boolean configuration flags and non-sensitive metadata.
 */
export async function GET(req: NextRequest) {
  try {
    const { authorized, userId } = await verifyAdminRequest({ superAdminOnly: true, request: req });
    if (!authorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Admin privileges required.', code: 'UNAUTHORIZED' },
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;

    return NextResponse.json(
      {
        success: true,
        timestamp: new Date().toISOString(),
        verifiedAdminUserId: userId,
        environment: {
          NODE_ENV: process.env.NODE_ENV || 'development',
          NEXT_PUBLIC_SUPABASE_URL: {
            configured: Boolean(supabaseUrl && supabaseUrl.startsWith('https://')),
            host: supabaseUrl ? new URL(supabaseUrl).host : null,
          },
          NEXT_PUBLIC_SUPABASE_ANON_KEY: {
            configured: Boolean(anonKey && anonKey.length > 20 && anonKey !== 'placeholder-anon-key'),
          },
          SUPABASE_SERVICE_ROLE_KEY: {
            configured: isServiceRoleConfigured(),
            description: 'Required for administrative database operations and private storage compilation',
          },
          ADMIN_CREDENTIALS: {
            adminEmailConfigured: Boolean(adminEmail && adminEmail.includes('@')),
            adminPasswordConfigured: Boolean(adminPassword && adminPassword.length > 0),
          },
        },
      },
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Diagnostic check failed.', code: 'DIAGNOSTIC_ERROR' },
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
