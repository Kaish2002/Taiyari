import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { PRIMARY_SUPER_ADMIN_EMAIL } from '@/lib/admin/rbac';

export const dynamic = 'force-dynamic';

async function isAuthorizedAdmin(request: NextRequest): Promise<boolean> {
  // 1. Optional secret check (environment variable / webhook header)
  const secret = request.headers.get('x-revalidate-secret') || request.nextUrl.searchParams.get('secret');
  if (process.env.REVALIDATE_SECRET && secret && secret === process.env.REVALIDATE_SECRET) {
    return true;
  }

  // 2. Authenticated Admin Session Check via project server cookies
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    // Super Admin Email
    if (user.email && user.email.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase()) {
      return true;
    }

    // Admin Users RBAC Table
    const { data: adminUser } = await supabase
      .from('admin_users')
      .select('role_id, status')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .maybeSingle();

    if (adminUser) {
      return true;
    }

    // Profiles table admin role fallback
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (profile?.role === 'admin') {
      return true;
    }
  } catch (err) {
    console.error('[Revalidate Security] Verification error:', err);
  }

  return false;
}

export async function POST(request: NextRequest) {
  const authorized = await isAuthorizedAdmin(request);
  if (!authorized) {
    return NextResponse.json(
      { error: 'Unauthorized: Admin privileges required.' },
      { status: 401 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const path = searchParams.get('path') || '/';

    revalidatePath(path);

    return NextResponse.json({
      revalidated: true,
      path,
      now: Date.now(),
    });
  } catch (err: any) {
    return NextResponse.json(
      { revalidated: false, message: err?.message || 'Revalidation failed' },
      { status: 500 }
    );
  }
}
