import { NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { buildStandaloneSampleJsonObject } from '@/lib/pyq/sampleSchema';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { authorized } = await verifyAdminRequest();
  if (!authorized) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized: Admin privileges required.', code: 'UNAUTHORIZED' },
      { status: 403 }
    );
  }

  const sampleData = buildStandaloneSampleJsonObject();

  return new NextResponse(JSON.stringify(sampleData, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': 'attachment; filename="taiyarii-pyq-sample.json"',
    },
  });
}
