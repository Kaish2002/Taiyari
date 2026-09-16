import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag, revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { PRIMARY_SUPER_ADMIN_EMAIL } from '@/lib/admin/rbac';

import { isValidRevalidateSecret } from '@/lib/utils/revalidationSecurity';

export const dynamic = 'force-dynamic';

async function isAuthorizedAdmin(request: NextRequest): Promise<boolean> {
  const configuredSecret = process.env.REVALIDATE_SECRET;
  const providedSecret =
    request.headers.get('x-revalidate-secret') ||
    request.nextUrl.searchParams.get('secret');

  if (isValidRevalidateSecret(configuredSecret, providedSecret)) {
    return true;
  }

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    if (user.email && user.email.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase()) {
      return true;
    }

    const { data: adminUser } = await supabase
      .from('admin_users')
      .select('role_id, status')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .maybeSingle();

    if (adminUser) return true;

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (profile?.role === 'admin') return true;
  } catch (err) {
    console.error('[LiveForms Revalidate] Security check error occurred.');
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
    // 1. Purge Next.js data cache tag
    revalidateTag('live-government-forms');

    // 2. Revalidate live-forms routes
    revalidatePath('/live-forms');
    revalidatePath('/live-forms/[slug]', 'page');
    revalidatePath('/admin/live-forms');
    revalidatePath('/admin');
    revalidatePath('/');

    return NextResponse.json({
      success: true,
      tag: 'live-government-forms',
      timestamp: Date.now(),
      message: 'Live government forms cache revalidated successfully.',
    });
  } catch (err: any) {
    console.error('[LiveForms Revalidate] Invalidation failed:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Cache revalidation failed' },
      { status: 500 }
    );
  }
}
