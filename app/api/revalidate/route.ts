import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { PRIMARY_SUPER_ADMIN_EMAIL } from '@/lib/admin/rbac';

import {
  isValidRevalidationPath,
  isValidRevalidationTag,
  isValidRevalidateSecret,
} from '@/lib/utils/revalidationSecurity';

export const dynamic = 'force-dynamic';

/**
 * Validates authentication either via strict non-empty secret token or active admin session.
 */
async function isAuthorizedAdmin(request: NextRequest): Promise<boolean> {
  // 1. Strict Secret Token Verification
  const configuredSecret = process.env.REVALIDATE_SECRET;
  const providedSecret =
    request.headers.get('x-revalidate-secret') ||
    request.nextUrl.searchParams.get('secret');

  if (isValidRevalidateSecret(configuredSecret, providedSecret)) {
    return true;
  }

  // 2. Authenticated Admin Session Check via project server cookies
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    // Super Admin Email Check
    if (user.email && user.email.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase()) {
      return true;
    }

    // Active record in admin_users table
    const { data: adminUser } = await supabase
      .from('admin_users')
      .select('role_id, status')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .maybeSingle();

    if (adminUser) {
      return true;
    }

    // Fallback: profiles table role check
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (profile?.role === 'admin') {
      return true;
    }
  } catch (err) {
    console.error('[Revalidate Security] Verification error occurred.');
  }

  return false;
}

async function handleRevalidation(request: NextRequest) {
  const authorized = await isAuthorizedAdmin(request);
  if (!authorized) {
    return NextResponse.json(
      { error: 'Unauthorized: Valid secret or admin session required.' },
      { status: 401 }
    );
  }

  try {
    let targetPath = request.nextUrl.searchParams.get('path');
    let targetTag = request.nextUrl.searchParams.get('tag');

    // Parse JSON body if request is POST and content-type is json
    if (request.method === 'POST') {
      const contentType = request.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        try {
          const body = await request.json();
          if (body && typeof body === 'object') {
            if (body.path && typeof body.path === 'string') targetPath = body.path;
            if (body.tag && typeof body.tag === 'string') targetTag = body.tag;
          }
        } catch {
          // Ignore body parse error, fallback to searchParams
        }
      }
    }

    // Default to root path '/' if neither path nor tag is specified
    if (!targetPath && !targetTag) {
      targetPath = '/';
    }

    // Validate path if provided
    if (targetPath) {
      if (!isValidRevalidationPath(targetPath)) {
        return NextResponse.json(
          { error: 'Invalid or unauthorized revalidation path.' },
          { status: 400 }
        );
      }
    }

    // Validate tag if provided
    if (targetTag) {
      if (!isValidRevalidationTag(targetTag)) {
        return NextResponse.json(
          { error: 'Invalid or unauthorized revalidation tag.' },
          { status: 400 }
        );
      }
    }

    // Execute revalidation
    if (targetTag) {
      revalidateTag(targetTag);
    }
    if (targetPath) {
      revalidatePath(targetPath);
    }

    return NextResponse.json({
      revalidated: true,
      path: targetPath || null,
      tag: targetTag || null,
      now: Date.now(),
    });
  } catch (err: any) {
    return NextResponse.json(
      { revalidated: false, message: 'Revalidation operation failed' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  return handleRevalidation(request);
}
