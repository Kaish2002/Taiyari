import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { getAdminOverview } from '@/lib/admin/overview';

export const dynamic = 'force-dynamic';

/** GET: the dashboard, limited to what this admin's role may see. */
export async function GET(req: NextRequest) {
  const { authorized, isSuperAdmin, permissions = [] } = await verifyAdminRequest({ request: req });
  if (!authorized) {
    return NextResponse.json({ success: false, error: 'Unauthorized: Admin privileges required.' }, { status: 403 });
  }
  try {
    const overview = await getAdminOverview(getPyqServerSupabase(), (p) => Boolean(isSuperAdmin) || permissions.includes(p));
    return NextResponse.json({ success: true, ...overview });
  } catch (err) {
    console.error('[admin overview] failed:', err);
    return NextResponse.json({ success: false, error: 'The dashboard could not be loaded.' }, { status: 500 });
  }
}
