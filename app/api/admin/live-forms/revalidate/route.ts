import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag, revalidatePath } from 'next/cache';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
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
    const adminCheck = await verifyAdminRequest({ permission: 'manage_recruitments', request: request });
    if (adminCheck.authorized) return true;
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
