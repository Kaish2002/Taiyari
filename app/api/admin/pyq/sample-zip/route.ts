import { NextResponse } from 'next/server';
import { createSampleZip } from '@/lib/pyq/zipUtils';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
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
