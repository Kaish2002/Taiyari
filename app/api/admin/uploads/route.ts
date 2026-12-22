import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { UPLOAD_PURPOSES, isUploadPurpose, newIncomingPath } from '@/lib/uploads/incoming';

export const dynamic = 'force-dynamic';

const fail = (error: string, status: number) => NextResponse.json({ success: false, error }, { status });

/** POST { purpose, size } gives an admin a one-time link to put a large file straight into storage. */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const purpose = body?.purpose;
    if (!isUploadPurpose(purpose)) return fail('Unknown upload.', 400);

    const { permission, maxBytes } = UPLOAD_PURPOSES[purpose];
    const { authorized } = await verifyAdminRequest({ permission, request: req });
    if (!authorized) return fail('Unauthorized: Admin credentials required.', 403);

    const size = Number(body.size);
    if (!(size > 0) || size > maxBytes) return fail(`The file must be smaller than ${maxBytes / (1024 * 1024)} MB.`, 400);

    const path = newIncomingPath(purpose, randomUUID());
    const { data, error } = await getPyqServerSupabase().storage.from('documents').createSignedUploadUrl(path);
    if (error) throw error;
    return NextResponse.json({ success: true, path, token: data.token });
  } catch (err) {
    console.error('[uploads] could not start:', err);
    return fail('The upload could not be started. Please try again.', 500);
  }
}
