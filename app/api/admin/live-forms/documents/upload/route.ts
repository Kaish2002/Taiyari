import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { readUploadedFile } from '@/lib/uploads/readUploadedFile';

export const dynamic = 'force-dynamic';

const MAX_FILE_SIZE_BYTES = 35 * 1024 * 1024; // 35 MB

function detectMimeTypeFromBuffer(buffer: Buffer): { mime: string; ext: string } | null {
  if (buffer.length < 4) return null;

  // PDF: %PDF-
  if (buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46) {
    return { mime: 'application/pdf', ext: 'pdf' };
  }

  // PNG: \x89PNG
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return { mime: 'image/png', ext: 'png' };
  }

  // JPEG: \xFF\xD8\xFF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }

  // WEBP: RIFF....WEBP
  if (buffer.length >= 12) {
    const isRiff = buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46;
    const isWebp = buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50;
    if (isRiff && isWebp) {
      return { mime: 'image/webp', ext: 'webp' };
    }
  }

  return null;
}

/**
 * POST /api/admin/live-forms/documents/upload
 * Secure admin route to upload official documents (PDFs / Scans) to private Supabase Storage.
 */
export async function POST(req: NextRequest) {
  try {
    // 1. Authenticate Admin
    const { authorized } = await verifyAdminRequest({ permission: 'manage_recruitments', request: req });
    if (!authorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Admin credentials required.' },
        { status: 403 }
      );
    }

    const formData = await req.formData();
    const file = await readUploadedFile(formData, 'live-form-document');
    const formSlug = (formData.get('slug') as string) || 'recruitment';

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No document file provided.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { success: false, error: 'File size exceeds 35MB limit.' },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // 2. Validate MIME type and magic bytes
    const detected = detectMimeTypeFromBuffer(buffer);
    if (!detected) {
      return NextResponse.json(
        { success: false, error: 'Invalid file format. Only PDF and verified image documents (PNG, JPEG, WEBP) are supported.' },
        { status: 400 }
      );
    }

    // 3. Generate safe storage path
    const cleanSlug = formSlug
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'recruitment';

    const cleanBaseName = file.name
      .replace(/\.[^/.]+$/, '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50) || 'document';

    const storagePath = `live-forms/documents/${cleanSlug}/${cleanBaseName}-${Date.now()}.${detected.ext}`;
    const storageBucket = 'documents';

    // 4. Upload to private Supabase Storage using privileged server client
    const supabase = getPyqServerSupabase();
    const { error: uploadErr } = await supabase.storage
      .from(storageBucket)
      .upload(storagePath, buffer, {
        contentType: detected.mime,
        cacheControl: '3600',
        upsert: true,
      });

    if (uploadErr) {
      console.error('[DocumentUploadRoute] Storage upload error:', uploadErr);
      return NextResponse.json(
        { success: false, error: `Upload to storage failed: ${uploadErr.message}` },
        { status: 500 }
      );
    }

    // 5. Generate fresh preview signed URL (valid for 1 hour)
    const { data: signedData, error: signErr } = await supabase.storage
      .from(storageBucket)
      .createSignedUrl(storagePath, 3600);

    if (signErr || !signedData?.signedUrl) {
      console.error('[DocumentUploadRoute] Signed URL generation error:', signErr);
    }

    // 6. Format file size
    const sizeInMB = buffer.length / (1024 * 1024);
    const formattedSize = sizeInMB >= 0.1 ? `${sizeInMB.toFixed(1)} MB` : `${Math.ceil(buffer.length / 1024)} KB`;

    return NextResponse.json({
      success: true,
      storageBucket,
      storagePath,
      previewUrl: signedData?.signedUrl || '',
      fileSize: formattedSize,
      fileName: file.name,
      mimeType: detected.mime,
    });
  } catch (err: any) {
    console.error('[DocumentUploadRoute] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: 'Internal server error while processing document upload.' },
      { status: 500 }
    );
  }
}
