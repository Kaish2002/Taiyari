import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';

export const dynamic = 'force-dynamic';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB

const ALLOWED_MIME_EXTENSIONS: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

function matchesRasterMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 12) return false;
  if (mimeType === 'image/png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === 'image/gif') {
    const header = buf.subarray(0, 6).toString('ascii');
    return header === 'GIF87a' || header === 'GIF89a';
  }
  if (mimeType === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

export async function POST(req: NextRequest) {
  try {
    const { authorized } = await verifyAdminRequest();
    if (!authorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Admin privileges required.', code: 'UNAUTHORIZED' },
        { status: 403 }
      );
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return NextResponse.json({ error: 'No image file provided.' }, { status: 400 });
    }

    const mimeType = (file.type || '').toLowerCase().split(';')[0].trim();
    const ext = ALLOWED_MIME_EXTENSIONS[mimeType];
    if (!ext) {
      return NextResponse.json(
        { error: 'Unsupported image format. Please upload PNG, JPEG, WEBP, or GIF.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: `Image exceeds maximum limit of 5MB.` },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.length > MAX_IMAGE_BYTES || !matchesRasterMagicBytes(buffer, mimeType)) {
      return NextResponse.json(
        { error: 'Invalid or corrupted raster image file.' },
        { status: 400 }
      );
    }

    const examSlug = String(formData.get('exam_slug') || 'pyq')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'pyq';
    const qNum = String(formData.get('question_number') || 'item').replace(/[^a-z0-9_-]/gi, '');
    const field = String(formData.get('field') || 'q').replace(/[^a-z0-9_-]/gi, '');
    const storagePath = `pyq_images/${examSlug}/${Date.now()}_q${qNum}_${field}_${Math.random()
      .toString(36)
      .slice(2, 8)}.${ext}`;

    const supabase = getPyqServerSupabase();
    const { error: uploadErr } = await supabase.storage
      .from('public-assets')
      .upload(storagePath, buffer, {
        contentType: mimeType,
        upsert: true,
      });

    if (uploadErr) {
      return NextResponse.json(
        { error: `Storage upload failed: ${uploadErr.message}` },
        { status: 500 }
      );
    }

    const { data: urlData } = supabase.storage.from('public-assets').getPublicUrl(storagePath);

    return NextResponse.json({
      success: true,
      storagePath,
      publicUrl: urlData.publicUrl,
      originalName: file.name,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to upload PYQ image.' },
      { status: 500 }
    );
  }
}
