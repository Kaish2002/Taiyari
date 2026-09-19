import { NextResponse } from 'next/server';
import { createSampleZip } from '@/lib/pyq/zipUtils';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { authorized } = await verifyAdminRequest();
    if (!authorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Admin privileges required.', code: 'UNAUTHORIZED' },
        { status: 403 }
      );
    }

    const zipBuffer = createSampleZip();

    return new NextResponse(new Uint8Array(zipBuffer), {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': 'attachment; filename="taiyarii-pyq-sample.zip"',
        'Content-Length': zipBuffer.length.toString(),
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to generate sample zip' }, { status: 500 });
  }
}
