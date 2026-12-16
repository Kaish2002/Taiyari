import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { logServerAdminActivity } from '@/lib/admin/auditLog';

export const dynamic = 'force-dynamic';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * POST /api/admin/mfa/reset  { userId }
 * Super admin only (with verified 2FA): removes another administrator's authenticator so they
 * must enrol again on next login (e.g. lost phone). Super admins cannot reset themselves here.
 */
export async function POST(req: NextRequest) {
  const admin = await verifyAdminRequest({ superAdminOnly: true, request: req });
  if (!admin.authorized || !admin.userId) {
    return NextResponse.json({ success: false, error: admin.error }, { status: admin.status || 403 });
  }

  const body = await req.json().catch(() => ({}));
  const targetUserId = typeof body.userId === 'string' ? body.userId.trim() : '';
  if (!UUID_REGEX.test(targetUserId)) {
    return NextResponse.json({ success: false, error: 'A valid admin user id is required.' }, { status: 400 });
  }
  if (targetUserId === admin.userId) {
    return NextResponse.json(
      { success: false, error: 'You cannot reset your own 2FA. Use a recovery code, or reset it in the database.' },
      { status: 400 }
    );
  }

  const db = getPyqServerSupabase();
  const { error, count } = await db
    .from('admin_mfa_factors')
    .delete({ count: 'exact' })
    .eq('user_id', targetUserId);

  if (error) {
    return NextResponse.json({ success: false, error: 'Failed to reset 2FA.' }, { status: 500 });
  }

  // End any 2FA-verified sessions the target still has
  await db.from('admin_mfa_sessions').delete().eq('user_id', targetUserId);

  await logServerAdminActivity(db, {
    actorId: admin.userId,
    actorEmail: admin.email,
    action: 'admin.mfa_reset',
    entityType: 'admin_mfa_factors',
    entityId: targetUserId,
    metadata: { removed: count ?? 0 },
  });

  return NextResponse.json({ success: true, removed: count ?? 0 });
}
